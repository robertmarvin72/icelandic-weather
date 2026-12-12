// #510 -- bounded real-browser check for the Ferðaveður/Route Weather
// rename and the /winter-route -> /route-weather move. Written fresh
// rather than reusing tests/e2e/winter-route-ticket-{486,491,502,503}.spec.js
// because those pre-date this round's app and fail for reasons that
// predate and are unrelated to #510 (confirmed via `git stash` against
// the unmodified HEAD file): 486/491 wait on a "Fastar veðurleiðir"
// button removed by ticket #492's own direct-flow round, and 502/503's
// own `selectPlace` helper calls `.selectOption()` on what is now a
// text/combobox input (ticket #502's own later rework) -- both pre-
// existing incompatibilities, not something this rename caused. Logged
// honestly rather than claiming those specs pass; see cc-report.md.
//
// This script drives the REAL CURRENT "Velja staði" combobox UI instead,
// using the same Búðardalur<->Hólmavík data-connected fixture shape as
// src/pages/WinterRoute.test.jsx's own Ticket #503 describe block (a
// REAL data-eligible pair, unlike a bare ring south/north pair, which
// this script's own first draft discovered renders "not yet connected"
// instead of weather/road data -- confirmed via debug-flow.mjs before
// writing this fixture), stubbing /api/winter-route-geometry and
// /api/winter-route-data the same way ticket-493/ticket-509's own ad-hoc
// evidence scripts stub /api/winter-route-geometry.
import { chromium } from "@playwright/test";
import path from "node:path";

const BASE = "http://localhost:5185";
const OUT = path.resolve(import.meta.dirname);

const results = [];
let current = "";
function check(name, pass, detail = "") {
  results.push({ scenario: current, check: name, pass: !!pass, detail: String(detail) });
  console.log(`${pass ? "PASS" : "FAIL"} [${current}] ${name}${detail ? ` — ${detail}` : ""}`);
}

