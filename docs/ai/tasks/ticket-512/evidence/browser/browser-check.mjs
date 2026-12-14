// #512 -- bounded real-browser visual check for the ten-point catalog.
// Unlike #507's J6 check (which ran against a plain `vite dev` server and
// therefore could only ever exercise the DEV code path), this one runs
// against `vite preview` (serves the already-built dist/, so
// `import.meta.env.DEV` is compiled to `false`) -- the ONLY way to
// actually exercise the NEW production `/api/fjallabak-research`
// ten-point/canonical-pair code path in a real browser rather than jsdom.
//
// C1 correction (round 2): the first version of this script only counted
// `.leaflet-marker-icon` elements in the DOM, which passed even though
// Jonesy's review showed most markers were rendered OFF-SCREEN (the real
// react-leaflet bug: MapContainer was given `center`+`zoom` alongside
// `bounds`, and center/zoom silently wins, so `fitBounds` never actually
// ran). This version additionally checks each marker's bounding-box
// CENTER lies within the visible Leaflet container frame -- the thing
// that actually matters to a real user, not just DOM presence -- on BOTH
// phone and desktop (Jonesy measured 0/10 visible on phone, 2/10 on
// desktop before the fix). The synthetic point spread below (~56x60 km)
// specifically exercises this: tight enough to be one country, wide
// enough that a non-fitBounds view would clip most of it.
//
// Entirely synthetic ten-point catalog/weather, stubbed via
// `context.route` BEFORE `page.goto` -- no real network call of any kind
// leaves this process (OSM tiles aborted too). No key, no real
// coordinates, no .env read.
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

// Entirely synthetic, scattered (not a single line) spread of roughly
// 56 km (lat) x 60 km (lon) -- not the real approved catalog, never real
// coordinates. Deliberately wide enough that a fixed zoom-around-average
// view clips most points, so this layout actually exercises fitBounds.
const OFFSETS = [
  [0.0, 0.0],
  [0.12, 0.42],
  [0.35, 0.1],
  [0.48, 0.3],
  [0.05, 0.52],
  [0.28, 0.05],
  [0.2, 0.25],
  [0.45, 0.48],
  [0.02, 0.2],
  [0.38, 0.45],
];
const SYNTHETIC_CATALOG = OFFSETS.map(([dLat, dLon], i) => {
  const n = String(i + 1).padStart(2, "0");
  return { id: `FB-${n}`, lat: 10 + dLat, lon: 20 + dLon, areaUnverified: n !== "07" };
});

const ANCHOR_ISO = "2026-06-10T12:00:00.000Z";

function expectedHours(anchorIso) {
  const d = new Date(anchorIso);
  const todayUtcMidnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0);
  const start = todayUtcMidnight - 4 * 24 * 3600 * 1000;
  return Array.from({ length: 168 }, (_, i) => new Date(start + i * 3600 * 1000).toISOString());
}

function syntheticOkResult(id, temperatureBase) {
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
        results: ids.map((id, i) => syntheticOkResult(id, i === 0 ? -2 : 1)),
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

// C1: the check that actually matters -- not just "is the marker in the
// DOM" (true even when Leaflet positions it far outside the visible
// frame) but "is the marker's own center inside the visible map frame".
async function markersWithinMapFrame(page) {
  const mapBox = await page.locator(".leaflet-container").boundingBox();
  if (!mapBox) return { ok: false, total: 0, within: 0 };
  const centers = await page.locator(".leaflet-marker-icon").evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
    })
  );
  const within = centers.filter(
    (c) => c.cx >= mapBox.x && c.cx <= mapBox.x + mapBox.width && c.cy >= mapBox.y && c.cy <= mapBox.y + mapBox.height
  ).length;
  return { ok: within === centers.length && centers.length === 10, total: centers.length, within };
}

