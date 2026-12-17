import { test, expect } from "@playwright/test";

// Ticket #461 (weather-finder/approved-prompt-v1.md) — browser acceptance
// evidence for Weather Finder's "calmest" wind display change. Runs via
// playwright.ticket461finder.config.js, which serves the real PRODUCTION
// build (`vite preview` against dist/, not the dev server) — same
// rationale as the table/voice slices' own specs: a production build has
// no /api at all, so every /api/* response here is fully mocked via
// page.route() before navigation, entirely synthetic, no live weather call.
//
// Two campsites, matching the approved prompt's required evidence:
//  - "Calm Camp": windspeed_10m_max complete and valid for all of the
//    Free-forced 3-day window (6/6/6 m/s) -> shows the honest average
//    daily max wind label + a stated 3-day period.
//  - "Hole Camp": windspeed_10m_max has a hole at day index 1 (inside the
//    3-day window) -> shows "Insufficient data"/"Ófullnægjandi gögn",
//    never a 0-coerced or fabricated number, while still being selectable
//    (the existing retained zero-coercion ranking limitation is not this
//    ticket's concern and is not asserted on here — see
//    weather-finder/cc-report.md).
//
// What this does NOT establish: real Open-Meteo response shapes for
// missing daily fields are UNKNOWN — every fixture here is synthetic,
// chosen only to exercise this app's own branches (same caveat as the
// table/voice slices' own specs).

const SITE_CALM = { id: "calm-camp", name: "Calm Camp", lat: 64.0, lon: -21.5 };
const SITE_HOLE = { id: "hole-camp", name: "Hole Camp", lat: 64.5, lon: -22.0 };
const CAMPSITE_STUB = { ok: true, tier: "free", campsites: [SITE_CALM, SITE_HOLE] };
const ME_STUB = {
  ok: true,
  user: { email: "evidence@example.com" },
  subscription: null,
  entitlements: { pro: false, proUntil: null },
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

function buildDailyHourly({ windDaily, gustDaily }) {
  const days = windDaily.length;
  const time = Array.from({ length: days }, (_, i) => dateStr(i));
  const hourlyTime = [];
  const hourlyWind = [];
  const hourlyGust = [];
  const hourlyPrecip = [];
  const hourlyTemp = [];
  const hourlyCode = [];
  for (let d = 0; d < days; d++) {
    const w = Number.isFinite(windDaily[d]) ? windDaily[d] : 5;
    const g = Number.isFinite(gustDaily[d]) ? gustDaily[d] : 7;
    for (let h = 0; h < 24; h++) {
      hourlyTime.push(`${time[d]}T${String(h).padStart(2, "0")}:00`);
      hourlyWind.push(w);
      hourlyGust.push(g);
      hourlyPrecip.push(0);
      hourlyTemp.push(8);
      hourlyCode.push(1);
    }
  }
  return {
    daily: {
      time,
      temperature_2m_max: time.map(() => 10),
      temperature_2m_min: time.map(() => 4),
      precipitation_sum: time.map(() => 0),
      windspeed_10m_max: windDaily,
      windgusts_10m_max: gustDaily,
      winddirection_10m_dominant: time.map(() => 180),
      weathercode: time.map(() => 1),
    },
    hourly: {
      time: hourlyTime,
      windspeed_10m: hourlyWind,
      windgusts_10m: hourlyGust,
      precipitation: hourlyPrecip,
      temperature_2m: hourlyTemp,
      weathercode: hourlyCode,
    },
  };
}

// Calm Camp: complete, valid windMax for all 7 requested days (only the
// first 3 matter at Free's forced effectiveDays=3) -> average 6.0 m/s.
const CALM_PAYLOAD = buildDailyHourly({
  windDaily: [6, 6, 6, 6, 6, 6, 6],
  gustDaily: [8, 8, 8, 8, 8, 8, 8],
});

// Hole Camp: a hole at day index 1 — INSIDE the 3-day window -> incomplete.
const HOLE_PAYLOAD = buildDailyHourly({
  windDaily: [10, null, 10, 10, 10, 10, 10],
  gustDaily: [12, null, 12, 12, 12, 12, 12],
});

async function stubApis(page) {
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
    const payload = Math.abs(lat - SITE_HOLE.lat) < 0.01 ? HOLE_PAYLOAD : CALM_PAYLOAD;
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(payload) });
  });
  // Defensive: no real map tile request should ever fire from this page.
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
    window.localStorage.setItem("lastSite", JSON.stringify("calm-camp"));
    window.localStorage.setItem("campcast_route_disclaimer_seen", "true");
  }, lang);
}

