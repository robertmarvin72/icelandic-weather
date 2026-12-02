// Ticket #493 ring-option-limit, R4/R5.3 -- ONE small real-browser STUB
// check on the real UI (360 IS, 1280 EN), per the approved prompt's own
// "Markpróf" bullet. Two separate browser contexts per width/lang:
//   (A) REAL-WORLD flow: Reykjavík<->Selfoss, default request, the REAL
//       south-only response (from ring-option-limit-fixtures.mjs's real
//       handler run) -- confirms no radiogroup, correct south data,
//       reverse direction, slider/map behavior, exactly as real users
//       see it today.
//   (B) R4 RECOVERY flow: the ONE deliberately synthetic precondition
//       (both options offered -- R1 says this is synthetic-only on real
//       data) so the two-option radio UI is reachable at all, then a
//       REAL click on "north" served the REAL handler's own rejection
//       response (not fabricated) -- proving the actual running React
//       app's outcome/recovery end-to-end, not just a component test.
// No live Vegagerðin/Open-Meteo/tile call anywhere. Requires `npm run
// dev` already listening on :5173.
//
//   node docs/ai/tasks/ticket-493/ring-option-limit/evidence/ring-option-limit-evidence.mjs
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixtures = JSON.parse(fs.readFileSync(path.join(__dirname, "ring-option-limit-fixtures.json"), "utf-8"));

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

    // --- (A) REAL-WORLD flow: default request, real south-only data. ---
    {
      const context = await browser.newContext({ viewport: { width, height } });
      const page = await setupPage(context, lang);
      let geometryRequestCount = 0;
      await page.route("**/api/winter-route-geometry**", (route, request) => {
        geometryRequestCount += 1;
        const url = new URL(request.url());
        const dir = url.searchParams.get("from") === "reykjavik-raudavatn" ? "forward" : "reverse";
        return route.fulfill({ json: fixtures[dir].geometry });
      });
      await page.route("**/api/winter-route-data**", (route) => {
        const url = new URL(route.request().url());
        const dir = url.searchParams.get("from") === "reykjavik-raudavatn" ? "forward" : "reverse";
        return route.fulfill({ json: fixtures[dir].data });
      });
      await selectAndSubmit(page, "reykjavik-raudavatn", "selfoss", lang);
      await page.getByTestId("winter-route-data").waitFor({ state: "visible" });
      await page.waitForFunction(() => document.fonts.ready);

      results[key].realWorld = {
        noRadiogroupPresent: (await page.getByRole("radiogroup").count()) === 0,
        viaTextPresent: lang === "is" ? await page.getByText(/Hellisheiði/).first().isVisible() : await page.getByText(/Hellisheiði/).first().isVisible(),
      };

      // Real backward direction.
      const swapBtn = page.getByRole("button", { name: lang === "is" ? "Víxla upphafsstað og áfangastað" : "Swap origin and destination" });
      await swapBtn.click();
      await page.getByRole("button", { name: lang === "is" ? "Sýna leið" : "Show route" }).click();
      await page.getByTestId("winter-route-data").waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
      await page.waitForFunction(() => document.fonts.ready);
      results[key].realWorld.reverseWorks = await page.getByTestId("winter-route-data").isVisible().catch(() => false);

      // Time slider: one step, zero new requests.
      const reqBefore = geometryRequestCount;
      const nextHourBtn = page.getByRole("button", { name: lang === "is" ? "Næsti klukkutími" : "Next hour" });
      const sliderClicked = await nextHourBtn.isEnabled().catch(() => false);
      if (sliderClicked) await nextHourBtn.click();
      await page.waitForTimeout(150);
      results[key].realWorld.sliderStep = { clicked: sliderClicked, requestCountBefore: reqBefore, requestCountAfter: geometryRequestCount, noNewRequest: geometryRequestCount === reqBefore };

      // Map: only asserted as opened if we actually open it (mobile has a toggle).
      const mapToggle = page.getByRole("button", { name: lang === "is" ? "Sjá leið á korti" : /map/i });
      const mapToggleCount = await mapToggle.count();
      if (mapToggleCount > 0) await mapToggle.click();
      // Checks the map PANEL's own REAL computed visibility (the toggle
      // genuinely works on mobile; desktop never hides it at all) -- not
      // the deeper lazy-loaded Leaflet container, which depends on a
      // real tile-chunk/network load this script deliberately never
      // stubs (out of scope here). A literal class-string check would
      // wrongly flag desktop's own "hidden md:block" as hidden even
      // though the md: breakpoint override makes it genuinely visible.
      results[key].realWorld.mapPanelExpanded = await page.locator("#winter-route-map-panel").evaluate((el) => getComputedStyle(el).display !== "none").catch(() => false);

      await page.screenshot({ path: path.join(EVIDENCE_DIR, `realworld-${width}-${lang}.png`), fullPage: true });
      await context.close();
    }

    // --- (B) R4 recovery flow: synthetic both-offered precondition, real click, real rejection, real recovery. ---
    {
      const context = await browser.newContext({ viewport: { width, height } });
      const page = await setupPage(context, lang);
      let dataRequestCount = 0;
      await page.route("**/api/winter-route-geometry**", (route, request) => {
        const url = new URL(request.url());
        const option = url.searchParams.get("option");
        if (option === "north") return route.fulfill({ json: fixtures.rejectedNorth });
        return route.fulfill({ json: fixtures.syntheticBothOfferedGeometry });
      });
      await page.route("**/api/winter-route-data**", (route) => {
        dataRequestCount += 1;
        return route.fulfill({ json: fixtures.forward.data });
      });
      await selectAndSubmit(page, "reykjavik-raudavatn", "selfoss", lang);
      await page.getByTestId("winter-route-data").waitFor({ state: "visible" });

      const northLabel = lang === "is" ? "Langa leiðin um Hringveginn" : "Long route via the Ring Road";
      const radioNorth = page.getByRole("radio", { name: northLabel });
      const radiogroupPresentForSynthetic = (await page.getByRole("radiogroup").count()) > 0;
      const dataCountBeforeClick = dataRequestCount;
      if (await radioNorth.count()) await radioNorth.click();

      const noticeText = lang === "is"
        ? "Lengri leiðin um hringinn er meira en 100 km lengri en styttri leiðin, svo hún er ekki í boði fyrir þessa tvo staði. Sýnir styttri leiðina í staðinn."
        : "The longer route around the ring is more than 100 km longer than the shorter route, so it isn’t offered for this pair. Showing the shorter route instead.";
      await page.getByText(noticeText).waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
      const noticeVisible = await page.getByText(noticeText).isVisible().catch(() => false);
      const dataCountAfterRejection = dataRequestCount;

      await page.screenshot({ path: path.join(EVIDENCE_DIR, `recovery-notice-${width}-${lang}.png`), fullPage: true });

      const recoveryLabel = lang === "is" ? "Sýna styttri leið" : "Show shorter route";
      const recoveryBtn = page.getByRole("button", { name: recoveryLabel });
      const recoveryClicked = (await recoveryBtn.count()) > 0;
      if (recoveryClicked) await recoveryBtn.click();
      await page.getByTestId("winter-route-data").waitFor({ state: "visible", timeout: 5000 }).catch(() => {});
      const recoveredDataVisible = await page.getByTestId("winter-route-data").isVisible().catch(() => false);

      results[key].recovery = {
        radiogroupPresentForSyntheticSetup: radiogroupPresentForSynthetic,
        northClicked: (await radioNorth.count()) > 0,
        noticeShownAfterRejection: noticeVisible,
        dataRequestsDuringRejection: dataCountAfterRejection - dataCountBeforeClick, // must be 0
        recoveryButtonClicked: recoveryClicked,
        recoveredDataVisible,
      };

      await page.screenshot({ path: path.join(EVIDENCE_DIR, `recovery-recovered-${width}-${lang}.png`), fullPage: true });
      await context.close();
    }
  }
} finally {
  await browser.close();
}

results.NOT_TESTED = {
  realTouch: "Not exercised (click/tap simulation only).",
  screenReader: "Not exercised (no real AT).",
  real200PctZoom: "Out of scope for this one small check -- final-controls already covers the 200%-proxy distinction generally.",
  note: "The R4 'old north link' scenario has NO real reachable entry point in the actual deployed app today (no radiogroup renders with real data per R1, no URL/localStorage option persistence exists per R4's own audit) -- the `recovery` block above uses ONE deliberately synthetic precondition (clearly labeled `syntheticBothOfferedGeometry`, same technique as the jsdom test) to make the real click/real rejection/real recovery observable in a real browser at all; this is not a claim that a real user can reach this today without a direct API call.",
};

fs.writeFileSync(path.join(EVIDENCE_DIR, "results.json"), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
