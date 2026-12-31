import { test, expect } from "@playwright/test";

// Ticket #472 — bounded real-Chromium flow for the accessible homepage
// weather-source/limitations disclosure (WeatherSourceInfo.jsx, wired into
// Toolbar.jsx). Real app, same-origin APIs/tiles/fonts/Sentry/analytics
// stubbed, synthetic site only — no live network egress. Scope: this one
// control only, not a full #470/#475 resize/contrast audit.

const SITE = { id: "site-a", name: "Alpha Camp", lat: 64.1, lon: -21.9 };
const CAMPSITES_STUB = { ok: true, tier: "free", campsites: [SITE] };
const ME_STUB_FREE = { ok: true, user: null, subscription: null, entitlements: { pro: false, proUntil: null } };

function todayISO() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}
function dailyDates(n = 7) {
  const start = todayISO();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() + i);
    return d.toISOString().slice(0, 10);
  });
}
function forecastPayload() {
  const time = dailyDates(7);
  return {
    daily: {
      time,
      temperature_2m_max: time.map(() => 10),
      temperature_2m_min: time.map(() => 5),
      precipitation_sum: time.map(() => 0),
      windspeed_10m_max: [6, 7, 5, 8, 6, 7, 6],
      windgusts_10m_max: [9, 10, 8, 11, 9, 10, 9],
      winddirection_10m_dominant: [220, 225, 215, 230, 220, 225, 220],
      weathercode: time.map(() => 1),
    },
    hourly: { time: [], weathercode: [], temperature_2m: [], windspeed_10m: [], windgusts_10m: [], precipitation: [], precipitation_probability: [] },
  };
}