async function gotoAndExpandWeatherFinder(page, lang) {
  await page.goto("/");
  await page
    .locator(".fixed.inset-0.z-\\[9999\\]")
    .waitFor({ state: "hidden" })
    .catch(() => {});
  await dismissPwaToastIfPresent(page);
  const label = lang === "is" ? "Sjá röðun staða eftir veðri" : "See sites ranked by weather";
  const showDetails = page.getByRole("button", { name: label, exact: true }).first();
  await showDetails.waitFor({ state: "visible", timeout: 15000 });
  await showDetails.click();
}

test.describe("Ticket #461 — Weather Finder calmest wind display, real app wiring, production build", () => {
  test("EN desktop: complete site shows honest average-daily-max-wind label + 3-day period, incomplete site shows Insufficient data and remains selectable", async ({
    page,
  }) => {
    await primeStorage(page, { lang: "en" });
    await stubApis(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await gotoAndExpandWeatherFinder(page, "en");

    const panel = page.locator("#weather-finder-panel");
    await expect(panel.getByText("Calm Camp")).toBeVisible();
    await expect(panel.getByText("Hole Camp")).toBeVisible();

    const calmRow = panel.getByText("Calm Camp").locator("xpath=ancestor::div[contains(@class,'odd:bg-slate-50')]").first();
    await expect(calmRow).toContainText("6.0 m/s — Average daily max wind");
    await expect(calmRow).toContainText("First 3 forecast days, including today");
    await expect(calmRow).not.toContainText("Insufficient data");

    const holeRow = panel.getByText("Hole Camp").locator("xpath=ancestor::div[contains(@class,'odd:bg-slate-50')]").first();
    await expect(holeRow).toContainText("Insufficient data");
    await expect(holeRow).not.toContainText("m/s");
    // A missing-wind candidate may still rank ahead (retained, unfixed
    // zero-coercion limitation) — not asserted here; only its own card text
    // and continued selectability are this ticket's concern.

    await page.screenshot({
      path: "outputs/ticket-461-finder-browser-evidence/calmest-complete-incomplete-en-desktop.png",
      fullPage: true,
    });

    // Incomplete site's name is still a real, working selection control.
    await page.getByRole("button", { name: /Hole Camp/ }).click();
    await expect
      .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("lastSite") || "null")))
      .toBe("hole-camp");
  });

  test("IS phone 375: same two cards, Icelandic copy, Weather Finder panel itself adds no horizontal overflow", async ({
    page,
  }) => {
    await primeStorage(page, { lang: "is" });
    await stubApis(page);
    await page.setViewportSize({ width: 375, height: 800 });
    await gotoAndExpandWeatherFinder(page, "is");

    const panel = page.locator("#weather-finder-panel");
    await expect(panel.getByText("Calm Camp")).toBeVisible();
    await expect(panel.getByText("Hole Camp")).toBeVisible();

    const calmRow = panel.getByText("Calm Camp").locator("xpath=ancestor::div[contains(@class,'odd:bg-slate-50')]").first();
    await expect(calmRow).toContainText("6.0 m/s — Meðaltal daglegra vindhámarka");
    await expect(calmRow).toContainText("Fyrstu 3 spádagar, dagurinn í dag meðtalinn");

    const holeRow = panel.getByText("Hole Camp").locator("xpath=ancestor::div[contains(@class,'odd:bg-slate-50')]").first();
    await expect(holeRow).toContainText("Ófullnægjandi gögn");

    // This component's own container must not introduce NEW horizontal
    // overflow at 375px — scoped to the Weather Finder panel itself, not
    // document.documentElement (the homepage's lazy-loaded Leaflet map
    // already overflows the full page at 375px regardless of this change,
    // a pre-existing, out-of-scope condition — see table-slice evidence).
    const panelScrollWidth = await panel.evaluate((el) => el.scrollWidth);
    expect(panelScrollWidth).toBeLessThanOrEqual(375 + 2);

    await page.screenshot({
      path: "outputs/ticket-461-finder-browser-evidence/calmest-complete-incomplete-is-phone375.png",
      fullPage: true,
    });
  });
});
