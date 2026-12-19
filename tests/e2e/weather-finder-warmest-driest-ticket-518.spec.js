import { test, expect } from "@playwright/test";

// Ticket #518 (warmest-driest/approved-prompt-v1.md) — browser acceptance
// evidence for Weather Finder's Warmest/Driest missing-data ELIGIBILITY
// fix: a site missing a required input for the active mode's own formula
// (Warmest: tmax/rain/windMax; Driest: rain/windMax) is excluded from that
// mode's own ranking and shown as a separate, unranked row (name + generic
// reason + period, no rank/score/metric number). Runs via
// playwright.ticket518warmestdriest.config.js, serving the real
// PRODUCTION build (`vite preview` against dist/, not the dev server) —
// same rationale as every other #461/#516/#517/#518-adjacent spec: fully
// mocked /api/*, 0 live calls, real app wiring (WeatherFinder,
// WeatherFinderCard, weatherFinderRanking.js, all real, nothing mocked).
//
// Two campsites (besides the selected base site, itself always fully
// valid and so always ranked in both modes):
//  - "Complete Camp": valid tmax/rain/windMax -> ranked in BOTH Warmest
//    and Driest.
//  - "No Temp Camp": tmax missing every day, rain/windMax valid -> UNRANKED
//    for Warmest (tmax required) but RANKED for Driest (temperature is not
//    a Driest input) — the key cross-mode distinction this ticket adds.
//    (Warmest's own required-input set {tmax, rain, windMax} is a strict
//    superset of Driest's {rain, windMax} — there is no field Driest
//    requires that Warmest does not, so a single "missing rain" fixture
//    would exclude both modes identically and demonstrate nothing extra;
//    the asymmetric case above is the one genuinely distinguishing fixture.)
//
// What this does NOT establish: real Open-Meteo response shapes for
// missing daily fields are UNKNOWN — every fixture here is synthetic,
// chosen only to exercise this app's own branches (same caveat as every
// other #461/#516/#517/#518 browser spec in this repo).

const SITE_BASE = { id: "base-camp", name: "Base Camp", lat: 64.0, lon: -21.5 };
const SITE_COMPLETE = { id: "complete-camp", name: "Complete Camp", lat: 64.05, lon: -21.45 };
const SITE_NO_TEMP = { id: "no-temp-camp", name: "No Temp Camp", lat: 64.1, lon: -21.4 };

const CAMPSITE_STUB = {
  ok: true,
  tier: "pro",
  campsites: [SITE_BASE, SITE_COMPLETE, SITE_NO_TEMP],
};
// Pro (not Free) so the combined ranked+unranked cap (999) never truncates
// anything in this fixture — the point under test is the eligibility
// partition itself, not the separate, already-covered Free/Pro cap
// behavior (see WeatherFinder.warmestDriestEligibilityCap.test.jsx).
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