function futureHourString(offsetHours) {
  const d = new Date(Date.now() + offsetHours * 3600000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:00`;
}
const DATA_HOURS = [futureHourString(2), futureHourString(3)];

const GEOMETRY_FIXTURE = {
  schemaVersion: 1, compositionVersion: 1, regionVersion: "x", from: "budardalur", to: "holmavik",
  crs: "EPSG:3057", tier: 0, drivingAccess: "UNVERIFIED", status: "geometry_only", geometryId: "g1",
  lengthM: 78697.77, lengthNote: "Tier-0 planar geometry length (EPSG:3057)", estimatedConnectorLengthM: 0,
  via: ["Gilsfjörður", "Þröskuldar"], idButurIds: [1, 2, 3],
  accessApproach: { budardalur: { ownerCoordinateOffsetM: 160.1 }, holmavik: { ownerCoordinateOffsetM: 437.3 } },
  // Real (not dummy single-point) EPSG:3057-range coordinates -- unlike
  // the jsdom unit fixture (where Leaflet is mocked so point realism
  // doesn't matter), this is a REAL browser check with the real Leaflet
  // library, which needs >=2 distinct points to compute real bounds and
  // draw a route; a single dummy point produced an honest-but-unhelpful
  // "Kort ekki tiltækt fyrir þessa leið" state (confirmed via
  // debug-flow2.mjs), not a map bug.
  coordinates: [{ x: 305000, y: 430000, z: 10 }, { x: 318000, y: 445000, z: 20 }, { x: 330000, y: 460000, z: 15 }],
  slices: [{ sourceId: 1, idbutur: 1 }],
};

const DATA_FIXTURE = {
  from: "budardalur", to: "holmavik", geometryId: "g1", regionVersion: "r1", routeLengthM: 78697.77,
  generatedAt: new Date().toISOString(),
  // Ticket #508 -- two adjacent "passable" sections (deliberately given
  // the same astandYfirbord/category) so the compact grouping this check
  // is meant to preserve has something real to group; not re-testing
  // #508 itself (unit-tested and untouched), just confirming it still
  // renders in a real browser after the rename.
  roadSections: [
    { idButur: 805030037, nameIs: "Skógstagl-Búðardalur", nameEn: "Skógstagl–Búðardalur", routeLengthM: 205, routeLengthFraction: 0.0026, isEdgeSegment: true, segmentDataAvailable: true, category: "passable", positiveStyleEligible: true, astandYfirbord: "GREIDFAERT", astandLysing: "Greiðfært", astandLysingEn: "Easily passable", export: { isStale: false }, registration: { isOld: false }, notices: [] },
    { idButur: 805040037, nameIs: "Búðardalur-Hólmavík", nameEn: "Búðardalur–Hólmavík", routeLengthM: 300, routeLengthFraction: 0.0038, isEdgeSegment: false, segmentDataAvailable: true, category: "passable", positiveStyleEligible: true, astandYfirbord: "GREIDFAERT", astandLysing: "Greiðfært", astandLysingEn: "Easily passable", export: { isStale: false }, registration: { isOld: false }, notices: [] },
    { idButur: 907040037, nameIs: "Hólmavík-Drangsnesvegur", nameEn: "Hólmavík–Drangsnesvegur", routeLengthM: 517, routeLengthFraction: 0.0066, isEdgeSegment: true, segmentDataAvailable: true, category: "closed", positiveStyleEligible: false, astandYfirbord: "LOKAD", astandLysing: "Lokað", astandLysingEn: "Closed", export: { isStale: false }, registration: { isOld: false }, notices: [] },
  ],
  roadMeta: { available: true, stale: false, cacheAgeMs: 0, segmentsAvailable: true, pointsAvailable: true, pointsFeedUnavailableOrStale: false },
  forecast: {
    available: true,
    window: { startHour: DATA_HOURS[0], endHour: DATA_HOURS[1], expectedHours: DATA_HOURS },
    points: [
      { id: "budardalur-route", labelIs: "Búðardalur", labelEn: "Búðardalur", available: true, returnedLatitude: 65.1, returnedLongitude: -21.7, elevation: 22, hours: DATA_HOURS, series: { temperature_2m: [-1, -2], wind_speed_10m: [1, 1], wind_gusts_10m: [1, 1], precipitation: [0, 0], weather_code: [3, 3] } },
      { id: "holmavik-route", labelIs: "Hólmavík", labelEn: "Hólmavík", available: true, returnedLatitude: 65.7, returnedLongitude: -21.68, elevation: 20, hours: DATA_HOURS, series: { temperature_2m: [0, -1], wind_speed_10m: [3, 3], wind_gusts_10m: [4, 4], precipitation: [0, 0], weather_code: [3, 3] } },
    ],
    stale: false, cacheAgeMs: 0,
  },
};

async function openPage(browser, { width, height, lang }) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript((l) => {
    try { window.localStorage.setItem("lang", JSON.stringify(l)); } catch {}
  }, lang);
  await context.route("**/api/winter-route-geometry**", (route) => route.fulfill({ status: 200, json: GEOMETRY_FIXTURE }));
  await context.route("**/api/winter-route-data**", (route) => route.fulfill({ status: 200, json: DATA_FIXTURE }));
  const page = await context.newPage();
  page.on("pageerror", (e) => console.log(`[pageerror] ${e.message}`));
  return { context, page };
}

async function selectPlace(page, idPrefix, placeId) {
  const input = page.locator(`#${idPrefix}-input`);
  await input.click();
  const option = page.locator(`#${idPrefix}-listbox [data-place-id="${placeId}"]`);
  await option.waitFor({ state: "visible", timeout: 5000 });
  await option.click();
}

async function run() {
  const browser = await chromium.launch();

  // Scenario 1: desktop, Icelandic -- footer navigation + direct URL +
  // title + Frá/Til/Sýna leið/time picker/map/#508 road-condition list.
  current = "1280-is-footer-nav-and-flow";
  {
    const { context, page } = await openPage(browser, { width: 1280, height: 900, lang: "is" });
    await page.goto(`${BASE}/`);
    const footerLink = page.getByRole("link", { name: "Ferðaveður" });
    check("footer link text is the renamed service name", await footerLink.isVisible().catch(() => false));
    check("footer link href is /route-weather", (await footerLink.getAttribute("href")) === "/route-weather", await footerLink.getAttribute("href"));
    await footerLink.click();
    await page.waitForURL(`${BASE}/route-weather`);
    await page.waitForSelector("#winter-route-from-input");

    check("default <title> is 'Ferðaveður · Eltum Veðrið'", (await page.title()) === "Ferðaveður · Eltum Veðrið", await page.title());
    check("default h1 is 'Ferðaveður'", (await page.locator("h1").textContent()) === "Ferðaveður");

    await selectPlace(page, "winter-route-from", "budardalur");
    await selectPlace(page, "winter-route-to", "holmavik");
    await page.getByRole("button", { name: "Sýna leið" }).click();

    await page.waitForFunction(() => document.title.includes("→"));
    check("<title> after a route is applied reads '{route} · Ferðaveður · Eltum Veðrið'", (await page.title()) === "Búðardalur → Hólmavík · Ferðaveður · Eltum Veðrið", await page.title());
    check("h1 after a route is applied is the route itself", (await page.locator("h1").textContent()) === "Búðardalur → Hólmavík");

    const timeLabel = page.getByLabel("Tími veðurspár");
    check("the forecast-time picker is present (data-connected pair)", await timeLabel.isVisible({ timeout: 5000 }).catch(() => false));

    // Desktop (>=768px, WinterRouteMap.jsx's own DESKTOP_MIN_WIDTH):
    // the map panel is visible by default (the "Sjá leið á korti" toggle
    // button is itself CSS-hidden via `md:hidden`, confirmed via
    // debug-flow2.mjs -- no click needed or possible here).
    const mapContainer = page.locator(".leaflet-container");
    const mapVisible1 = await mapContainer.first().waitFor({ state: "visible", timeout: 8000 }).then(() => true).catch(() => false);
    check("the map renders automatically (desktop)", mapVisible1);

    // Ticket #508 -- compact road-condition grouping: the two adjacent
    // "passable" sections in the fixture are summarized away by design
    // (only the notable "closed" section shows by default, behind a "Sjá
    // alla vegkafla" disclosure for the rest) -- confirmed via
    // debug-flow2.mjs's own full-text dump; preserved, not re-tested here.
    check("the closed road section shows by default (#508 compact grouping)", await page.getByText("Lokað", { exact: true }).first().isVisible({ timeout: 5000 }).catch(() => false));
    check("the 'show all sections' disclosure is present (#508 compact grouping)", await page.getByText("Sjá alla vegkafla").isVisible({ timeout: 5000 }).catch(() => false));

    await context.close();
  }

  // Scenario 2: mobile, English -- same core flow, different language/viewport.
  current = "375-en-mobile-flow";
  {
    const { context, page } = await openPage(browser, { width: 375, height: 800, lang: "en" });
    await page.goto(`${BASE}/`);
    const footerLink = page.getByRole("link", { name: "Route Weather" });
    check("footer link text is the renamed service name (EN)", await footerLink.isVisible().catch(() => false));
    check("footer link href is /route-weather (EN)", (await footerLink.getAttribute("href")) === "/route-weather");
    await footerLink.click();
    await page.waitForURL(`${BASE}/route-weather`);
    await page.waitForSelector("#winter-route-from-input");

    check("default <title> is 'Route Weather · Chase the Weather'", (await page.title()) === "Route Weather · Chase the Weather", await page.title());

    await selectPlace(page, "winter-route-from", "budardalur");
    await selectPlace(page, "winter-route-to", "holmavik");
    await page.getByRole("button", { name: "Show route" }).click();
    await page.waitForFunction(() => document.title.includes("→"));
    check("<title> after a route is applied (EN)", (await page.title()) === "Búðardalur → Hólmavík · Route Weather · Chase the Weather", await page.title());

    const timeLabel = page.getByLabel("Forecast time");
    check("the forecast-time picker is present (mobile, EN)", await timeLabel.isVisible({ timeout: 5000 }).catch(() => false));
    await page.getByRole("button", { name: "See route on map" }).click();
    const mapContainer = page.locator(".leaflet-container");
    const mapVisible2 = await mapContainer.first().waitFor({ state: "visible", timeout: 8000 }).then(() => true).catch(() => false);
    check("the map renders after opening it (mobile, EN)", mapVisible2);
    check("the closed road section shows by default (EN, #508 compact grouping)", await page.getByText("Closed", { exact: true }).first().isVisible({ timeout: 5000 }).catch(() => false));

    const hasHorizontalScroll = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    check("no horizontal scroll at 375px", !hasHorizontalScroll);

    await context.close();
  }

  // Scenario 3: the OLD path falls through to NotFound -- accepted,
  // owner-approved consequence (prompt note #6), checked honestly
  // rather than assumed.
  current = "old-path-notfound";
  {
    const { context, page } = await openPage(browser, { width: 1280, height: 900, lang: "is" });
    await page.goto(`${BASE}/winter-route`);
    const h1 = await page.locator("h1").textContent().catch(() => null);
    check("the old /winter-route path no longer renders the WinterRoute page (NotFound, accepted consequence)", h1 !== "Ferðaveður", h1);
    await context.close();
  }

  await browser.close();

  const allPass = results.every((r) => r.pass);
  console.log(`\n${results.filter((r) => r.pass).length}/${results.length} checks passed.`);
  if (!allPass) process.exitCode = 1;
}

run();
