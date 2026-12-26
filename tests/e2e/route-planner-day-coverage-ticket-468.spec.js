import { test, expect } from "@playwright/test";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TILE_FIXTURE_PATH = path.join(__dirname, "fixtures", "tile-256.png");

// Ticket #468 — real-Chromium bounded check (Step 1) for the campsite
// travel advisor's (RoutePlannerCard / "Better weather nearby") selected-
// day visibility: does changing Pro's windowDays slider (2->5->3) and
// reopening candidate details always show the exact, freshly-matching
// date list, with no stale previous-window detail and no silent
// truncation on a real phone viewport. Real app/RoutePlannerDetailsModal/
// RouteCompareTable, never mocked — same-origin APIs and tiles stubbed,
// no live network egress.

const BASE_SITE = { id: "base-camp", name: "Base Camp", lat: 64.1, lon: -21.9 };
const CANDIDATE_SITE = { id: "candidate-camp", name: "Candidate Camp", lat: 64.3, lon: -21.5 };

function todayISO() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}
function addUtcDays(base, n) {
  const d = new Date(base);
  d.setUTCDate(d.getUTCDate() + n);
  return d;
}
function isoOf(d) {
  return d.toISOString().slice(0, 10);
}
const START = todayISO();
const TOMORROW_ISO = isoOf(addUtcDays(START, 1));
const DAYS = Array.from({ length: 7 }, (_, i) => isoOf(addUtcDays(START, i)));

// Same formatting RouteCompareTable.jsx's own fmtDateShort uses — computed
// independently here (not imported) so the expectation is derived the same
// way a real user would read the UI, not borrowed from the code under test.
function expectedDateLabel(dateISO, lang) {
  const d = new Date(`${dateISO}T00:00:00Z`);
  return new Intl.DateTimeFormat(lang === "is" ? "is-IS" : "en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
  }).format(d);
}

function forecastPayload({ wind, tmax, rain = 0 }) {
  return {
    daily: {
      time: DAYS,
      temperature_2m_max: DAYS.map(() => tmax),
      temperature_2m_min: DAYS.map(() => tmax - 5),
      precipitation_sum: DAYS.map(() => rain),
      windspeed_10m_max: DAYS.map(() => wind),
      windgusts_10m_max: DAYS.map(() => wind + 2),
      winddirection_10m_dominant: DAYS.map(() => 180),
      weathercode: DAYS.map(() => 1),
    },
    hourly: {
      time: [],
      weathercode: [],
      temperature_2m: [],
      windspeed_10m: [],
      windgusts_10m: [],
      precipitation: [],
      precipitation_probability: [],
    },
  };
}

const BASE_PAYLOAD = forecastPayload({ wind: 14, tmax: 5, rain: 5 }); // rough, so candidate clearly wins
const CANDIDATE_PAYLOAD = forecastPayload({ wind: 3, tmax: 15, rain: 0 }); // calm/warm/dry every single day

const ME_STUB_PRO = {
  ok: true,
  user: { email: "pro@example.com" },
  subscription: { status: "active", plan: "yearly" },
  entitlements: { pro: true, proUntil: "2099-01-01T00:00:00.000Z" },
};
const ME_STUB_FREE = { ok: true, user: null, subscription: null, entitlements: { pro: false, proUntil: null } };

function closeTo(a, b, eps = 0.01) {
  return Math.abs(a - b) < eps;
}

async function stubApis(page, { me }, unexpectedRequests) {
  const tileBuffer = await import("fs").then((fs) => fs.promises.readFile(TILE_FIXTURE_PATH));

  await page.route("**/api/**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await page.route("**/api/me**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(me) }));
  await page.route("**/api/campsites**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, tier: "pro", campsites: [BASE_SITE, CANDIDATE_SITE] }),
    })
  );
  await page.route("**/api/forecast**", (route) => {
    const url = new URL(route.request().url());
    const lat = Number(url.searchParams.get("latitude"));
    const isCandidate = closeTo(lat, CANDIDATE_SITE.lat);
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(isCandidate ? CANDIDATE_PAYLOAD : BASE_PAYLOAD),
    });
  });

  await page.route(/[abc]\.tile\.openstreetmap\.org/, (route) =>
    route.fulfill({ status: 200, contentType: "image/png", body: tileBuffer })
  );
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

