// #515 -- bounded real-browser visual check for the closed-by-default
// "temperature summary" disclosure (src/pages/FjallabakResearch.jsx).
// Reuses the #514 script pattern exactly (docs/ai/tasks/ticket-514/
// evidence/browser/browser-check.mjs, itself from #512): runs against
// `vite preview` (serves the already-built dist/, so import.meta.env.DEV
// compiles to false -- the real production /api/fjallabak-research code
// path), entirely synthetic stubbed data via context.route BEFORE
// page.goto, OSM tiles aborted, no real network call of any kind, no key,
// no real coordinates, no .env read. No new test framework -- same
// Playwright/chromium approach; this is a separate new script (ticket-515
// own evidence dir), the #514 script itself is left untouched.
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

// Entirely synthetic two-point catalog -- not the real approved catalog,
// never real coordinates.
const SYNTHETIC_CATALOG = [
  { id: "FB-07", lat: 10.0, lon: 20.0, areaUnverified: false },
  { id: "FB-08", lat: 10.3, lon: 20.4, areaUnverified: true },
];

const ANCHOR_ISO = "2026-06-10T12:00:00.000Z";

function expectedHours(anchorIso) {
  const d = new Date(anchorIso);
  const todayUtcMidnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0);
  const start = todayUtcMidnight - 4 * 24 * 3600 * 1000;
  return Array.from({ length: 168 }, (_, i) => new Date(start + i * 3600 * 1000).toISOString());
}

// #515: FB-07 gets a varying sine-wave temperature so its four windows'
// min != max (ordinary-label check); FB-08 (`constantTemp: -0.04`) is
// held at a constant -0.04°C for every hour, so EVERY window's real
// min=max=-0.04 -- after 1-decimal rounding that is the exact "-0.0"
// negative-zero case N1/N2 requires normalizing to the honest "0.0°C",
// checked here against the real rendered browser DOM (not just the pure
// helper's own unit tests).
function syntheticOkResult(id, { constantTemp, fetchedAtIso } = {}) {
  const time = expectedHours(ANCHOR_ISO);
  const vars = [
    "temperature_2m", "cloud_cover", "cloud_cover_low", "visibility", "snowfall",
    "snow_depth", "rain", "precipitation", "wind_speed_10m", "wind_gusts_10m", "is_day",
  ];
  const hourly = { time };
  for (const v of vars) {
    hourly[v] = time.map((_, i) => {
      if (v === "is_day") return i % 2;
      if (v === "temperature_2m") return constantTemp != null ? constantTemp : -2 + Math.sin(i / 12) * 3;
      if (v === "visibility") return 8000;
      if (v === "cloud_cover" || v === "cloud_cover_low") return 40 + (i % 50);
      if (v === "snowfall") return i % 3;
      return 0.5;
    });
  }
  const hourlyUnits = {
    temperature_2m: "°C", cloud_cover: "%", cloud_cover_low: "%", visibility: "m", snowfall: "cm",
    snow_depth: "m", rain: "mm", precipitation: "mm", wind_speed_10m: "m/s", wind_gusts_10m: "m/s", is_day: "",
  };
  return { id, status: "ok", fetchedAt: fetchedAtIso ?? new Date().toISOString(), anchor: ANCHOR_ISO, hourly, hourlyUnits };
}

