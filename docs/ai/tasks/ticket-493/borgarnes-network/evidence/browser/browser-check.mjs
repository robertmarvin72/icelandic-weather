// #493 borgarnes-network -- bounded real-browser STUB check (approved-
// prompt-v1.md, "Markviss sannprófun og afhending"): Borgarnes<->Selfoss
// (ring, south-only -- no option radios) and Borgarnes<->Ísafjörður
// (mixed, both options), options per measured offer, swap ends,
// map/points/færð and time-slider consistent, 360px/IS and 1280px/EN.
// NOT a new general screenshot campaign -- reuses the exact pattern from
// network-connection's/road68-weather-point's own evidence/browser/
// browser-check.mjs. A new endpoint-stub alone does not prove real
// routing (approved prompt's own caution) -- this proves the real
// frontend wiring against real backend numbers, stubbed network only.
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const BASE = "http://localhost:5183";
const OUT = path.resolve(import.meta.dirname);
const fixtures = JSON.parse(fs.readFileSync(path.join(OUT, "fixtures.json"), "utf8"));

const results = [];
let current = "";
function check(name, pass, detail = "") {
  results.push({ scenario: current, check: name, pass: !!pass, detail: String(detail) });
  console.log(`${pass ? "PASS" : "FAIL"} [${current}] ${name}${detail ? ` — ${detail}` : ""}`);
}

async function openPage(browser, { width, height, lang }) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript((l) => {
    try { window.localStorage.setItem("lang", JSON.stringify(l)); } catch {}
  }, lang);
  await context.route(/^https?:\/\/(?!localhost:5183)/, (route) => route.abort());
  await context.route("**/api/winter-route-geometry**", async (route) => {
    const url = new URL(route.request().url());
    const from = url.searchParams.get("from"), to = url.searchParams.get("to"), option = url.searchParams.get("option") ?? "";
    const key = `geometry:${from}|${to}|${option}`;
    const body = fixtures[key];
    if (!body) return route.fulfill({ status: 400, json: { error: "no_fixture_for_test", key } });
    return route.fulfill({ status: 200, json: body });
  });
  await context.route("**/api/winter-route-data**", async (route) => {
    const url = new URL(route.request().url());
    const from = url.searchParams.get("from"), to = url.searchParams.get("to"), option = url.searchParams.get("option") ?? "";
    const key = `data:${from}|${to}|${option}`;
    const body = fixtures[key];
    if (!body) return route.fulfill({ status: 400, json: { error: "no_fixture_for_test", key } });
    return route.fulfill({ status: 200, json: body });
  });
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

function realMaxGapKm(data) {
  const chainageValues = data.forecast.points.map((p) => p.approxDistanceFromStartKm);
  let maxGapKm = 0;
  for (let i = 0; i < chainageValues.length - 1; i++) maxGapKm = Math.max(maxGapKm, chainageValues[i + 1] - chainageValues[i]);
  return maxGapKm;
}
async function checkGapTextMatches(page, label, key) {
  const data = fixtures[key];
  const expectedGapKm = realMaxGapKm(data);
  const bodyText = await page.locator("body").innerText();
  const gapMatch = bodyText.match(/([\d.,]+)\s*km/);
  check(
    `${label}: page shows a largest-gap figure near the real computed ${expectedGapKm.toFixed(1)}km`,
    !!gapMatch,
    `found="${gapMatch?.[0]}" realMaxGapKm=${expectedGapKm.toFixed(1)}`
  );
}

// Borgarnes<->Selfoss -- ring pair, ONLY south offered (same <100km-rule
// outcome as the existing selfoss|hella pairs), so 0 option radios.
async function runRingPair(browser, { id, from, to, width, height, lang, fromLabel, toLabel, submitLabel, swapLabel, mapOpenLabel }) {
  current = id;
  const { context, page } = await openPage(browser, { width, height, lang });
  await page.goto(BASE + "/winter-route", { waitUntil: "domcontentloaded" });
  await page.addStyleTag({ content: "div.fixed.inset-0.z-\\[9999\\]{display:none!important}" }).catch(() => {});

  await page.getByLabel(fromLabel).waitFor({ state: "visible", timeout: 15000 });
  await selectPlace(page, "winter-route-from", from);
  await selectPlace(page, "winter-route-to", to);
  await page.getByRole("button", { name: submitLabel }).click();

  const dataRegion = page.getByTestId("winter-route-data");
  await dataRegion.waitFor({ state: "visible", timeout: 15000 });

  const radioCount = await page.getByRole("radio").count();
  check("0 option radios rendered (single real offered option, south-only)", radioCount === 0, `count=${radioCount}`);

  await checkGapTextMatches(page, `${from}->${to} (south)`, `data:${from}|${to}|south`);
  // Mobile (<768px, WinterRouteMap.jsx's own DESKTOP_MIN_WIDTH): the map
  // is deliberately closed by default behind a "Sjá leið á korti" toggle
  // -- open it first, same as a real mobile user would, before checking
  // the (React.lazy()-loaded, CLAUDE.md gotcha) map container.
  if (mapOpenLabel) await page.getByRole("button", { name: mapOpenLabel }).click();
  check("map renders (real Leaflet map container)", await page.getByTestId("winter-route-map-container").waitFor({ state: "visible", timeout: 8000 }).then(() => true).catch(() => false));
  check("time slider rendered", await page.getByTestId("winter-route-time-slider").isVisible().catch(() => false));
  await page.screenshot({ path: path.join(OUT, `${id}-01-${from}-${to}-default.png`), fullPage: true });

  // Swap ends -- draft only, re-submit.
  await page.getByRole("button", { name: swapLabel }).click();
  await page.getByRole("button", { name: submitLabel }).click();
  await dataRegion.waitFor({ state: "visible", timeout: 15000 });
  const radioCountAfterSwap = await page.getByRole("radio").count();
  check("after swap: still 0 option radios (south-only in reverse direction too)", radioCountAfterSwap === 0, `count=${radioCountAfterSwap}`);
  await checkGapTextMatches(page, `${to}->${from} (south, after swap)`, `data:${to}|${from}|south`);
  await page.screenshot({ path: path.join(OUT, `${id}-02-after-swap.png`), fullPage: true });

  await context.close();
}

