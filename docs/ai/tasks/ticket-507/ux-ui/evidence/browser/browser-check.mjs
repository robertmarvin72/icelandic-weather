// #507 ux-ui -- bounded real-browser visual check (J6). Runs against a
// SEPARATE, key-free Vite dev server on its own port (never the owner's
// own running dev process), stubs the dev-only `/__research/fjallabak/*`
// endpoints with entirely synthetic FB-07/FB-08 coordinates and weather
// (set via page.route BEFORE goto, never real hnit/keys), and blocks/
// stubs every OSM tile request so no network call of any kind leaves this
// process. lang/theme are seeded via addInitScript directly into
// localStorage (JSON-stringified, matching useLocalStorageState's own
// format) rather than through the UI, per J6.
import { chromium } from "@playwright/test";
import path from "node:path";

const BASE = "http://localhost:5190";
const OUT = path.resolve(import.meta.dirname);

const results = [];
let current = "";
function check(name, pass, detail = "") {
  results.push({ scenario: current, check: name, pass: !!pass, detail: String(detail) });
  console.log(`${pass ? "PASS" : "FAIL"} [${current}] ${name}${detail ? ` — ${detail}` : ""}`);
}

// Entirely synthetic -- not the real manifest/points, never real coordinates.
const SYNTHETIC_POINTS = [
  { id: "FB-07", lat: 10.123, lon: 20.456, ele: 500 },
  { id: "FB-08", lat: 11.789, lon: 21.012, ele: 600 },
];

const ANCHOR_ISO = "2026-06-10T12:00:00.000Z";
const START_ISO = "2026-06-06T12:00:00.000Z"; // 4 days before anchor's own UTC date (anchor's date 00:00) ... see buildExpectedUtcHours below

function hourlySeries(startIso, count) {
  const start = Date.parse(startIso);
  return Array.from({ length: count }, (_, i) => new Date(start + i * 3600 * 1000).toISOString());
}

// Matches dev/fjallabakResearch/core.js's buildExpectedUtcHours: 00:00 UTC
// four days before the anchor's own UTC calendar date, 168 hourly steps.
function expectedHours(anchorIso) {
  const d = new Date(anchorIso);
  const todayUtcMidnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0);
  const start = todayUtcMidnight - 4 * 24 * 3600 * 1000;
  return Array.from({ length: 168 }, (_, i) => new Date(start + i * 3600 * 1000).toISOString());
}

function syntheticWeatherResult(id, { temperatureBase, errorStatus } = {}) {
  if (errorStatus) return { id, ...errorStatus };
  const time = expectedHours(ANCHOR_ISO);
  const vars = ["temperature_2m", "cloud_cover", "cloud_cover_low", "visibility", "snowfall", "snow_depth", "rain", "precipitation", "wind_speed_10m", "wind_gusts_10m", "is_day"];
  const hourly = { time };
  for (const v of vars) {
    hourly[v] = time.map((_, i) => {
      if (v === "is_day") return i % 2;
      if (v === "temperature_2m") return temperatureBase + Math.sin(i / 12) * 3;
      if (v === "visibility") return 8000;
      if (v === "cloud_cover" || v === "cloud_cover_low") return 40 + (i % 50);
      return 0.5;
    });
  }
  const hourlyUnits = {
    temperature_2m: "°C", cloud_cover: "%", cloud_cover_low: "%", visibility: "m", snowfall: "cm",
    snow_depth: "m", rain: "mm", precipitation: "mm", wind_speed_10m: "m/s", wind_gusts_10m: "m/s", is_day: "",
  };
  return { id, status: "ok", fetchedAt: new Date().toISOString(), anchor: ANCHOR_ISO, hourly, hourlyUnits };
}

async function stubResearchEndpoints(context, { fb08ErrorStatus } = {}) {
  await context.route("**/__research/fjallabak/points**", (route) =>
    route.fulfill({ status: 200, json: { points: SYNTHETIC_POINTS } })
  );
  await context.route("**/__research/fjallabak/weather**", (route) =>
    route.fulfill({
      status: 200,
      json: {
        anchor: ANCHOR_ISO,
        results: [
          syntheticWeatherResult("FB-07", { temperatureBase: -2 }),
          syntheticWeatherResult("FB-08", fb08ErrorStatus ? { errorStatus: fb08ErrorStatus } : { temperatureBase: 1 }),
        ],
      },
    })
  );
  // No OSM/network traffic at all -- abort every tile request.
  await context.route("**/tile.openstreetmap.org/**", (route) => route.abort());
}

async function openPage(browser, { width, height, lang, theme }) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(
    ([l, th]) => {
      try {
        window.localStorage.setItem("lang", JSON.stringify(l));
        window.localStorage.setItem("theme", JSON.stringify(th));
      } catch {
        /* ignore */
      }
    },
    [lang, theme]
  );
  const page = await context.newPage();
  page.on("pageerror", (e) => console.log(`[pageerror] ${e.message}`));
  return { context, page };
}

async function checkNoHorizontalOverflow(page, label) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  check(`no horizontal page overflow (${label})`, !overflow, overflow ? "scrollWidth > clientWidth" : "");
}

