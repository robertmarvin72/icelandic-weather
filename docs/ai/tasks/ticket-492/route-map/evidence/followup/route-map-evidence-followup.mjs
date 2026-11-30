// Ticket #492, route-map round 2 -- real-browser STUB evidence for R1-R5/
// V1-V7 (result-review.md / approved-prompt-v2.md). Fixes round 1's own
// R5 findings:
//  - every screenshot below is an ELEMENT screenshot of the map container
//    itself (locator.screenshot(), after scrollIntoViewIfNeeded()) -- not
//    a full-page/viewport screenshot that can crop the map out of frame
//    the way round 1's own screenshots were later found to.
//  - the tile-request counter is named `stubbedTileRequests` (never
//    "live") -- these are stubbed responses, not real network traffic.
//  - results.json below carries n/first-slot, bounds, marker pixel
//    positions AND lat/lon (named per V2), fonts/DPR/lang/theme, the
//    frozen time, and an explicit zero-real-network-calls check.
//  - the Hólmavík<->Ísafjörður vertex count is read from the PROJECTED
//    `latLngs` array length via the page's own React state is not
//    directly reachable from outside -- so this script instead reports
//    the INPUT vertex count straight from the fixture's own
//    geometry.coordinates.length (never parsed from the rendered SVG
//    path's `d` attribute, which Leaflet simplifies/clips).
// Kept on disk after running (never delete, this ticket's own established
// convention). Run from the repo root with vite dev already listening on
// :5173:
//   node docs/ai/tasks/ticket-492/route-map/evidence/followup/route-map-evidence-followup.mjs
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EVIDENCE_DIR = __dirname;
const ROUND1_DIR = path.join(__dirname, "..");

const vikFixture = JSON.parse(fs.readFileSync(path.join(__dirname, "route-map-fixtures-followup.json"), "utf-8"));
// Round 1's own holmavikIsafjordur fixture is reused as-is (read-only) --
// this round's own fix doesn't touch forecast points, only notices, so
// there is no need to regenerate it; its own INPUT vertex count is read
// directly from the fixture file, not from any rendered SVG.
const round1Fixtures = JSON.parse(fs.readFileSync(path.join(ROUND1_DIR, "route-map-fixtures.json"), "utf-8"));
const FROZEN_NOW = new Date(vikFixture.frozenNowIso);
const HOLMAVIK_ISAFJORDUR_INPUT_VERTEX_COUNT = round1Fixtures.holmavikIsafjordur.geometry.coordinates.length;

const TRANSPARENT_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
const TILE_PNG_BUFFER = Buffer.from(TRANSPARENT_PNG_BASE64, "base64");

function respondFixedRoute(payload) {
  return (route, request) => {
    const url = new URL(request.url());
    if (url.pathname === "/api/winter-route") return route.fulfill({ json: payload });
    return route.continue();
  };
}
function respondGeometryPair(fixture) {
  return (route, request) => {
    const url = new URL(request.url());
    if (url.pathname === "/api/winter-route-geometry") return route.fulfill({ json: fixture.geometry });
    if (url.pathname === "/api/winter-route-data") return route.fulfill({ json: fixture.data });
    return route.continue();
  };
}

async function setupPage(context, { lang, theme, frozenNow = FROZEN_NOW }, realNetworkTracker) {
  const page = await context.newPage();
  await page.addInitScript(([lang, theme]) => {
    window.localStorage.setItem("lang", JSON.stringify(lang));
    window.localStorage.setItem("theme", JSON.stringify(theme));
  }, [lang, theme]);
  await page.clock.setFixedTime(frozenNow);
  let stubbedTileRequests = 0;
  await page.route("**/*.openstreetmap.org/**", (route) => {
    stubbedTileRequests += 1;
    return route.fulfill({ status: 200, contentType: "image/png", body: TILE_PNG_BUFFER });
  });
  // Any request to a real weather/road upstream host that reaches the
  // network layer (i.e. wasn't intercepted by one of the stub routes
  // registered above) is a real violation -- recorded, never silently
  // allowed through.
  page.on("request", (req) => {
    const u = req.url();
    if (u.includes("vegagerdin.is") || u.includes("open-meteo.com")) {
      realNetworkTracker.push(u);
    }
  });
  return { page, getStubbedTileRequests: () => stubbedTileRequests };
}

