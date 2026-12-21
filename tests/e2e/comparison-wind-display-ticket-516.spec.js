import { test, expect } from "@playwright/test";

// Ticket #516 — browser acceptance evidence for the homepage candidate
// comparison's new honest raw-wind display (HomeDecisionCard's compact
// wind line, wired via useComparisonState's additive windDisplay) and for
// Brochure/InstantComparison's fixed wind row. Runs via
// playwright.ticket516.config.js, which serves the real PRODUCTION build
// (`vite preview` against dist/, not the dev server) — same rationale as
// every other #461/#516-adjacent spec: a production build has no /api at
// all, so every /api/* response here is fully mocked via page.route()
// before navigation, entirely synthetic, no live weather call.
//
// Ticket #442 (C5) — the first test.describe below (homepage
// HomeDecisionCard) is UPDATED in place to assert the new compact
// comparison TABLE (wind + temperature + precipitation, real site names)
// that replaced #516's wind-only line, reusing this same already-complete
// 7-day fixture per C5's own instruction ("the new multi-day mocked
// fixture must be complete"). The second test.describe (Brochure/
// InstantComparison) is completely UNTOUCHED — that demo is out of this
// ticket's scope.
//
// Two synthetic campsites:
//  - "Current Camp" (selected/home site): day 0 has an isolated 18 m/s
//    wind event at 03:00 with the rest of the day calm — same RC-01-style
//    fixture used throughout #461 — producing a real raw-vs-weighted
//    DIVERGENCE (windMaxDisplay=18 that day vs a much milder time-weighted
//    decision windMax); days 1-2 are calm, rainy and cold overall so its
//    total score is low.
//  - "Candidate Camp" (~6km away, well within the homepage's 50km radius):
//    calm, dry, mild every day — a much higher score, so it reliably
//    qualifies as comparisonState.best.
//
// What this does NOT establish: real Open-Meteo response shapes for
// missing daily fields are UNKNOWN — every fixture here is synthetic,
// chosen only to exercise this app's own branches (same caveat as every
// other #461/#516 browser spec).

const SITE_CURRENT = { id: "current-camp", name: "Current Camp", lat: 64.0, lon: -21.5 };
const SITE_CANDIDATE = { id: "candidate-camp", name: "Candidate Camp", lat: 64.05, lon: -21.45 };
const CAMPSITE_STUB = { ok: true, tier: "pro", campsites: [SITE_CURRENT, SITE_CANDIDATE] };
const ME_STUB = {
  ok: true,
  user: { email: "evidence@example.com" },
  subscription: null,
  entitlements: { pro: true, proUntil: null },
};

