import { test, expect } from "@playwright/test";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TILE_FIXTURE_PATH = path.join(__dirname, "fixtures", "tile-256.png");

// Ticket #471 — real-Chromium evidence for what jsdom cannot prove (V4 in
// approved-prompt-v1.md): real Tab -> Enter/Space activation of the shared
// score-explanation <summary>, its visible focus ring (measured by
// geometry, reusing the #470 focus-ring helper pattern), and that the new
// "/ 70" header reference and the expanded explanation never get clipped by
// the table's overflow-hidden wrapper at a real 375px width (V3). Same
// same-origin API/tile stubbing convention as tests/e2e/map-best-sites-
// selection-ticket-467.spec.js and focus-ring-contrast-ticket-470.spec.js —
// no live network egress, no real coordinates/secrets.

// Three sites with distinct, widely-spaced weekly scores computed by the
// REAL scoring pipeline (useLeaderboardScores -> scoreSiteDay), including
// one genuine zero (site-3: high wind + high gust + cold temp => 0 pts/day
// => a real weekly score of 0, never an "unavailable" placeholder) so the
// pill's bare-integer text node can be proven to show "0", not "—".
const SITES = [
  { id: "site-1", name: "Site One", lat: 64.1, lon: -21.9, wind: 2, gust: 2, rain: 0, tmax: 16 },
  { id: "site-2", name: "Site Two", lat: 64.12, lon: -21.85, wind: 2, gust: 2, rain: 0, tmax: 10 },
  { id: "site-3", name: "Site Three", lat: 64.14, lon: -21.8, wind: 20, gust: 20, rain: 10, tmax: -5 },
];

const CAMPSITES_STUB = { ok: true, tier: "free", campsites: SITES.map(({ id, name, lat, lon }) => ({ id, name, lat, lon })) };
const ME_STUB_FREE = { ok: true, user: null, subscription: null, entitlements: { pro: false, proUntil: null } };
const ME_STUB_PRO = {
  ok: true,
  user: { email: "pro@example.com" },
  subscription: { status: "active", plan: "yearly" },
  entitlements: { pro: true, proUntil: "2099-01-01T00:00:00.000Z" },
};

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
function forecastPayload({ wind = 5, gust = wind, rain = 0, tmax = 10 } = {}) {
  const time = dailyDates(7);
  const fill = (v) => Array.from({ length: time.length }, () => v);
  return {
    daily: {
      time,
      temperature_2m_max: fill(tmax),
      temperature_2m_min: fill(tmax - 5),
      precipitation_sum: fill(rain),
      windspeed_10m_max: fill(wind),
      windgusts_10m_max: fill(gust),
      winddirection_10m_dominant: fill(180),
      weathercode: fill(1),
    },
    hourly: { time: [], weathercode: [], temperature_2m: [], windspeed_10m: [], windgusts_10m: [], precipitation: [], precipitation_probability: [] },
  };
}
function closeTo(a, b, eps = 0.01) {
  return Math.abs(a - b) < eps;
}

async function stubApis(page, { me = ME_STUB_FREE } = {}, unexpectedRequests) {
  const tileBuffer = await import("fs").then((fs) => fs.promises.readFile(TILE_FIXTURE_PATH));
  await page.route("**/api/**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await page.route("**/api/me**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(me) }));
  await page.route("**/api/campsites**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(CAMPSITES_STUB) }));
  await page.route("**/api/forecast**", (route) => {
    const url = new URL(route.request().url());
    const lat = Number(url.searchParams.get("latitude"));
    const lon = Number(url.searchParams.get("longitude"));
    const site = SITES.find((s) => closeTo(lat, s.lat) && closeTo(lon, s.lon));
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(forecastPayload(site)) });
  });
  await page.route(/[abc]\.tile\.openstreetmap\.org/, (route) => route.fulfill({ status: 200, contentType: "image/png", body: tileBuffer }));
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

async function primeStorage(page, { lang = "en", theme = "light" } = {}) {
  await page.addInitScript(({ l, t }) => {
    window.localStorage.setItem("lang", JSON.stringify(l));
    window.localStorage.setItem("theme", JSON.stringify(t));
  }, { l: lang, t: theme });
}
async function dismissPwaToastIfPresent(page) {
  const later = page.getByRole("button", { name: /^(Later|Síðar)$/ }).first();
  await later.click({ timeout: 1500 }).catch(() => {});
}