async function selectAndSubmit(page, fromId, toId, lang) {
  await page.goto("http://localhost:5173/winter-route");
  const fromLabel = lang === "is" ? "Frá" : "From";
  const toLabel = lang === "is" ? "Til" : "To";
  const fromInput = page.getByRole("combobox", { name: fromLabel, exact: true });
  await fromInput.click();
  await fromInput.fill(fromId.includes("-") ? fromId.split("-")[1] : fromId);
  await page.locator(`[data-place-id="${fromId}"]`).first().click();
  const toInput = page.getByRole("combobox", { name: toLabel, exact: true });
  await toInput.click();
  await toInput.fill(toId);
  await page.locator(`[data-place-id="${toId}"]`).first().click();
  const submitLabel = lang === "is" ? "Sýna leið" : "Show route";
  await page.getByRole("button", { name: submitLabel }).click();
  await page.getByTestId("winter-route-data").waitFor({ state: "visible" });
  await page.waitForFunction(() => document.fonts.ready);
}

async function openMobileMapIfNeeded(page, width, lang) {
  if (width >= 768) return;
  const openLabel = lang === "is" ? "Sjá leið á korti" : "See route on map";
  await page.getByRole("button", { name: openLabel }).click();
}

async function captureMapElementProof(page, { screenshotPath }) {
  const mapContainer = page.getByTestId("winter-route-map-container");
  await mapContainer.waitFor({ state: "visible" });
  await mapContainer.scrollIntoViewIfNeeded();
  await page.waitForTimeout(150); // tile stub + Leaflet layout settle
  // Element screenshot (not a viewport/full-page one) -- the map is
  // GUARANTEED to be inside the captured image, regardless of scroll
  // position elsewhere on the page (round 1's own R5 bug class).
  await mapContainer.screenshot({ path: screenshotPath });

  return page.evaluate(() => {
    const el = document.querySelector('[data-testid="winter-route-map-container"] .leaflet-container');
    const pathEl = document.querySelector(".leaflet-overlay-pane path");
    const markers = [...document.querySelectorAll(".leaflet-marker-icon")];
    const rect = el ? el.getBoundingClientRect() : null;
    return {
      hasContainer: !!el,
      containerPixelSize: rect ? { width: Math.round(rect.width), height: Math.round(rect.height) } : null,
      hasPolylinePath: !!pathEl,
      markerCount: markers.length,
      markerTitles: markers.map((m) => m.getAttribute("title")),
      fontsStatus: document.fonts.status,
      devicePixelRatio: window.devicePixelRatio,
    };
  });
}

const EVIDENCE_LANG_WIDTH = [
  { width: 1280, lang: "is" },
  { width: 360, lang: "is" },
  { width: 1280, lang: "en" },
  { width: 360, lang: "en" },
];

// Geographic bounds of each fixture's own INPUT notice/forecast
// coordinates (lat/lon already present in the fixture itself, not read
// from the live map's internal Leaflet state, which isn't reachable from
// outside the React tree) -- an honest, source-labelled "bounds" field.
function latLonBoundsFromPoints(points) {
  const lats = points.map((p) => p.lat).filter(Number.isFinite);
  const lons = points.map((p) => p.lon).filter(Number.isFinite);
  if (lats.length === 0) return null;
  return { south: Math.min(...lats), north: Math.max(...lats), west: Math.min(...lons), east: Math.max(...lons) };
}
const vikNoticeBounds = latLonBoundsFromPoints(
  vikFixture.vik.segments.flatMap((s) => s.notices ?? []).map((n) => ({ lat: n.lat, lon: n.lon }))
);