function todayISO() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function dateStr(offsetDays) {
  const d = new Date(todayISO());
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function hourlyAllDays(days, dayFn) {
  const time = [];
  const windspeed_10m = [];
  const windgusts_10m = [];
  const precipitation = [];
  const temperature_2m = [];
  const weathercode = [];
  for (let d = 0; d < days.length; d++) {
    const date = days[d];
    const { atHour, wind, gust, rain, temp, code } = dayFn(d);
    for (let h = 0; h < 24; h++) {
      time.push(`${date}T${String(h).padStart(2, "0")}:00`);
      const isSpike = atHour != null && h === atHour;
      windspeed_10m.push(isSpike ? wind : 0);
      windgusts_10m.push(isSpike ? gust : 0);
      precipitation.push(rain ?? 0);
      temperature_2m.push(temp ?? 5);
      weathercode.push(code ?? 1);
    }
  }
  return { time, windspeed_10m, windgusts_10m, precipitation, temperature_2m, weathercode };
}

const DAYS = Array.from({ length: 7 }, (_, i) => dateStr(i));

// Current Camp: day0 isolated 18 m/s @03:00 (RC-01-style divergence —
// daily raw max 18, but the rest of the day calm so the time-weighted
// decision windMax is much milder); days1-2 calm but cold+rainy to keep
// the total score low; days3-6 same as day2 (irrelevant to the 3-day
// display window, present only so the real app's own 7-day fetch has data).
function currentHourlyDay(d) {
  if (d === 0) return { atHour: 3, wind: 18, gust: 22, rain: 0, temp: 2, code: 1 };
  return { atHour: null, wind: 0, gust: 0, rain: 8, temp: 1, code: 61 };
}
const CURRENT_HOURLY = hourlyAllDays(DAYS, currentHourlyDay);
const CURRENT_PAYLOAD = {
  daily: {
    time: DAYS,
    temperature_2m_max: DAYS.map((_, i) => (i === 0 ? 4 : 2)),
    temperature_2m_min: DAYS.map(() => -2),
    precipitation_sum: DAYS.map((_, i) => (i === 0 ? 0 : 8)),
    windspeed_10m_max: DAYS.map((_, i) => (i === 0 ? 18 : 9)),
    windgusts_10m_max: DAYS.map((_, i) => (i === 0 ? 22 : 11)),
    winddirection_10m_dominant: DAYS.map(() => 180),
    weathercode: DAYS.map((_, i) => (i === 0 ? 1 : 61)),
  },
  hourly: CURRENT_HOURLY,
};

// Candidate Camp: calm, dry, mild every day — scores far higher than
// Current Camp, so it reliably qualifies as comparisonState.best within
// the homepage's 50km radius. useLeaderboardScores reads ONLY daily
// fields (never hourly) for its own rows — hourly here just mirrors daily
// so the payload is self-consistent, not because it's read for scoring.
const CANDIDATE_PAYLOAD = {
  daily: {
    time: DAYS,
    temperature_2m_max: DAYS.map(() => 15),
    temperature_2m_min: DAYS.map(() => 8),
    precipitation_sum: DAYS.map(() => 0),
    windspeed_10m_max: DAYS.map(() => 4),
    windgusts_10m_max: DAYS.map(() => 6),
    winddirection_10m_dominant: DAYS.map(() => 180),
    weathercode: DAYS.map(() => 1),
  },
  hourly: hourlyAllDays(DAYS, () => ({ atHour: 12, wind: 4, gust: 6, rain: 0, temp: 15, code: 1 })),
};

// Candidate Camp (raw-missing variant): day1 (the 2nd of the first 3 days)
// has NO raw daily wind at all, even though a valid calm value exists from
// hourly — the candidate side of the compact wind line must show
// "Insufficient data", never borrow or fabricate a number.
const CANDIDATE_PAYLOAD_RAW_MISSING = {
  daily: {
    ...CANDIDATE_PAYLOAD.daily,
    windspeed_10m_max: DAYS.map((_, i) => (i === 1 ? null : 4)),
    windgusts_10m_max: DAYS.map((_, i) => (i === 1 ? null : 6)),
  },
  hourly: CANDIDATE_PAYLOAD.hourly,
};

async function stubApis(page, { candidateRawMissing = false } = {}) {
  await page.route("**/api/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "{}" })
  );
  await page.route("**/api/me**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(ME_STUB) })
  );
  await page.route("**/api/campsites**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(CAMPSITE_STUB) })
  );
  await page.route("**/api/forecast**", (route) => {
    const url = new URL(route.request().url());
    const lat = Number(url.searchParams.get("latitude"));
    const isCandidate = Math.abs(lat - SITE_CANDIDATE.lat) < 0.01;
    const payload = isCandidate
      ? candidateRawMissing
        ? CANDIDATE_PAYLOAD_RAW_MISSING
        : CANDIDATE_PAYLOAD
      : CURRENT_PAYLOAD;
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(payload) });
  });
  await page.route("**/tile.openstreetmap.org/**", (route) => route.abort());
}

async function dismissPwaToastIfPresent(page) {
  const later = page.getByRole("button", { name: /^(Later|Síðar)$/ }).first();
  await later.click({ timeout: 1500 }).catch(() => {});
}

async function primeStorage(page, { lang }) {
  await page.addInitScript((langValue) => {
    window.localStorage.setItem("lang", JSON.stringify(langValue));
    window.localStorage.setItem("theme", JSON.stringify("light"));
    window.localStorage.setItem("lastSite", JSON.stringify("current-camp"));
    window.localStorage.setItem("campcast_route_disclaimer_seen", "true");
  }, lang);
}

async function gotoHome(page) {
  await page.goto("/");
  await page
    .locator(".fixed.inset-0.z-\\[9999\\]")
    .waitFor({ state: "hidden" })
    .catch(() => {});
  await dismissPwaToastIfPresent(page);
}

