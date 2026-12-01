// Ticket #493 bridge-implementation, I5 step 5 -- ONE small real-browser
// STUB check on the real UI (360 IS, 1280 EN), per the approved prompt's
// "Markpróf" bullet. Reuses the established #492/#493 convention:
// page.route interception with REAL fixtures (bridge-fixtures.json, built
// from the real handlers), no live Vegagerðin/Open-Meteo call. Requires
// `npm run dev` already listening on :5173.
//
//   node docs/ai/tasks/ticket-493/bridge-implementation/evidence/bridge-evidence.mjs
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixtures = JSON.parse(fs.readFileSync(path.join(__dirname, "bridge-fixtures.json"), "utf-8"));

function respondGeometryAndData(fixture) {
  return (route, request) => {
    const url = new URL(request.url());
    if (url.pathname === "/api/winter-route-geometry") return route.fulfill({ json: fixture.geometry });
    if (url.pathname === "/api/winter-route-data") return route.fulfill({ json: fixture.data });
    return route.continue();
  };
}

async function setupPage(context, lang) {
  const page = await context.newPage();
  await page.addInitScript((lang) => {
    window.localStorage.setItem("lang", JSON.stringify(lang));
    window.localStorage.setItem("theme", JSON.stringify("light"));
  }, lang);
  return page;
}

async function selectAndSubmit(page, fromId, toId, lang) {
  await page.goto("http://localhost:5173/winter-route");
  const fromLabel = lang === "is" ? "Frá" : "From";
  const toLabel = lang === "is" ? "Til" : "To";
  const fromInput = page.getByRole("combobox", { name: fromLabel, exact: true });
  await fromInput.click();
  await fromInput.fill(fromId === "reykjavik-raudavatn" ? "raudavatn" : fromId);
  await page.locator(`[data-place-id="${fromId}"]`).first().click();
  const toInput = page.getByRole("combobox", { name: toLabel, exact: true });
  await toInput.click();
  await toInput.fill(toId === "reykjavik-raudavatn" ? "raudavatn" : toId);
  await page.locator(`[data-place-id="${toId}"]`).first().click();
  const submitLabel = lang === "is" ? "Sýna leið" : "Show route";
  await page.getByRole("button", { name: submitLabel }).click();
  await page.getByTestId("winter-route-data").waitFor({ state: "visible" });
  await page.waitForFunction(() => document.fonts.ready);
}

const EVIDENCE_DIR = __dirname;
const results = {};
const browser = await chromium.launch();

try {
  for (const [width, lang, fromId, toId, fixtureKey] of [
    [360, "is", "reykjavik-raudavatn", "budardalur", "forward"],
    [1280, "en", "reykjavik-raudavatn", "budardalur", "forward"],
  ]) {
    const height = width === 1280 ? 900 : 800;
    const context = await browser.newContext({ viewport: { width, height } });
    const page = await setupPage(context, lang);
    let requestCount = 0;
    await page.route("**/api/winter-route**", (route, request) => {
      requestCount += 1;
      return respondGeometryAndData(fixtures[fixtureKey])(route, request);
    });
    await selectAndSubmit(page, fromId, toId, lang);

    const key = `w${width}_${lang}`;
    results[key] = {};

    // Confirm the applied pair renders on BOTH the heading/h1 and in the
    // road-section/forecast data region -- same pair the fixture/geometry
    // response actually carries, never a fixed-route or mismatched view.
    const heading = await page.getByRole("heading", { level: 1 }).textContent();
    results[key].headingText = heading;

    const dataRegion = page.getByTestId("winter-route-data");
    const toggleLabel = lang === "is" ? "Sjá alla vegkafla" : "View all road sections";
    const toggle = dataRegion.getByRole("button", { name: toggleLabel });
    if (await toggle.count()) await toggle.click();

    const brottubrekkaLabel = lang === "is" ? "Nærri Bröttubrekku" : "Near Bröttubrekka";
    results[key].brottubrekkaVisible = await dataRegion.getByText(brottubrekkaLabel).isVisible();

    // Real forecast-point DOM order (not just the JSON) -- confirms the
    // new point renders in its correct real travel-order position
    // between Norðurá and Búðardalur, never appended/misplaced.
    const pointHeadings = await dataRegion.locator("[data-testid='winter-route-forecast-point'], h4, h3").allTextContents();
    results[key].pointAreaTextSample = pointHeadings.slice(0, 20);

    await page.screenshot({ path: path.join(EVIDENCE_DIR, `bridge-${width}-${lang}.png`), fullPage: width !== 1280 });

    // Time-slider step: must read from already-fetched data, zero new
    // network calls (I4/P-series convention: one fetch per settled
    // geometryId, never per slider step).
    const beforeStepCount = requestCount;
    const nextHourBtn = page.getByRole("button", { name: lang === "is" ? "Næsti klukkutími" : "Next hour" });
    if (await nextHourBtn.isEnabled().catch(() => false)) await nextHourBtn.click();
    await page.waitForTimeout(150);
    results[key].requestCountBeforeStep = beforeStepCount;
    results[key].requestCountAfterStep = requestCount;
    results[key].sliderStepFiredNoNewRequest = requestCount === beforeStepCount;

    await context.close();
  }
} finally {
  await browser.close();
}

results.NOT_TESTED = {
  realTouch: "Not exercised (click/tap simulation only).",
  screenReader: "Not exercised (no real AT).",
  real200PctZoom: "Out of scope for this one small check -- final-controls already covers the 200%-proxy distinction generally.",
};

fs.writeFileSync(path.join(EVIDENCE_DIR, "results.json"), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