// Same geometry-based ring/offset detection as tests/e2e/focus-ring-
// contrast-ticket-470.spec.js — reused here only to prove the shared
// .focus-ring utility actually renders a visible ring on the new summary
// (not to re-litigate contrast, already proven/fixed by that ticket).
function installRingHelper(page) {
  return page.addInitScript(() => {
    window.__ringHasVisibleLayer = function (el) {
      const cs = getComputedStyle(el);
      if (!el.matches(":focus-visible")) return { focusVisible: false, boxShadow: cs.boxShadow };
      const boxShadow = cs.boxShadow;
      const hasRingLayer = /\d+px\s+\d+px\s+\d+px\s+[1-9]\d*px/.test(boxShadow) && boxShadow !== "none";
      return { focusVisible: true, boxShadow, hasRingLayer };
    };
  });
}

// Mouse-wheel scrolling (used to reach the ranking section) establishes
// pointer input modality, which suppresses :focus-visible even after a
// later .focus() call — same gotcha documented in focus-ring-contrast-
// ticket-470.spec.js. A Tab/Shift+Tab round trip re-establishes keyboard
// modality and lands back on the exact same element.
async function reestablishKeyboardModality(page, locator) {
  await locator.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
}

async function installEventLog(page, events) {
  page.on("console", (msg) => {
    const text = msg.text();
    const m = /^\[event\] (\S+)/.exec(text);
    if (m) events.push(m[1]);
  });
}

async function scrollToRanking(page, lang) {
  const showText = lang === "is" ? "Sjá fleiri staði" : "See more campsites";
  const hideText = lang === "is" ? "Fela lista" : "Hide list";
  for (let i = 0; i < 30; i++) {
    const visible = await page.getByText(new RegExp(`^(${showText}|${hideText})$`)).first().isVisible().catch(() => false);
    if (visible) return;
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(100);
  }
}
async function waitForAllScored(page, lang) {
  const pattern = lang === "is" ? /af 3 reiknuð/ : /from 3 scored/;
  await expect(page.getByText(pattern)).toBeVisible({ timeout: 20000 });
}
async function expandRanking(page, lang) {
  const showText = lang === "is" ? "Sjá fleiri staði" : "See more campsites";
  await page.getByRole("button", { name: showText }).click();
}

async function clipCheckWrapper(wrapperLocator) {
  return wrapperLocator.evaluate((el) => ({
    scrollWidth: el.scrollWidth,
    clientWidth: el.clientWidth,
    fits: el.scrollWidth <= el.clientWidth + 1, // +1px rounding tolerance
  }));
}