const CANONICAL_TITLES_EN = /^(Stay put|Move camp|Consider moving)$/;
const CANONICAL_TITLES_IS = /^(Best að vera kyrr í bili|Færðu þig|Íhugaðu að færa þig)$/;

test.describe("Ticket #516/#442 — homepage candidate comparison table (wind/temp/precipitation), real app wiring, production build", () => {
  test("EN desktop: complete table shows real raw means/totals for both sides, both real site names, period caption + qualifier, canonical recommendation still renders, no crash", async ({
    page,
  }) => {
    await primeStorage(page, { lang: "en" });
    await stubApis(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await gotoHome(page);

    // The canonical decision card still renders a real recommendation —
    // unaffected by the new table (not asserting which one, since the real
    // routePlannerSummary engine, not mocked here, decides the exact
    // verdict independently of this comparison's own candidate selection).
    await expect(page.getByText(CANONICAL_TITLES_EN)).toBeVisible({ timeout: 15000 });

    // Candidate identity + comparison table, scoped to the decision card
    // (avoids matching "Candidate Camp" if it also appears elsewhere, e.g.
    // the leaderboard/map/weather finder further down the page).
    const candidateNameChip = page.getByText("Candidate Camp").first();
    await expect(candidateNameChip).toBeVisible({ timeout: 15000 });
    const card = candidateNameChip.locator("xpath=ancestor::div[contains(@class,'rounded-2xl')][1]");

    // Wind: raw daily max day0=18, days1-2=9 each -> mean (18+9+9)/3=12.0;
    // candidate (4+4+4)/3=4.0 — the real raw mean, not the much milder
    // time-weighted decision value this exact fixture produces elsewhere.
    await expect(card).toContainText("12.0 m/s");
    await expect(card).toContainText("4.0 m/s");
    // Temperature: current raw daily highs [4,2,2] -> mean 2.7°C; candidate
    // [15,15,15] -> mean 15.0°C.
    await expect(card).toContainText("2.7 °C");
    await expect(card).toContainText("15.0 °C");
    // Precipitation: current raw daily totals [0,8,8] -> SUM 16.0mm;
    // candidate [0,0,0] -> SUM 0.0mm (the wet-vs-dry case).
    await expect(card).toContainText("16.0 mm");
    await expect(card).toContainText("0.0 mm");
    // Both real site names appear as column headers, never "Here".
    await expect(card).toContainText("Current Camp");
    await expect(card.getByText("Here", { exact: true })).toHaveCount(0);
    await expect(card).toContainText("3-day forecast comparison");
    await expect(card).toContainText("values summarize the shown 3-day period");
    // Wet-case (16mm vs 0mm) rain chip uses the neutral label, never a dry/win claim.
    await expect(card).toContainText("Precipitation comparison");
    await expect(card).not.toContainText("Drier");

    await page.screenshot({
      path: "outputs/ticket-516-browser-evidence/divergence-en-desktop.png",
      fullPage: true,
    });
  });

  test("IS phone 375: same complete fixture, Icelandic copy, decision card itself adds no horizontal overflow", async ({
    page,
  }) => {
    await primeStorage(page, { lang: "is" });
    await stubApis(page);
    await page.setViewportSize({ width: 375, height: 800 });
    await gotoHome(page);

    await expect(page.getByText(CANONICAL_TITLES_IS)).toBeVisible({ timeout: 15000 });

    const candidateNameChip = page.getByText("Candidate Camp").first();
    await expect(candidateNameChip).toBeVisible({ timeout: 15000 });
    const card = candidateNameChip.locator("xpath=ancestor::div[contains(@class,'rounded-2xl')][1]");

    await expect(card).toContainText("12.0 m/s");
    await expect(card).toContainText("4.0 m/s");
    await expect(card).toContainText("2.7 °C");
    await expect(card).toContainText("15.0 °C");
    await expect(card).toContainText("16.0 mm");
    await expect(card).toContainText("0.0 mm");
    await expect(card).toContainText("Current Camp");
    await expect(card).toContainText("3 daga samanburður á veðurspá");
    await expect(card).toContainText("Úrkomusamanburður");

    // This card's own container must not introduce NEW horizontal overflow
    // at 375px — scoped to the decision card itself, not
    // document.documentElement (the homepage's lazy-loaded Leaflet map
    // already overflows the full page at 375px regardless of this change,
    // a pre-existing, out-of-scope condition — see the #461 table slice's
    // own evidence).
    const cardScrollWidth = await card.evaluate((el) => el.scrollWidth);
    expect(cardScrollWidth).toBeLessThanOrEqual(375 + 2);

    await page.screenshot({
      path: "outputs/ticket-516-browser-evidence/divergence-is-phone375.png",
      fullPage: true,
    });
  });

  test("EN desktop: candidate's raw wind missing on one of the 3 days -> only the wind cell shows Insufficient data; temp/precipitation (unaffected metrics) still render their own real numbers", async ({
    page,
  }) => {
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { candidateRawMissing: true });
    await page.setViewportSize({ width: 1280, height: 900 });
    await gotoHome(page);

    await expect(page.getByText(CANONICAL_TITLES_EN)).toBeVisible({ timeout: 15000 });

    const candidateNameChip = page.getByText("Candidate Camp").first();
    await expect(candidateNameChip).toBeVisible({ timeout: 15000 });
    const card = candidateNameChip.locator("xpath=ancestor::div[contains(@class,'rounded-2xl')][1]");

    await expect(card).toContainText("12.0 m/s"); // current wind unaffected
    await expect(card).toContainText("Insufficient data"); // candidate wind fails closed
    await expect(card).not.toContainText("4.0 m/s"); // never shows a partial-window mean
    // Temperature/precipitation are independent metrics — the candidate's
    // own missing wind field never withholds them.
    await expect(card).toContainText("15.0 °C");
    await expect(card).toContainText("0.0 mm");

    await page.screenshot({
      path: "outputs/ticket-516-browser-evidence/raw-missing-en-desktop.png",
      fullPage: true,
    });
  });
});