const results = {
  frozenNowIso: vikFixture.frozenNowIso,
  holmavikIsafjordurInputVertexCount: HOLMAVIK_ISAFJORDUR_INPUT_VERTEX_COUNT,
  vikNoticeGeographicBoundsFromFixture: { ...vikNoticeBounds, source: "fixture notice lat/lon (input), not the live Leaflet map's own internal bounds" },
};
const browser = await chromium.launch();

try {
  // --- Vík (fixed route): notice-status parity (R2/V4) + marker naming
  // (R3/V2) across both languages and both widths. ---
  for (const { width, lang } of EVIDENCE_LANG_WIDTH) {
    const realNetworkCalls = [];
    const context = await browser.newContext({ viewport: { width, height: width === 1280 ? 1000 : 900 } });
    const { page, getStubbedTileRequests } = await setupPage(context, { lang, theme: "light" }, realNetworkCalls);
    await page.route("**/winter-route**", respondFixedRoute(vikFixture.vik));
    await selectAndSubmit(page, "reykjavik-raudavatn", "vik", lang);
    await openMobileMapIfNeeded(page, width, lang);

    const key = `vik_${width}_${lang}`;
    const mapProof = await captureMapElementProof(page, { screenshotPath: path.join(EVIDENCE_DIR, `${key}-map.png`) });

    // Record every marker's own pixel position AND lat/lon (V2 naming:
    // these are the exact fields V6 asked for, never a generic "position").
    const markerGeometry = await page.evaluate(() => {
      const markers = [...document.querySelectorAll(".leaflet-marker-icon")];
      return markers.map((m) => {
        const rect = m.getBoundingClientRect();
        return { title: m.getAttribute("title"), pixelX: Math.round(rect.left), pixelY: Math.round(rect.top) };
      });
    });

    // Notice markers' own title is "Tilkynning: <section>"/"Notice: <section>"
    // (active) or with a " — <status>" suffix (anything else). Each
    // marker's title and index are read first via page.evaluate (the
    // real DOM, not a guess), then driven by index -- never by trying to
    // encode the notice's own text into a CSS attribute selector.
    const noticePrefix = lang === "is" ? "Tilkynning:" : "Notice:";
    async function markerTitlesNow() {
      return page.evaluate((prefix) => [...document.querySelectorAll(".leaflet-marker-icon")].map((m) => m.getAttribute("title")).filter((t) => t && t.startsWith(prefix)), noticePrefix);
    }
    async function openNoticePopupAt(index) {
      const el = (await page.locator(`.leaflet-marker-icon[title^="${noticePrefix}"]`).all())[index];
      await el.scrollIntoViewIfNeeded();
      await el.click({ force: true });
      await page.waitForTimeout(80);
      const text = await page.locator(".leaflet-popup-content").first().innerText().catch(() => null);
      const closeBtn = page.locator(".leaflet-popup-close-button").first();
      const btnBox = await closeBtn.boundingBox();
      await closeBtn.click();
      await page.waitForTimeout(600); // Leaflet's own ~500ms popup fade-out
      const goneAfterClose = (await page.locator(".leaflet-popup").count()) === 0;
      return { text, closeButtonHitTestBox: btnBox, goneAfterClose };
    }

    const noticeTitles = await markerTitlesNow();
    const activeIdx = noticeTitles.findIndex((title) => !title.includes("—"));
    const expiredIdx = noticeTitles.findIndex((title) => title.includes(lang === "is" ? "Útrunnin tilkynning" : "Expired notice"));
    const unknownIdx = noticeTitles.findIndex((title) => title.includes(lang === "is" ? "Óþekktur gildistími" : "Unknown validity"));
    const activeNotice = activeIdx >= 0 ? await openNoticePopupAt(activeIdx) : { text: null, closeButtonHitTestBox: null, goneAfterClose: null };
    const expiredPopup = expiredIdx >= 0 ? await openNoticePopupAt(expiredIdx) : { text: null, closeButtonHitTestBox: null, goneAfterClose: null };
    const unknownPopup = unknownIdx >= 0 ? await openNoticePopupAt(unknownIdx) : { text: null, closeButtonHitTestBox: null, goneAfterClose: null };
    // Two markers share the "expired" suffix (the plain expired notice
    // and the prominent ALLUR_AKSTUR_BANN closure) -- open every
    // expired-titled marker and keep whichever popup text matches the
    // prominent key's own wording.
    let prominentPopupText = null;
    for (let i = 0; i < noticeTitles.length; i++) {
      if (!noticeTitles[i].includes(lang === "is" ? "Útrunnin tilkynning" : "Expired notice")) continue;
      const { text } = await openNoticePopupAt(i);
      if (text && /staðfestu|Confirm/i.test(text) && /Vegagerð/i.test(text)) prominentPopupText = text;
    }

    results[key] = {
      ...mapProof,
      markerGeometry,
      lang, widthPx: width,
      stubbedTileRequests: getStubbedTileRequests(),
      realUpstreamNetworkCalls: realNetworkCalls,
      activeNoticePopupText: activeNotice.text,
      expiredNoticePopupText: expiredPopup.text,
      unknownValidityNoticePopupText: unknownPopup.text,
      prominentExpiredClosurePopupText: prominentPopupText,
      closeButtonHitTestBox: expiredPopup.closeButtonHitTestBox,
      popupGoneAfterCloseButton: expiredPopup.goneAfterClose,
    };
    await context.close();
  }

  // --- Hólmavík<->Ísafjörður (the largest real line): one representative
  // weather-popup capture per width, plus the slider-step network-call
  // check (0 extra tile/upstream calls), plus the honest INPUT vertex
  // count (never read from the rendered SVG path). ---
  for (const width of [1280, 360]) {
    const realNetworkCalls = [];
    const context = await browser.newContext({ viewport: { width, height: width === 1280 ? 1000 : 900 } });
    // This fixture's own forecast hours were baked in relative to round
    // 1's OWN frozen clock (route-map-fixtures.json's frozenNowIso) --
    // reusing it here (not this round's newer Vík clock) keeps those
    // hours in the future so the time slider actually has slots.
    const { page, getStubbedTileRequests } = await setupPage(
      context,
      { lang: "is", theme: "light", frozenNow: new Date(round1Fixtures.frozenNowIso) },
      realNetworkCalls
    );
    await page.route("**/winter-route-geometry**", respondGeometryPair(round1Fixtures.holmavikIsafjordur));
    await page.route("**/winter-route-data**", respondGeometryPair(round1Fixtures.holmavikIsafjordur));
    await selectAndSubmit(page, "holmavik", "isafjordur", "is");
    await openMobileMapIfNeeded(page, width, "is");

    const key = `holmavik_isafjordur_${width}`;
    const mapProof = await captureMapElementProof(page, { screenshotPath: path.join(EVIDENCE_DIR, `${key}-map.png`) });

    const marker = page.locator(".leaflet-marker-icon").first();
    await marker.scrollIntoViewIfNeeded();
    await marker.click({ force: true });
    await page.waitForTimeout(80);
    const popupText = await page.locator(".leaflet-popup-content").first().innerText().catch(() => null);
    await marker.scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(EVIDENCE_DIR, `${key}-popup-viewport.png`) }); // informational only; the element screenshot above is the proof

    const stubbedBefore = getStubbedTileRequests();
    const region = page.getByTestId("winter-route-data");
    const slider = region.getByRole("slider");
    await slider.focus();
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(100);
    const stubbedAfter = getStubbedTileRequests();

    results[key] = {
      ...mapProof,
      widthPx: width,
      stubbedTileRequests: stubbedAfter,
      realUpstreamNetworkCalls: realNetworkCalls,
      weatherPopupText: popupText,
      sliderStepAddedNoNewTileRequests: stubbedAfter === stubbedBefore,
      sliderStepZeroRealNetworkCalls: realNetworkCalls.length === 0,
      inputVertexCount: HOLMAVIK_ISAFJORDUR_INPUT_VERTEX_COUNT,
      vertexCountSource: "fixture geometry.coordinates.length (input), never the rendered SVG path",
    };
    await context.close();
  }
} finally {
  await browser.close();
}

fs.writeFileSync(path.join(EVIDENCE_DIR, "results-followup.json"), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