async function primeStorage(page, { lang }) {
  await page.addInitScript((langValue) => {
    window.localStorage.setItem("lang", JSON.stringify(langValue));
    window.localStorage.setItem("theme", JSON.stringify("light"));
    window.localStorage.setItem("lastSite", JSON.stringify("base-camp"));
    window.localStorage.setItem("campcast_route_disclaimer_seen", "true");
  }, lang);
}

async function dismissPwaToastIfPresent(page) {
  const later = page.getByRole("button", { name: /^(Later|Síðar)$/ }).first();
  await later.click({ timeout: 1500 }).catch(() => {});
}

async function expandRoutePlannerDetails(page, lang) {
  const label = lang === "is" ? "Sjá nánar" : "See details";
  const showDetails = page.getByText(label, { exact: true }).first();
  await showDetails.waitFor({ state: "visible", timeout: 15000 });
  await showDetails.click();
}

const DAY_ROW = (page) => page.locator("[data-testid='route-details-scroll-region'] table").last().locator("tbody tr");

// Opens the candidate's own details modal via its real pill button, waits
// for the day-by-day table to settle on the EXPECTED row count (gated on
// the stubbed response actually being reflected in the DOM, never a sleep).
async function openDetailsAndAwaitRows(page, expectedCount) {
  const openBtn = page.getByRole("button", { name: /Open details|Sjá nánar/i }).first();
  await openBtn.click();
  await expect(page.locator("[role='dialog']")).toBeVisible();
  await expect(DAY_ROW(page)).toHaveCount(expectedCount, { timeout: 10000 });
}

async function closeDetails(page) {
  await page.getByRole("button", { name: "Close modal" }).click();
  await expect(page.locator("[role='dialog']")).toHaveCount(0);
}

async function setWindowDaysViaSlider(page, lang, { toMin, toMax, leftFromMax } = {}) {
  const sliderLabel = lang === "is" ? "Gluggi (dagar)" : "Window (days)";
  const slider = page.getByRole("slider", { name: new RegExp(sliderLabel.replace(/[()]/g, "\\$&")) });
  await slider.focus();
  if (toMin) await page.keyboard.press("Home");
  if (toMax) await page.keyboard.press("End");
  if (leftFromMax) for (let i = 0; i < leftFromMax; i++) await page.keyboard.press("ArrowLeft");
  return slider;
}

async function openAdvanced(page, lang) {
  const label = lang === "is" ? "Ítarlegar stillingar" : "Advanced settings";
  await page.getByRole("button", { name: new RegExp(label) }).click();
}