test.describe("Ticket #516 — Brochure/InstantComparison fixed wind row, no live call", () => {
  test("EN: Brochure's demo shows the honest wind row + qualifier label, example period (R1), wind-percentage delta text is absent", async ({
    page,
  }) => {
    // Brochure is a fully static page (no API calls at all) — still routed
    // through the same defensive catch-all/tile-abort as every other test
    // here, even though nothing is expected to hit it.
    await stubApis(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/brochure?lang=en");
    await page
      .locator(".fixed.inset-0.z-\\[9999\\]")
      .waitFor({ state: "hidden" })
      .catch(() => {});

    // Current Camp demo row: (9+7+8)/3 = 8.0; Selfoss demo row: (2.5+3+3.5)/3 = 3.0.
    await expect(page.getByText("8.0 m/s")).toBeVisible();
    await expect(page.getByText("3.0 m/s")).toBeVisible();
    await expect(page.getByText(/Average daily max wind/).first()).toBeVisible();
    await expect(page.getByText(/% less wind/)).toHaveCount(0);

    // Ticket #516 R1 — the fixed demo dates (2026-06-10..12) are never
    // "today"; the example wording must render instead, and the old
    // "including today" claim must be gone entirely from this page.
    await expect(page.getByText(/Example: 3 sample days/).first()).toBeVisible();
    await expect(page.getByText(/including today/)).toHaveCount(0);

    await page.screenshot({
      path: "outputs/ticket-516-browser-evidence/brochure-en-desktop.png",
      fullPage: true,
    });
  });

  test("IS: same demo, Icelandic copy, example period (R1), wind-percentage delta text absent", async ({ page }) => {
    await stubApis(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/brochure?lang=is");
    await page
      .locator(".fixed.inset-0.z-\\[9999\\]")
      .waitFor({ state: "hidden" })
      .catch(() => {});

    await expect(page.getByText("8.0 m/s")).toBeVisible();
    await expect(page.getByText("3.0 m/s")).toBeVisible();
    await expect(page.getByText(/Meðaltal daglegra vindhámarka/).first()).toBeVisible();
    await expect(page.getByText(/minni vindur/)).toHaveCount(0);

    await expect(page.getByText(/Dæmi: 3 dagar/).first()).toBeVisible();
    await expect(page.getByText(/dagurinn í dag meðtalinn/)).toHaveCount(0);
  });
});