async function stubProductionEndpoint(context) {
  let requestCount = 0;
  await context.route("**/api/fjallabak-research**", (route) => {
    requestCount++;
    const url = new URL(route.request().url());
    const idsParam = url.searchParams.get("ids");
    const ids = idsParam ? idsParam.split(",") : ["FB-07", "FB-08"];
    route.fulfill({
      status: 200,
      json: {
        points: SYNTHETIC_CATALOG,
        anchor: ANCHOR_ISO,
        results: ids.map((id) => syntheticOkResult(id, { constantTemp: id === "FB-08" ? -0.04 : undefined })),
      },
    });
  });
  await context.route("**/tile.openstreetmap.org/**", (route) => route.abort());
  return () => requestCount;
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

async function run() {
  const browser = await chromium.launch();

  // (a) phone 360x800, IS, light -- open the disclosure, confirm
  // text/coverage/width/negative-zero normalization.
  current = "a-phone-is-light";
  {
    const { context, page } = await openPage(browser, { width: 360, height: 800, lang: "is", theme: "light" });
    const getRequestCount = await stubProductionEndpoint(context);
    await page.goto(`${BASE}/research/fjallabak`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector('[data-testid="fjallabak-comparison-table"]', { timeout: 10000 });
    check("production build serves the page (DEV=false)", await page.getByText("Fjallabak — veðursamanburður").isVisible());
    check("disclosure is closed by default", !(await page.getByTestId("fjallabak-temperature-disclosure").getAttribute("open")));

    await page.getByText("Skoða hitasamantekt").click();
    await page.waitForSelector('[data-testid="fjallabak-temperature-table"]', { timeout: 5000 });
    const tableText = await page.getByTestId("fjallabak-temperature-table").innerText();
    check("four window rows (24/48/72/96 klst.) visible", ["24 klst.", "48 klst.", "72 klst.", "96 klst."].every((s) => tableText.includes(s)), tableText.slice(0, 120));
    check("Min/Max labels with °C and coverage count visible", tableText.includes("Lægst:") && tableText.includes("Hæst:") && /°C/.test(tableText) && /\/96 klst\.\)/.test(tableText));
    check("N1/N2: a constant -0.04°C point normalizes to 0.0°C, never a misleading -0.0°C", tableText.includes("0.0°C") && !tableText.includes("-0.0°C"));
    check("the short limitation note is visible", tableText.includes("Lofthiti staðfestir ekki snjófæri eða harðfenni"));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    check("no horizontal page overflow on phone with the disclosure open", !overflow);
    check("opening the disclosure made exactly 0 extra requests", getRequestCount() === 1, `requests=${getRequestCount()}`);
    await page.screenshot({ path: path.join(OUT, "a-phone-is-light-temperature-open.png") });
    await context.close();
  }

  // (b) desktop 1280x800, EN, dark -- language copy + no overflow + dark
  // mode, plus a time-step while open stays request-free.
  current = "b-desktop-en-dark";
  {
    const { context, page } = await openPage(browser, { width: 1280, height: 800, lang: "en", theme: "dark" });
    const getRequestCount = await stubProductionEndpoint(context);
    await page.goto(`${BASE}/research/fjallabak`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector('[data-testid="fjallabak-comparison-table"]', { timeout: 10000 });
    check("English copy renders", await page.getByText("Fjallabak — weather comparison").isVisible());

    await page.getByText("View temperature summary").click();
    await page.waitForSelector('[data-testid="fjallabak-temperature-table"]', { timeout: 5000 });
    const tableText = await page.getByTestId("fjallabak-temperature-table").innerText();
    check("English four window rows (24h/48h/72h/96h) visible", ["24h", "48h", "72h", "96h"].every((s) => tableText.includes(s)), tableText.slice(0, 120));
    check("English Min/Max labels visible", tableText.includes("Min:") && tableText.includes("Max:"));
    check("N1/N2 English: constant -0.04°C normalizes to 0.0°C, never -0.0°C", tableText.includes("0.0°C") && !tableText.includes("-0.0°C"));
    check("English limitation note visible", tableText.includes("Air temperature does not confirm snow conditions or crust"));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    check("no horizontal page overflow on desktop with the disclosure open", !overflow);

    const requestsAfterOpen = getRequestCount();
    await page.getByRole("button", { name: "Next hour" }).click();
    await page.waitForTimeout(150);
    check("stepping the time slider while the disclosure is open sends 0 extra requests", getRequestCount() === requestsAfterOpen, `requests=${getRequestCount()}`);

    await page.screenshot({ path: path.join(OUT, "b-desktop-en-dark-temperature-open.png") });
    await context.close();
  }

  await browser.close();

  const allPass = results.every((r) => r.pass);
  console.log(`\n${results.filter((r) => r.pass).length}/${results.length} checks passed.`);
  if (!allPass) process.exitCode = 1;
}

run();