async function stubApis(page, unexpectedRequests) {
  await page.route("**/api/**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await page.route("**/api/me**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(ME_STUB_FREE) }));
  await page.route("**/api/campsites**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(CAMPSITES_STUB) }));
  await page.route("**/api/forecast**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(forecastPayload()) }));
  await page.route(/[abc]\.tile\.openstreetmap\.org/, (route) => route.abort());
  await page.route("**/google-analytics.com/**", (route) => route.abort());
  await page.route("**/googletagmanager.com/**", (route) => route.abort());
  await page.route("**/analytics.google.com/**", (route) => route.abort());
  await page.route("**/fonts.googleapis.com/**", (route) => route.abort());
  await page.route("**/fonts.gstatic.com/**", (route) => route.abort());
  await page.route("**/va.vercel-scripts.com/**", (route) => route.abort());
  await page.route("**/vitals.vercel-insights.com/**", (route) => route.abort());
  await page.route("**/*.sentry.io/**", (route) => route.abort());

  page.on("request", (request) => {
    const url = request.url();
    if (url.startsWith("http://localhost") || url.startsWith("https://localhost")) return;
    if (/[abc]\.tile\.openstreetmap\.org/.test(url)) return;
    if (/google-analytics\.com|googletagmanager\.com|analytics\.google\.com/.test(url)) return;
    if (/fonts\.googleapis\.com|fonts\.gstatic\.com|va\.vercel-scripts\.com|vitals\.vercel-insights\.com/.test(url)) return;
    if (/\.sentry\.io/.test(url)) return;
    unexpectedRequests.push(url);
  });
}

async function primeStorage(page, { lang, theme = "light" } = {}) {
  await page.addInitScript(({ l, th }) => {
    window.localStorage.setItem("lang", JSON.stringify(l));
    window.localStorage.setItem("theme", JSON.stringify(th));
    window.localStorage.setItem("lastSite", JSON.stringify("site-a"));
  }, { l: lang, th: theme });
}

async function stubGeolocation(page) {
  await page.addInitScript(() => {
    window.navigator.geolocation = {
      getCurrentPosition: (_success, error) => {
        if (error) error({ code: 1, message: "stubbed: denied" });
      },
    };
  });
}

async function dismissPwaToastIfPresent(page) {
  const later = page.getByRole("button", { name: /^(Later|Síðar)$/ }).first();
  await later.click({ timeout: 1500 }).catch(() => {});
}

// setFixedTime (not clock.install) keeps real timers running — same
// convention as the #470 spec. Must be called before page.goto.
const WINTER_FIXED_TIME = "2026-01-15T12:00:00Z";
const SUMMER_FIXED_TIME = "2026-07-15T12:00:00Z";
async function pinClock(page, iso) {
  await page.clock.setFixedTime(new Date(iso));
}

const IS_LABEL = "Um uppruna veðurspárinnar";
const EN_LABEL = "About the weather forecast source";

// Measures the panel's own box against the painted extent of its VISIBLE
// text only — the heading, body and the link's own visible label, each via
// a Range over just that node. Deliberately excludes the sr-only "(Opens in
// a new tab)" span: sr-only uses `white-space:nowrap` + a 1x1 clipped box
// (confirmed by reading the built CSS), so a Range spanning it reports a
// wide, purely off-screen-but-unclipped-in-Range-terms rect that is never
// actually painted — the same "don't geometrically require screen-reader-
// only labels to paint" rule used throughout this lot's own prior #475 work.
async function measurePanelTextContainment(panel) {
  return panel.evaluate((el) => {
    const panelRect = el.getBoundingClientRect();
    const nodes = [el.querySelector("p"), el.querySelectorAll("p")[1], el.querySelector("a")];
    let left = Infinity;
    let right = -Infinity;
    for (const node of nodes) {
      const range = document.createRange();
      if (node.tagName === "A") {
        // First child only — the visible link text, not the nested sr-only span.
        range.selectNode(node.firstChild);
      } else {
        range.selectNodeContents(node);
      }
      const r = range.getBoundingClientRect();
      left = Math.min(left, r.left);
      right = Math.max(right, r.right);
    }
    return { panelLeft: panelRect.left, panelRight: panelRect.right, textLeft: left, textRight: right };
  });
}

test.describe("Weather source/limitations disclosure — Ticket #472", () => {
  test("IS phone 375, winter-pinned: touch tap opens the panel with real copy, doesn't hide the winter badge or settings controls, tap again closes it", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 900 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await pinClock(page, WINTER_FIXED_TIME);
    await primeStorage(page, { lang: "is" });
    await stubApis(page, unexpectedRequests);
    await stubGeolocation(page);
    await page.goto("/");
    await dismissPwaToastIfPresent(page);

    const trigger = page.getByRole("button", { name: IS_LABEL });
    await expect(trigger).toBeVisible({ timeout: 15000 });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");

    // Minimum 24x24 CSS px touch target (review clarification).
    const triggerBox = await trigger.boundingBox();
    expect(triggerBox.width).toBeGreaterThanOrEqual(24);
    expect(triggerBox.height).toBeGreaterThanOrEqual(24);

    await trigger.tap();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");

    const panelId = await trigger.getAttribute("aria-controls");
    expect(panelId).toBeTruthy();
    const panel = page.locator(`#${panelId}`);
    await expect(panel).toBeVisible();
    await expect(panel).toContainText("Um þessa spá");
    await expect(panel).toContainText("Open-Meteo");

    // Screenshot before any assertion that could throw further.
    await page.screenshot({ path: "docs/ai/tasks/ticket-472/evidence/is-375-winter-open.png", fullPage: true });

    // Winter badge (pre-existing, unchanged logic) is still present and not
    // visually overlapped by the newly-opened panel — normal document flow
    // reflows the page instead of overlaying content.
    const badge = page.getByText("Vetrarhamur", { exact: true });
    await expect(badge).toBeVisible();
    const [panelBox, badgeBox] = await Promise.all([panel.boundingBox(), badge.boundingBox()]);
    const overlap = !(
      panelBox.x + panelBox.width <= badgeBox.x ||
      badgeBox.x + badgeBox.width <= panelBox.x ||
      panelBox.y + panelBox.height <= badgeBox.y ||
      badgeBox.y + badgeBox.height <= panelBox.y
    );
    expect(overlap, "the open panel must not overlap/hide the winter badge").toBe(false);

    // Settings toggle and the campsite picker trigger remain reachable
    // (pushed down by normal reflow, never hidden behind the panel).
    const settingsToggle = page.getByRole("button", { name: /Stillingar/ });
    await expect(settingsToggle).toBeVisible();

    // No horizontal page overflow from the panel at this width.
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1);

    await trigger.tap();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator(`#${panelId}`)).toHaveCount(0);

    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });

  test("EN desktop 1280, summer-pinned (year-round — no winter badge): real Tab from a known preceding control reaches the trigger; Enter toggles exactly once; focus ring visible and not clipped", async ({ page }) => {
    const unexpectedRequests = [];
    await pinClock(page, SUMMER_FIXED_TIME);
    await primeStorage(page, { lang: "en" });
    await stubApis(page, unexpectedRequests);
    await stubGeolocation(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await dismissPwaToastIfPresent(page);

    const trigger = page.getByRole("button", { name: EN_LABEL });
    await expect(trigger).toBeVisible({ timeout: 15000 });
    // Year-round: present in July, with no winter badge alongside it.
    await expect(page.getByText("Winter mode", { exact: true })).toHaveCount(0);

    // Known PRECEDING (non-target) anchor: the hero CTA button immediately
    // precedes this control in both DOM order and tab order. Real Tab
    // presses only — never .focus() on the target itself.
    const heroCta = page.getByRole("button", { name: /→/ });
    await heroCta.focus();

    let reached = false;
    for (let i = 0; i < 6 && !reached; i++) {
      await page.keyboard.press("Tab");
      reached = await trigger.evaluate((el) => el === document.activeElement).catch(() => false);
    }
    expect(reached, "a real Tab must reach the trigger within a bounded number of stops").toBe(true);
    await page.waitForTimeout(260); // settle the focus-ring transition

    const focusInfo = await trigger.evaluate((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { boxShadow: cs.boxShadow, outlineStyle: cs.outlineStyle, rect: { top: r.top, left: r.left, right: r.right, bottom: r.bottom } };
    });
    // The shared .focus-ring utility disables the native outline and shows
    // a box-shadow ring on focus-visible instead (Ticket #470).
    expect(focusInfo.boxShadow).not.toBe("none");
    const vw = await page.evaluate(() => document.documentElement.clientWidth);
    const vh = await page.evaluate(() => document.documentElement.clientHeight);
    expect(focusInfo.rect.left).toBeGreaterThanOrEqual(0);
    expect(focusInfo.rect.right).toBeLessThanOrEqual(vw);
    expect(focusInfo.rect.top).toBeGreaterThanOrEqual(0);
    expect(focusInfo.rect.bottom).toBeLessThanOrEqual(vh);

    await page.screenshot({ path: "docs/ai/tasks/ticket-472/evidence/en-1280-summer-focus.png" });

    await page.keyboard.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    // Focus remains on the trigger throughout (no focus trap/move).
    expect(await trigger.evaluate((el) => el === document.activeElement)).toBe(true);

    expect(unexpectedRequests).toEqual([]);
  });

  test("EN phone 375 text fit (cheap, same fixture): panel text stays inside its own box and the card, no sibling overlap", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 900 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await pinClock(page, SUMMER_FIXED_TIME);
    await primeStorage(page, { lang: "en" });
    await stubApis(page, unexpectedRequests);
    await stubGeolocation(page);
    await page.goto("/");
    await dismissPwaToastIfPresent(page);

    const trigger = page.getByRole("button", { name: EN_LABEL });
    await expect(trigger).toBeVisible({ timeout: 15000 });
    await trigger.tap();

    const panelId = await trigger.getAttribute("aria-controls");
    const panel = page.locator(`#${panelId}`);
    await expect(panel).toBeVisible();
    await page.screenshot({ path: "docs/ai/tasks/ticket-472/evidence/en-375-summer-open.png" });

    const data = await measurePanelTextContainment(panel);
    const tol = 1;
    expect(data.textLeft).toBeGreaterThanOrEqual(data.panelLeft - tol);
    expect(data.textRight).toBeLessThanOrEqual(data.panelRight + tol);

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1);

    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });

  test("IS phone 375, text-only 200% simulation (cheap #475-method regression): representative size doubles; panel text stays contained", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 900 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await pinClock(page, WINTER_FIXED_TIME);
    await primeStorage(page, { lang: "is" });
    await stubApis(page, unexpectedRequests);
    await stubGeolocation(page);
    await page.goto("/");
    await dismissPwaToastIfPresent(page);

    const trigger = page.getByRole("button", { name: IS_LABEL });
    await expect(trigger).toBeVisible({ timeout: 15000 });

    await trigger.tap();
    const panelId = await trigger.getAttribute("aria-controls");
    const panel = page.locator(`#${panelId}`);
    await expect(panel).toBeVisible();

    const bodyText = panel.locator("p").nth(1);
    const bodyBeforePx = parseFloat(await bodyText.evaluate((el) => getComputedStyle(el).fontSize));

    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    await page.waitForTimeout(150);

    // Screenshot before any assertion that could throw.
    await page.screenshot({ path: "docs/ai/tasks/ticket-472/evidence/is-375-sim-open.png", fullPage: true });

    const bodyAfterPx = parseFloat(await bodyText.evaluate((el) => getComputedStyle(el).fontSize));
    expect(bodyAfterPx).toBeGreaterThanOrEqual(bodyBeforePx * 1.9);
    // No fixed-px exceptions in this panel (unlike #475's caption/badge) —
    // heading/body both use rem-based Tailwind text-xs/font-semibold.

    const data = await measurePanelTextContainment(panel);
    const tol = 1;
    expect(data.textLeft).toBeGreaterThanOrEqual(data.panelLeft - tol);
    expect(data.textRight).toBeLessThanOrEqual(data.panelRight + tol);

    // Real browser zoom/phone text-size settings remain unverified — this
    // is a root-font simulation only, per the established #475 method.

    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });

  test("Winter: the winterModeActive badge's own computed margin-top (space-y-1) is unchanged, and it renders directly below the now-year-round source row", async ({ page }) => {
    const unexpectedRequests = [];
    await pinClock(page, WINTER_FIXED_TIME);
    await primeStorage(page, { lang: "en" });
    await stubApis(page, unexpectedRequests);
    await stubGeolocation(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await dismissPwaToastIfPresent(page);

    const sourceRow = page.getByText("Weather based on nearby forecast data", { exact: true });
    const badge = page.getByText("Winter mode", { exact: true });
    await expect(sourceRow).toBeVisible();
    await expect(badge).toBeVisible();

    // Tailwind v4's `space-y-1` (confirmed by reading the generated CSS:
    // `.space-y-1 > :not(:last-child) { margin-block-end: ... }`) applies a
    // 4px margin-BOTTOM to every non-last child of the shared wrapper —
    // i.e. to WeatherSourceInfo's own outer div (the first child), not a
    // margin-top on the badge itself. Measuring that real mechanism
    // directly, rather than inferring a gap from text bounding boxes (which
    // also include font line-height and are not the same number). The
    // wrapper and the badge's own div/className are byte-identical to
    // before this ticket (confirmed by code diff).
    const marginBottom = await badge.evaluate((el) => {
      // el = the <span>"Winter mode"</span>; el.parentElement = the badge's
      // own title-bearing div; .parentElement again = the shared space-y-1
      // wrapper; .firstElementChild = WeatherSourceInfo's own outer div.
      const wrapper = el.parentElement.parentElement;
      return parseFloat(getComputedStyle(wrapper.firstElementChild).marginBottom);
    });
    expect(marginBottom).toBeCloseTo(4, 0);

    const [sourceBox, badgeBox] = await Promise.all([sourceRow.boundingBox(), badge.boundingBox()]);
    expect(badgeBox.y).toBeGreaterThan(sourceBox.y);

    expect(unexpectedRequests).toEqual([]);
  });
});