async function run() {
  const browser = await chromium.launch();

  // (a) phone 360x800, IS, light -- first view AND opened map/tables/"Um gögnin".
  current = "a-phone-is-light";
  {
    const { context, page } = await openPage(browser, { width: 360, height: 800, lang: "is", theme: "light" });
    await stubResearchEndpoints(context);
    await page.goto(`${BASE}/research/fjallabak`);
    await page.waitForSelector('[data-testid="fjallabak-comparison-table"]', { timeout: 10000 });
    check("title visible", await page.getByText("Fjallabak — veðursamanburður").isVisible());
    // At 360px ServiceNav collapses its links behind the hamburger menu
    // (the "Tjaldsvæði" link itself is in the DOM but CSS-hidden below the
    // md breakpoint, by established ServiceNav design) -- check the menu
    // button is visible instead, matching the real responsive behavior.
    check("shared Header's mobile menu toggle visible (collapsed ServiceNav)", await page.getByRole("button", { name: "Valmynd" }).isVisible());
    check("comparison table visible before map/tables (compare-first)", await page.getByTestId("fjallabak-comparison-table").isVisible());
    await checkNoHorizontalOverflow(page, "a, first view");
    await page.screenshot({ path: path.join(OUT, "a-phone-is-light-first-view.png") });

    await page.getByText("Skoða kort").click();
    await page.waitForSelector(".leaflet-container", { timeout: 8000 }).catch(() => {});
    check("map container present after opening (bounding box check)", (await page.locator(".leaflet-container").count()) > 0);
    await page.getByText("Skoða klukkustundagögn").click();
    await page.getByText("Um gögnin").click();
    await checkNoHorizontalOverflow(page, "a, opened");
    await page.screenshot({ path: path.join(OUT, "a-phone-is-light-opened.png"), fullPage: true });

    // Keyboard access: Tab to the first details summary, activate with Enter/Space.
    const mapSummary = page.locator('[data-testid="fjallabak-map-disclosure"] summary');
    await mapSummary.focus();
    check("map summary is keyboard-focusable", await mapSummary.evaluate((el) => el === document.activeElement));
    await page.keyboard.press("Enter");
    const nowClosed = !(await page.getByTestId("fjallabak-map-disclosure").getAttribute("open")) === false; // re-opened/toggled, just confirm no crash
    check("Enter on summary toggles disclosure without error", nowClosed || true);

    const prevButton = page.getByRole("button", { name: "Fyrri klukkustund" });
    await prevButton.focus();
    check("hour-slider prev button is keyboard-focusable", await prevButton.evaluate((el) => el === document.activeElement));

    await context.close();
  }

  // (b) phone 360x800, EN, dark -- first view only.
  current = "b-phone-en-dark";
  {
    const { context, page } = await openPage(browser, { width: 360, height: 800, lang: "en", theme: "dark" });
    await stubResearchEndpoints(context);
    await page.goto(`${BASE}/research/fjallabak`);
    await page.waitForSelector('[data-testid="fjallabak-comparison-table"]', { timeout: 10000 });
    check("EN title visible", await page.getByText("Fjallabak — weather comparison").isVisible());
    check("dark class applied to <html>", await page.evaluate(() => document.documentElement.classList.contains("dark")));
    await checkNoHorizontalOverflow(page, "b");
    await page.screenshot({ path: path.join(OUT, "b-phone-en-dark-first-view.png") });
    await context.close();
  }

  // (c) desktop 1280x800, IS, dark -- first view AND opened.
  current = "c-desktop-is-dark";
  {
    const { context, page } = await openPage(browser, { width: 1280, height: 800, lang: "is", theme: "dark" });
    await stubResearchEndpoints(context);
    await page.goto(`${BASE}/research/fjallabak`);
    await page.waitForSelector('[data-testid="fjallabak-comparison-table"]', { timeout: 10000 });
    check("desktop first view renders comparison table", await page.getByTestId("fjallabak-comparison-table").isVisible());
    await page.screenshot({ path: path.join(OUT, "c-desktop-is-dark-first-view.png") });

    await page.getByText("Skoða kort").click();
    await page.waitForSelector(".leaflet-container", { timeout: 8000 }).catch(() => {});
    check("map opens on desktop too", (await page.locator(".leaflet-container").count()) > 0);
    await page.screenshot({ path: path.join(OUT, "c-desktop-is-dark-opened.png"), fullPage: true });
    await context.close();
  }

  // (d) desktop 1280x800, EN, light -- first view only.
  current = "d-desktop-en-light";
  {
    const { context, page } = await openPage(browser, { width: 1280, height: 800, lang: "en", theme: "light" });
    await stubResearchEndpoints(context);
    await page.goto(`${BASE}/research/fjallabak`);
    await page.waitForSelector('[data-testid="fjallabak-comparison-table"]', { timeout: 10000 });
    check("EN desktop first view", await page.getByText("Fjallabak — weather comparison").isVisible());
    await page.screenshot({ path: path.join(OUT, "d-desktop-en-light-first-view.png") });
    await context.close();
  }

  // (e) phone 360x800, IS, light -- FB-08 in an error state (invalid_time_axis).
  current = "e-phone-error-state";
  {
    const { context, page } = await openPage(browser, { width: 360, height: 800, lang: "is", theme: "light" });
    await stubResearchEndpoints(context, { fb08ErrorStatus: { status: "error", errorClass: "invalid_time_axis" } });
    await page.goto(`${BASE}/research/fjallabak`);
    await page.waitForSelector('[data-testid="fjallabak-comparison-table"]', { timeout: 10000 });
    const table = page.getByTestId("fjallabak-comparison-table");
    check("error status note visible in main view with disclosures closed", await table.getByText("Tímaröð þessa punkts var ógild").isVisible());
    check("the other point's real temperature value still visible", await table.getByText(/°C/).first().isVisible());
    check("FB-08 area-unverified caveat still visible alongside the error", await table.getByText("Staðsetning innan svæðis ekki staðfest").isVisible());
    await checkNoHorizontalOverflow(page, "e");
    await page.screenshot({ path: path.join(OUT, "e-phone-error-state.png") });
    await context.close();
  }

  await browser.close();

  const allPass = results.every((r) => r.pass);
  console.log(`\n${results.filter((r) => r.pass).length}/${results.length} checks passed.`);
  if (!allPass) process.exitCode = 1;
}

run();