function buildDailyHourly({ tmaxDaily, rainDaily, windDaily }) {
  const days = tmaxDaily.length;
  const time = Array.from({ length: days }, (_, i) => dateStr(i));
  const hourlyTime = [];
  const hourlyWind = [];
  const hourlyGust = [];
  const hourlyPrecip = [];
  const hourlyTemp = [];
  const hourlyCode = [];
  for (let d = 0; d < days; d++) {
    const w = Number.isFinite(windDaily[d]) ? windDaily[d] : 3;
    const r = Number.isFinite(rainDaily[d]) ? rainDaily[d] : 0;
    const tx = Number.isFinite(tmaxDaily[d]) ? tmaxDaily[d] : 10;
    for (let h = 0; h < 24; h++) {
      hourlyTime.push(`${time[d]}T${String(h).padStart(2, "0")}:00`);
      hourlyWind.push(w);
      hourlyGust.push(w + 2);
      hourlyPrecip.push(h === 12 ? r : 0);
      hourlyTemp.push(tx);
      hourlyCode.push(1);
    }
  }
  return {
    daily: {
      time,
      temperature_2m_max: tmaxDaily,
      temperature_2m_min: tmaxDaily.map((v) => (Number.isFinite(v) ? v - 5 : null)),
      precipitation_sum: rainDaily,
      windspeed_10m_max: windDaily,
      windgusts_10m_max: windDaily.map((v) => (Number.isFinite(v) ? v + 2 : null)),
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

const DAYS7 = 7;
const BASE_PAYLOAD = buildDailyHourly({
  tmaxDaily: new Array(DAYS7).fill(8),
  rainDaily: new Array(DAYS7).fill(2),
  windDaily: new Array(DAYS7).fill(4),
});
const COMPLETE_PAYLOAD = buildDailyHourly({
  tmaxDaily: new Array(DAYS7).fill(15),
  rainDaily: new Array(DAYS7).fill(0),
  windDaily: new Array(DAYS7).fill(3),
});
const NO_TEMP_PAYLOAD = buildDailyHourly({
  tmaxDaily: new Array(DAYS7).fill(null),
  rainDaily: new Array(DAYS7).fill(1),
  windDaily: new Array(DAYS7).fill(3),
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
    let payload = BASE_PAYLOAD;
    if (Math.abs(lat - SITE_COMPLETE.lat) < 0.01) payload = COMPLETE_PAYLOAD;
    else if (Math.abs(lat - SITE_NO_TEMP.lat) < 0.01) payload = NO_TEMP_PAYLOAD;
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
    window.localStorage.setItem("lastSite", JSON.stringify("base-camp"));
    window.localStorage.setItem("campcast_route_disclaimer_seen", "true");
  }, lang);
}

async function gotoAndOpenWeatherFinder(page, lang) {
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

test.describe("Ticket #518 — Weather Finder Warmest/Driest missing-data eligibility, real app wiring, production build", () => {
  test("EN desktop: Warmest excludes the no-temp site; Driest ranks the SAME site since temperature isn't its input", async ({
    page,
  }) => {
    await primeStorage(page, { lang: "en" });
    await stubApis(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await gotoAndOpenWeatherFinder(page, "en");

    const panel = page.locator("#weather-finder-panel");
    await page.getByRole("button", { name: /Warmest/i }).click();

    await expect(panel.getByText("Complete Camp")).toBeVisible();
    await expect(panel.getByText("Base Camp")).toBeVisible(); // base site itself is fully valid too
    await expect(panel.getByText("No Temp Camp")).toBeVisible(); // unranked: tmax required
    await expect(panel.getByText("Unranked — insufficient data")).toBeVisible();
    await expect(panel.getByText("Insufficient data to rank for this period")).toBeVisible();

    const noTempRowWarmest = panel
      .getByText("No Temp Camp")
      .locator("xpath=ancestor::div[contains(@class,'rounded-lg')]")
      .first();
    await expect(noTempRowWarmest).not.toContainText("°C");

    await page.getByRole("button", { name: /Driest/i }).click();
    await expect(panel.getByText("Complete Camp")).toBeVisible();
    // Same site, now RANKED: temperature is not a Driest input, only its
    // own rain/windMax (both valid) matter.
    await expect(panel.getByText("No Temp Camp")).toBeVisible();
    await expect(panel.getByText("Unranked — insufficient data")).toHaveCount(0);

    const noTempRowDriest = panel
      .getByText("No Temp Camp")
      .locator("xpath=ancestor::div[contains(@class,'rounded-lg')]")
      .first();
    await expect(noTempRowDriest).toContainText(/rain day/);
    await expect(noTempRowDriest).not.toContainText("Insufficient data to rank for this period");

    await page.screenshot({
      path: "outputs/ticket-518-warmestdriest-browser-evidence/mixed-ranked-unranked-en-desktop.png",
      fullPage: true,
    });

    // The site's name is a real, working selection control in both states.
    await page.getByRole("button", { name: /No Temp Camp/ }).click();
    await expect
      .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("lastSite") || "null")))
      .toBe("no-temp-camp");
  });

  test("IS phone 375: same cross-mode distinction, Icelandic copy, Weather Finder panel adds no horizontal overflow", async ({
    page,
  }) => {
    await primeStorage(page, { lang: "is" });
    await stubApis(page);
    await page.setViewportSize({ width: 375, height: 800 });
    await gotoAndOpenWeatherFinder(page, "is");

    const panel = page.locator("#weather-finder-panel");
    await page.getByRole("button", { name: /Hlýjast/i }).click();

    await expect(panel.getByText("No Temp Camp")).toBeVisible();
    await expect(panel.getByText("Óraðað — gögn vantar")).toBeVisible();
    await expect(panel.getByText("Ófullnægjandi gögn til að raða fyrir þetta tímabil")).toBeVisible();

    const panelScrollWidth = await panel.evaluate((el) => el.scrollWidth);
    expect(panelScrollWidth).toBeLessThanOrEqual(375 + 2);

    await page.screenshot({
      path: "outputs/ticket-518-warmestdriest-browser-evidence/mixed-ranked-unranked-is-phone375.png",
      fullPage: true,
    });
  });
});