test.describe("Weekly score explanation — Ticket #471", () => {
  test("ISphone touch 375px: tap the summary to read the explanation, nothing clipped by the table wrapper, tap again to close", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 800 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "is" });
    await stubApis(page, {}, unexpectedRequests);

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "is");
    await waitForAllScored(page, "is");
    await expandRanking(page, "is");

    const wrapper = page.locator("#ranking-details-panel .overflow-hidden.rounded-xl").first();
    await expect(wrapper).toBeVisible();
    const headerFit = await clipCheckWrapper(wrapper);
    test.info().annotations.push({ type: "is-phone-header-clip", description: JSON.stringify(headerFit) });
    expect(headerFit.fits).toBe(true);

    const summary = page.getByText(translations_is_title());
    await expect(summary).toBeVisible();
    // Not `.last()` — the existing wind/shelter explanation details sits
    // LATER in DOM order than this new one, so position alone is ambiguous.
    const body = summary.locator("xpath=ancestor::details");
    await summary.tap();
    await expect(body).toHaveJSProperty("open", true);
    await expect(body).toBeVisible();

    // The details element itself must not force horizontal overflow of the
    // card (it sits OUTSIDE the table wrapper, so its own width is checked
    // directly, not via the table's overflow-hidden ancestor).
    const detailsFit = await body.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      fits: el.scrollWidth <= el.clientWidth + 1,
    }));
    test.info().annotations.push({ type: "is-phone-details-fit", description: JSON.stringify(detailsFit) });
    expect(detailsFit.fits).toBe(true);

    await page.screenshot({ path: "docs/ai/tasks/ticket-471/evidence/is-phone-explanation-open.png" });

    await summary.tap();
    await expect(body).toHaveJSProperty("open", false);

    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });

  test("EN desktop: Tab reaches the summary, Enter and Space both toggle it, with a visible focus ring", async ({ page }) => {
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, {}, unexpectedRequests);
    await installRingHelper(page);
    await page.setViewportSize({ width: 1280, height: 900 });

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "en");
    await waitForAllScored(page, "en");
    await expandRanking(page, "en");

    const summary = page.getByText("What does this score mean?");
    await reestablishKeyboardModality(page, summary);
    await expect(summary).toBeFocused();
    await page.waitForTimeout(250); // settle past any transition

    const ring = await summary.evaluate((el) => window.__ringHasVisibleLayer(el));
    test.info().annotations.push({ type: "score-explain-focus-ring", description: JSON.stringify(ring) });
    expect(ring.focusVisible).toBe(true);
    expect(ring.hasRingLayer).toBe(true);

    const details = summary.locator("xpath=ancestor::details");
    await expect(details).toHaveJSProperty("open", false);

    await page.keyboard.press("Enter");
    await expect(details).toHaveJSProperty("open", true);

    await summary.focus();
    await page.keyboard.press("Space");
    await expect(details).toHaveJSProperty("open", false);

    await page.screenshot({ path: "docs/ai/tasks/ticket-471/evidence/en-desktop-score-explain-focused.png" });
    expect(unexpectedRequests).toEqual([]);
  });

  test("EN desktop 375px width (clipping stress): longest EN strings fit inside the table wrapper and the details box", async ({ page }) => {
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, {}, unexpectedRequests);
    await page.setViewportSize({ width: 375, height: 900 });

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "en");
    await waitForAllScored(page, "en");
    await expandRanking(page, "en");

    const wrapper = page.locator("#ranking-details-panel .overflow-hidden.rounded-xl").first();
    const headerFit = await clipCheckWrapper(wrapper);
    test.info().annotations.push({ type: "en-375-header-clip", description: JSON.stringify(headerFit) });
    expect(headerFit.fits).toBe(true);

    const summary = page.getByText("What does this score mean?");
    await summary.click();
    const details = summary.locator("xpath=ancestor::details");
    const detailsFit = await details.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      fits: el.scrollWidth <= el.clientWidth + 1,
    }));
    test.info().annotations.push({ type: "en-375-details-fit", description: JSON.stringify(detailsFit) });
    expect(detailsFit.fits).toBe(true);

    expect(unexpectedRequests).toEqual([]);
  });

  test("Pro desktop: a genuine zero weekly score renders the pill's bare '0', and toggling the disclosure never fires weekly_ranking_site_clicked while a real row click still fires exactly one", async ({ page }) => {
    const unexpectedRequests = [];
    const events = [];
    await installEventLog(page, events);
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { me: ME_STUB_PRO }, unexpectedRequests);
    await page.setViewportSize({ width: 1280, height: 900 });

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "en");
    await waitForAllScored(page, "en");
    await expandRanking(page, "en");

    const rows = page.locator("#ranking-details-panel table tbody tr");
    await expect(rows).toHaveCount(3);
    // site-3 (cold + high wind/gust/rain) scores a genuine weekly 0 — must
    // show "0" in the pill, never "—" or a blank cell.
    await expect(rows.nth(2)).toContainText(SITES[2].name);
    const zeroCell = rows.nth(2).locator("td").last();
    await expect(zeroCell).toHaveText("0");

    events.length = 0;
    const summary = page.getByText("What does this score mean?");
    await summary.click();
    await summary.click();
    expect(events.filter((e) => e === "weekly_ranking_site_clicked")).toHaveLength(0);

    events.length = 0;
    await rows.nth(0).click();
    expect(events.filter((e) => e === "weekly_ranking_site_clicked")).toHaveLength(1);

    expect(unexpectedRequests).toEqual([]);
  });
});

// Small helper kept local to this file: the IS summary text, read directly
// from the real merged translations module would require an app-side
// import inside a Playwright spec (different module graph), so the literal
// string is used here instead and cross-checked by the component's own
// jsdom test (Top5Leaderboard.scoreExplain.test.jsx) against the real
// translations object.
function translations_is_title() {
  return "Hvað þýðir þessi einkunn?";
}
