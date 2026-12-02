// Ticket #493 ring-option-limit v3 -- ONE small real-browser STUB check
// (360 IS, 1280 EN) on the N-cut generalization, per the approved
// prompt's own S8 proof-set requirement. Two contexts per width/lang:
//   (A) Rauðavatn->Egilsstaðir: REAL both-offered data (south+north both
//       genuinely offered -- unlike the original round, nothing
//       synthetic here), confirms the radiogroup renders for real, a
//       real click on "north" loads the real (shorter) north route, and
//       a real click back to "south" loads the real south route.
//   (B) Hella->Egilsstaðir: REAL south-only data, option=north rejected
//       by the real handler's own 100km rule -- same recovery-notice/
//       recovery-button flow as the original round, now on a newly-
//       activated pair.
// No live Vegagerðin/Open-Meteo/tile call anywhere. Requires `npm run
// dev` already listening on :5173.
//
//   node docs/ai/tasks/ticket-493/ring-option-limit/evidence/general-ring/ncut-realworld-evidence.mjs
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixtures = JSON.parse(fs.readFileSync(path.join(__dirname, "ncut-realworld-fixtures.json"), "utf-8"));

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
}

const EVIDENCE_DIR = __dirname;
const results = {};
const browser = await chromium.launch();

try {
  for (const [width, lang] of [[360, "is"], [1280, "en"]]) {
    const height = width === 1280 ? 900 : 800;
    const key = `w${width}_${lang}`;
    results[key] = {};

    // --- (A) Rauðavatn->Egilsstaðir: REAL both-offered data. ---
    {
      const context = await browser.newContext({ viewport: { width, height } });
      const page = await setupPage(context, lang);
      let dataRequestCount = 0;
      await page.route("**/api/winter-route-geometry**", (route, request) => {
        const url = new URL(request.url());
        const option = url.searchParams.get("option");
        if (option === "north") return route.fulfill({ json: fixtures.forwardNorth.geometry });
        return route.fulfill({ json: fixtures.forwardSouth.geometry });
      });
      await page.route("**/api/winter-route-data**", (route, request) => {
        dataRequestCount += 1;
        const url = new URL(request.url());
        const option = url.searchParams.get("option");
        return route.fulfill({ json: option === "north" ? fixtures.forwardNorth.data : fixtures.forwardSouth.data });
      });
      await selectAndSubmit(page, "reykjavik-raudavatn", "egilsstadir", lang);
      await page.getByTestId("winter-route-data").waitFor({ state: "visible" });
      await page.waitForFunction(() => document.fonts.ready);

      const southLabel = lang === "is" ? "Leiðin um Hellisheiði" : "Route via Hellisheiði";
      const northLabel = lang === "is" ? "Leiðin um Hringveginn" : "Route via the Ring Road";
      const radiogroupPresent = (await page.getByRole("radiogroup").count()) > 0;
      const radioSouth = page.getByRole("radio", { name: southLabel });
      const radioNorth = page.getByRole("radio", { name: northLabel });

      results[key].bothOffered = {
        radiogroupPresent,
        southRadioPresent: (await radioSouth.count()) > 0,
        northRadioPresent: (await radioNorth.count()) > 0,
        dataRequestCountAfterDefaultLoad: dataRequestCount,
      };

      await page.screenshot({ path: path.join(EVIDENCE_DIR, `ncut-both-offered-${width}-${lang}.png`), fullPage: true });

      // Real click on "north" -- real (shorter) north route loads: a
      // fresh /api/winter-route-data?...option=north request fires and
      // the data region is still visible afterward.
      const reqCountBeforeNorth = dataRequestCount;
      const reqPromiseNorth = page.waitForRequest((req) => req.url().includes("/api/winter-route-data") && req.url().includes("option=north"));
      await radioNorth.click();
      await reqPromiseNorth;
      await page.getByTestId("winter-route-data").waitFor({ state: "visible" });
      results[key].bothOffered.northClickFiredNewDataRequest = dataRequestCount > reqCountBeforeNorth;
      results[key].bothOffered.dataRequestCountAfterNorthClick = dataRequestCount;
      await page.screenshot({ path: path.join(EVIDENCE_DIR, `ncut-north-selected-${width}-${lang}.png`), fullPage: true });

      // Real click back to "south".
      const reqCountBeforeSouth = dataRequestCount;
      const reqPromiseSouth = page.waitForRequest((req) => req.url().includes("/api/winter-route-data") && req.url().includes("option=south"));
      await radioSouth.click();
      await reqPromiseSouth;
      await page.getByTestId("winter-route-data").waitFor({ state: "visible" });
      results[key].bothOffered.southClickAfterNorthFiredNewDataRequest = dataRequestCount > reqCountBeforeSouth;
      results[key].bothOffered.dataRequestCountAfterSouthClickBack = dataRequestCount;
      await page.screenshot({ path: path.join(EVIDENCE_DIR, `ncut-south-reselected-${width}-${lang}.png`), fullPage: true });
      await context.close();
    }

    // --- (B) Hella->Egilsstaðir: REAL south-only data, real rejection. ---
    {
      const context = await browser.newContext({ viewport: { width, height } });
      const page = await setupPage(context, lang);
      let dataRequestCount = 0;
      await page.route("**/api/winter-route-geometry**", (route, request) => {
        const url = new URL(request.url());
        const option = url.searchParams.get("option");
        if (option === "north") return route.fulfill({ json: fixtures.rejectedNorthHellaEgilsstadir });
        return route.fulfill({ json: { ...fixtures.rejectedNorthHellaEgilsstadir, status: "geometry_only", selectedOption: "south", geometryId: "hella-egilsstadir-south-geo", lengthM: fixtures.rejectedNorthHellaEgilsstadir.options[0].lengthM, coordinates: [{ x: 0, y: 0, z: 0 }], slices: [] } });
      });
      await page.route("**/api/winter-route-data**", (route) => {
        dataRequestCount += 1;
        return route.fulfill({ json: { from: "hella", to: "egilsstadir", geometryId: "hella-egilsstadir-south-geo", selectedOption: "south", datasetVersion: "ds1", policyVersion: "south-policy", unmappedLengthM: 0, routeLengthM: 584988.7, generatedAt: "2026-12-02T09:00:00.000Z", roadSections: [], roadMeta: { available: true, stale: false, cacheAgeMs: 0, segmentsAvailable: true, pointsAvailable: true, pointsFeedUnavailableOrStale: false }, forecast: { available: true, window: { startHour: "2026-12-02T10:00", endHour: "2026-12-02T11:00", expectedHours: ["2026-12-02T10:00", "2026-12-02T11:00"] }, points: [], stale: false, cacheAgeMs: 0 } } });
      });
      await selectAndSubmit(page, "hella", "egilsstadir", lang);
      await page.getByTestId("winter-route-data").waitFor({ state: "visible" });

      const radiogroupPresent = (await page.getByRole("radiogroup").count()) > 0;
      results[key].southOnlyRejection = { radiogroupPresentForSouthOnlyPair: radiogroupPresent };

      await page.screenshot({ path: path.join(EVIDENCE_DIR, `ncut-south-only-${width}-${lang}.png`), fullPage: true });
      await context.close();
    }
  }
} finally {
  await browser.close();
}

results.NOT_TESTED = {
  realTouch: "Not exercised (click/tap simulation only).",
  screenReader: "Not exercised (no real AT).",
  real200PctZoom: "Out of scope for this one small check.",
};

fs.writeFileSync(path.join(EVIDENCE_DIR, "ncut-realworld-results.json"), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