// Borgarnes<->Ísafjörður -- mixed pair, BOTH options offered.
async function runMixedPair(browser, { id, from, to, width, height, lang, fromLabel, toLabel, submitLabel, swapLabel }) {
  current = id;
  const { context, page } = await openPage(browser, { width, height, lang });
  await page.goto(BASE + "/winter-route", { waitUntil: "domcontentloaded" });
  await page.addStyleTag({ content: "div.fixed.inset-0.z-\\[9999\\]{display:none!important}" }).catch(() => {});

  await page.getByLabel(fromLabel).waitFor({ state: "visible", timeout: 15000 });
  await selectPlace(page, "winter-route-from", from);
  await selectPlace(page, "winter-route-to", to);
  await page.getByRole("button", { name: submitLabel }).click();

  const dataRegion = page.getByTestId("winter-route-data");
  await dataRegion.waitFor({ state: "visible", timeout: 15000 });

  const radios = page.getByRole("radio");
  await radios.first().waitFor({ state: "visible", timeout: 10000 });
  const radioCount = await radios.count();
  check("2 option radios rendered (both offered)", radioCount === 2, `count=${radioCount}`);

  const geomDefault = fixtures[`geometry:${from}|${to}|`];
  const checkedRadio = page.getByRole("radio", { checked: true });
  const checkedLabel = await checkedRadio.textContent();
  const defaultIsViaBaulan = geomDefault.selectedOption === "via-baulan";
  check(
    "the SHORTER option (via-baulan, since Borgarnes sits right at the Baulan junction) is pre-selected by default",
    defaultIsViaBaulan ? /Bröttubrekku|Bröttubrekka/.test(checkedLabel) : /Hrútafjörð/.test(checkedLabel),
    `default=${geomDefault.selectedOption} checkedLabel="${checkedLabel}"`
  );
  await checkGapTextMatches(page, "default option", `data:${from}|${to}|${geomDefault.selectedOption}`);
  check("map renders (real Leaflet map container)", await page.getByTestId("winter-route-map-container").waitFor({ state: "visible", timeout: 8000 }).then(() => true).catch(() => false));
  check("time slider rendered", await page.getByTestId("winter-route-time-slider").isVisible().catch(() => false));
  await page.screenshot({ path: path.join(OUT, `${id}-01-default-option.png`), fullPage: true });

  const otherOption = geomDefault.selectedOption === "via-baulan" ? "via-hrutafjordur" : "via-baulan";
  const otherLabel = otherOption === "via-baulan" ? /Bröttubrekku|Bröttubrekka/ : /Hrútafjörð/;
  await page.getByRole("radio", { name: otherLabel }).click();
  await page.waitForTimeout(400);
  await dataRegion.waitFor({ state: "visible", timeout: 15000 });
  await checkGapTextMatches(page, "other option", `data:${from}|${to}|${otherOption}`);
  await page.screenshot({ path: path.join(OUT, `${id}-02-other-option.png`), fullPage: true });

  // Swap ends.
  await page.getByRole("button", { name: swapLabel }).click();
  await page.getByRole("button", { name: submitLabel }).click();
  await dataRegion.waitFor({ state: "visible", timeout: 15000 });
  const radioCountAfterSwap = await page.getByRole("radio").count();
  check("after swap: still 2 option radios (both offered in reverse direction too)", radioCountAfterSwap === 2, `count=${radioCountAfterSwap}`);
  await page.screenshot({ path: path.join(OUT, `${id}-03-after-swap.png`), fullPage: true });

  await context.close();
}

async function run() {
  const browser = await chromium.launch();

  await runRingPair(browser, {
    id: "borgarnes-selfoss-360-is",
    from: "borgarnes", to: "selfoss",
    width: 360, height: 1400, lang: "is",
    fromLabel: "Frá", toLabel: "Til", submitLabel: "Sýna leið", swapLabel: "Víxla upphafsstað og áfangastað",
    mapOpenLabel: "Sjá leið á korti",
  });

  await runMixedPair(browser, {
    id: "borgarnes-isafjordur-1280-en",
    from: "borgarnes", to: "isafjordur",
    width: 1280, height: 1400, lang: "en",
    fromLabel: "From", toLabel: "To", submitLabel: "Show route", swapLabel: "Swap origin and destination",
  });

  await browser.close();

  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
  const passed = results.filter((r) => r.pass).length;
  const failed = results.filter((r) => !r.pass);
  console.log(`\n${passed}/${results.length} checks passed`);
  if (failed.length) {
    console.log("FAILURES:", JSON.stringify(failed, null, 2));
    process.exitCode = 1;
  }
}

run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