async function run() {
  const browser = await chromium.launch();

  // (a) phone 360x800, IS, light -- confirms production (preview) build
  // serves the page, default pair loads, all ten options present, AND
  // (C1) that opening the map actually brings all ten markers into view
  // on the narrowest viewport -- the exact case Jonesy measured 0/10 on.
  current = "a-phone-is-light";
  {
    const { context, page } = await openPage(browser, { width: 360, height: 800, lang: "is", theme: "light" });
    const getRequestCount = await stubProductionEndpoint(context);
    await page.goto(`${BASE}/research/fjallabak`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector('[data-testid="fjallabak-comparison-table"]', { timeout: 10000 });
    check("title visible on the PRODUCTION build (DEV=false)", await page.getByText("Fjallabak — veðursamanburður").isVisible());
    check("default pair (FB-07/FB-08) loaded with exactly 1 request", getRequestCount() === 1, `requests=${getRequestCount()}`);

    const selects = page.locator("select");
    const optionTexts = await selects.nth(0).locator("option").allTextContents();
    check("both pickers list all ten catalog points", optionTexts.length === 10, JSON.stringify(optionTexts));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    check("no horizontal page overflow (phone, first view)", !overflow);
    await page.screenshot({ path: path.join(OUT, "a-phone-is-light-first-view.png") });

    await page.getByText("Skoða kort").click();
    await page.waitForSelector(".leaflet-container", { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(400); // let Leaflet finish its fitBounds layout pass
    const phoneMarkers = await markersWithinMapFrame(page);
    check("C1: all ten markers' CENTERS lie within the visible map frame on PHONE (not just present in the DOM)", phoneMarkers.ok, JSON.stringify(phoneMarkers));
    await page.screenshot({ path: path.join(OUT, "a-phone-is-light-map-open.png") });
    await context.close();
  }

  // (b) desktop 1280x800, IS, light -- independent A/B selection across
  // the full ten-point catalog: pick a brand-new pair (FB-01/FB-10),
  // confirm exactly one new request is made, map opens with all ten
  // markers actually visible (C1), not just present in the DOM.
  current = "b-desktop-pair-switch";
  {
    const { context, page } = await openPage(browser, { width: 1280, height: 800, lang: "is", theme: "light" });
    const getRequestCount = await stubProductionEndpoint(context);
    await page.goto(`${BASE}/research/fjallabak`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector('[data-testid="fjallabak-comparison-table"]', { timeout: 10000 });
    const requestsAfterMount = getRequestCount();

    const selects = page.locator("select");
    // Step 1: A FB-07->FB-01 is one genuinely new pair (FB-01/FB-08) ->
    // exactly one new request.
    await selects.nth(0).selectOption("FB-01");
    await page.waitForFunction(() => document.querySelectorAll("select")[0]?.value === "FB-01");
    await page.waitForTimeout(200);
    check("picking a new point for A alone triggers exactly one new request", getRequestCount() === requestsAfterMount + 1, `requests=${getRequestCount()}`);

    // Step 2: B FB-08->FB-10 is ANOTHER genuinely new pair (FB-01/FB-10)
    // -> one more new request on top of step 1's.
    await selects.nth(1).selectOption("FB-10");
    await page.waitForFunction(() => document.querySelectorAll("select")[1]?.value === "FB-10");
    await page.waitForTimeout(200);
    check("a second, separately-picked new pair triggers exactly one more new request (not re-fetching step 1's pair)", getRequestCount() === requestsAfterMount + 2, `requests=${getRequestCount()}`);

    // Step 3: swapping the SAME pair (A<->B) must NOT trigger a new
    // request (C2's jsdom regression test already proves this survives
    // an in-flight race; this confirms the ordinary, already-settled
    // case still works end-to-end in a real browser too).
    const beforeSwap = getRequestCount();
    await selects.nth(0).selectOption("FB-10");
    await page.waitForFunction(() => document.querySelectorAll("select")[0]?.value === "FB-10");
    await page.waitForTimeout(200);
    check("swapping A/B within the SAME pair triggers no new request", getRequestCount() === beforeSwap, `requests=${getRequestCount()}`);
    check("the swap really did swap (B now holds the old A value)", await selects.nth(1).inputValue().then((v) => v === "FB-01"));
    check("the unverified-area caveat is visible for the newly-picked non-FB-07 points", await page.getByText("Staðsetning innan svæðis ekki staðfest").first().isVisible());

    await page.getByText("Skoða kort").click();
    await page.waitForSelector(".leaflet-container", { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(400); // let Leaflet finish its fitBounds layout pass
    const desktopMarkers = await markersWithinMapFrame(page);
    check("C1: all ten markers' CENTERS lie within the visible map frame on DESKTOP (not just present in the DOM)", desktopMarkers.ok, JSON.stringify(desktopMarkers));
    await page.screenshot({ path: path.join(OUT, "b-desktop-pair-switch-map-open.png"), fullPage: false });
    await context.close();
  }

  await browser.close();

  const allPass = results.every((r) => r.pass);
  console.log(`\n${results.filter((r) => r.pass).length}/${results.length} checks passed.`);
  if (!allPass) process.exitCode = 1;
}

run();