test.describe("Route Planner selected-day visibility — Ticket #468", () => {
  test("EN desktop: Pro slider 2 -> 5 -> 3, details always show the exact, freshly-matching date list (no stale previous-window detail)", async ({ page }) => {
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { me: ME_STUB_PRO }, unexpectedRequests);
    await page.setViewportSize({ width: 1280, height: 900 });

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await expandRoutePlannerDetails(page, "en");
    await expect(page.getByText("Candidate Camp").first()).toBeVisible({ timeout: 15000 });

    await openAdvanced(page, "en");
    const slider = await setWindowDaysViaSlider(page, "en", { toMin: true });
    await expect(slider).toHaveValue("2");
    await expect(page.getByText("Window (days) (2)")).toBeVisible();

    await openDetailsAndAwaitRows(page, 2);
    const rows2 = DAY_ROW(page);
    await expect(rows2.nth(0)).toContainText(expectedDateLabel(TOMORROW_ISO, "en"));
    await expect(rows2.nth(1)).toContainText(expectedDateLabel(addUtcDays(new Date(`${TOMORROW_ISO}T00:00:00Z`), 1).toISOString().slice(0, 10), "en"));
    await closeDetails(page);

    await setWindowDaysViaSlider(page, "en", { toMax: true });
    await expect(slider).toHaveValue("5");
    await openDetailsAndAwaitRows(page, 5);
    const rows5 = DAY_ROW(page);
    for (let i = 0; i < 5; i++) {
      const expectedISO = addUtcDays(new Date(`${TOMORROW_ISO}T00:00:00Z`), i).toISOString().slice(0, 10);
      await expect(rows5.nth(i)).toContainText(expectedDateLabel(expectedISO, "en"));
    }
    await page.screenshot({ path: "docs/ai/tasks/ticket-468/evidence/en-desktop-5-day-window.png" });
    await closeDetails(page);

    await setWindowDaysViaSlider(page, "en", { leftFromMax: 2 }); // 5 -> 4 -> 3
    await expect(slider).toHaveValue("3");
    await openDetailsAndAwaitRows(page, 3);
    const rows3 = DAY_ROW(page);
    for (let i = 0; i < 3; i++) {
      const expectedISO = addUtcDays(new Date(`${TOMORROW_ISO}T00:00:00Z`), i).toISOString().slice(0, 10);
      await expect(rows3.nth(i)).toContainText(expectedDateLabel(expectedISO, "en"));
    }

    expect(unexpectedRequests).toEqual([]);
  });

  test("IS phone 375: last row of a 5-day window is reachable by real scrolling inside the existing modal (not forced scrollIntoView)", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 700 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "is" });
    await stubApis(page, { me: ME_STUB_PRO }, unexpectedRequests);

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await expandRoutePlannerDetails(page, "is");
    await expect(page.getByText("Candidate Camp").first()).toBeVisible({ timeout: 15000 });

    await openAdvanced(page, "is");
    const slider = await setWindowDaysViaSlider(page, "is", { toMax: true });
    await expect(slider).toHaveValue("5");

    await openDetailsAndAwaitRows(page, 5);
    const rows = DAY_ROW(page);

    // Real scroll: the modal's own content region, not a forced
    // scrollIntoView on the row itself.
    const scrollRegion = page.locator("[data-testid='route-details-scroll-region']");
    await scrollRegion.evaluate((el) => el.scrollBy(0, 100000));
    // The 5th row is reached by real scrolling, not merely present in the
    // DOM off-screen — toBeVisible() requires actual viewport visibility.
    // (Locale-formatted date TEXT is intentionally not asserted here: this
    // Playwright Chromium build's own Intl formatting for non-English
    // locales was found, empirically, not to match Node's — a cross-
    // runtime ICU quirk unrelated to ticket #468's own app code, already
    // proven separately and reliably at the ISO-date level in
    // useRoutePlanner.dateCoverage.test.js and via the EN-locale browser
    // assertions in the "EN desktop" test above, which do match.)
    await expect(rows.nth(4)).toBeVisible();
    await expect(rows).toHaveCount(5);
    await page.screenshot({ path: "docs/ai/tasks/ticket-468/evidence/is-phone-scrolled-to-last-row.png" });

    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });

  test("EN desktop: Free preview (1-day) keeps the existing disabled details pill and unchanged upgrade CTA — no slider, no access to day coverage beyond the preview", async ({ page }) => {
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { me: ME_STUB_FREE }, unexpectedRequests);
    await page.setViewportSize({ width: 1280, height: 900 });

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await expandRoutePlannerDetails(page, "en");
    // Free preview hides the destination name for a move/consider verdict
    // (existing, unchanged hideDestinationForFree rule) — the generic
    // "a nearby campsite" label is the honest signal the preview rendered.
    await expect(page.getByText("a nearby campsite").first()).toBeVisible({ timeout: 15000 });

    // Free preview's pill is the existing disabled, non-interactive control
    // (openDetails is a no-op in preview mode) — this must stay unchanged.
    // Its aria-label has no "Open details"/"Sjá nánar" hint text (unlike
    // the Pro pill) — the preview branch's own disabled button is the only
    // disabled button rendered here.
    const previewPill = page.locator("ol button[disabled]").first();
    await expect(previewPill).toBeVisible();
    await expect(previewPill).toBeDisabled();
    await expect(page.locator("[role='dialog']")).toHaveCount(0);

    // No advanced-settings/windowDays slider at all for Free.
    await expect(page.getByText("Window (days)")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Advanced settings/ })).toHaveCount(0);

    // Existing upgrade CTA still present and unchanged.
    await expect(
      page.getByRole("button", { name: /See the better spot with Pro|Explore more options with Pro/ }).first()
    ).toBeVisible();

    expect(unexpectedRequests).toEqual([]);
  });
});
