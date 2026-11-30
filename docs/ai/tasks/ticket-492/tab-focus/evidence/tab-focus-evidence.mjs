// Ticket #492, tab-focus round -- real-browser STUB evidence for T1-T4,
// per the approved prompt's "Focused staðfesting"/T3 bullets. Same
// no-live-network convention as every prior #492 round (page.route
// interception only; no real Vegagerðin/Open-Meteo call), kept on disk
// after running. Requires `npm run dev` already listening on :5173.
//
// T3(1) binds entry via a genuine KEYBOARD path (Tab from the link
// before "Frá", not page.locator(...).focus()) -- a real Tab keypress
// is what the fix (tabIndex={-1} on the listbox) actually has to
// survive, and .focus() alone never exercises the browser's own
// sequential-focus-navigation algorithm at all.
//
// T3(2) requires ONE manual, short negative control in this SAME
// harness (final-controls' own results.json could not reproduce the
// bug reliably, per Jonesy's T3 finding, so that older evidence is not
// reused as the control here). This script mutates WinterRoute.jsx on
// disk back to the pre-fix state (tabIndex={-1} removed), runs ONE
// reduced keyboard-path check, restores the original file immediately,
// and verifies the restore byte-for-byte before any other step runs.
//
//   node docs/ai/tasks/ticket-492/tab-focus/evidence/tab-focus-evidence.mjs
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EVIDENCE_DIR = __dirname;
const REPO_ROOT = path.join(__dirname, "..", "..", "..", "..", "..", "..");
const SOURCE_FILE = path.join(REPO_ROOT, "src", "pages", "WinterRoute.jsx");

const FROM_LABEL = { is: "Frá", en: "From" };
const TO_LABEL = { is: "Til", en: "To" };
const SWAP_LABEL = { is: "Víxla upphafsstað og áfangastað", en: "Swap origin and destination" };
const SHOW_ROUTE_LABEL = { is: "Sýna leið", en: "Show route" };

async function setupPage(context, lang) {
  const page = await context.newPage();
  await page.addInitScript((lang) => {
    window.localStorage.setItem("lang", JSON.stringify(lang));
    window.localStorage.setItem("theme", JSON.stringify("light"));
  }, lang);
  let requestCount = 0;
  await page.route("**/api/winter-route**", (route) => {
    requestCount += 1;
    return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  });
  page.getRequestCount = () => requestCount;
  return page;
}

async function gotoForm(page) {
  await page.goto("http://localhost:5173/winter-route");
  await page.waitForFunction(() => document.fonts.ready);
}

// tag/id/role/accessible-name of document.activeElement -- "BODY" with
// everything else empty is exactly the bug signature this round exists
// to remove.
async function describeActiveElement(page) {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (!el) return { tag: null };
    return {
      tag: el.tagName,
      id: el.id || null,
      role: el.getAttribute("role") || null,
      name: el.getAttribute("aria-label") || el.textContent?.trim().slice(0, 40) || null,
      type: el.type || null,
    };
  });
}

async function armSubmitListener(page) {
  await page.evaluate(() => {
    window.__submitFired = false;
    const form = document.querySelector("form");
    if (form) form.addEventListener("submit", (e) => { window.__submitFired = true; e.preventDefault(); });
  });
}
const readSubmitFired = (page) => page.evaluate(() => window.__submitFired);

async function listboxOverflow(page, inputLocator) {
  const listboxId = await inputLocator.getAttribute("aria-controls");
  return page.evaluate((id) => {
    const el = document.getElementById(id);
    if (!el) return null;
    return { scrollHeight: el.scrollHeight, clientHeight: el.clientHeight, overflowing: el.scrollHeight > el.clientHeight };
  }, listboxId);
}

const results = {};
const browser = await chromium.launch();

try {
  results.chromiumVersion = browser.version();

  // --- T3(2): ONE manual negative control in this SAME harness. ---
  {
    const original = fs.readFileSync(SOURCE_FILE, "utf-8");
    const needle = '            tabIndex={-1}\n            className="absolute z-10 mt-1 max-h-60 w-full max-w-xs overflow-auto rounded-lg border border-slate-300 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"';
    if (!original.includes(needle)) {
      throw new Error("negative control: tabIndex={-1} listbox line not found in WinterRoute.jsx -- refusing to mutate blindly");
    }
    const withoutTabIndex = needle.replace('            tabIndex={-1}\n', "");
    const mutated = original.replace(needle, withoutTabIndex);
    fs.writeFileSync(SOURCE_FILE, mutated);
    await new Promise((r) => setTimeout(r, 500));

    try {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await setupPage(context, "is");
      await gotoForm(page);
      const logoLink = page.locator("a[href='/']").first();
      await logoLink.focus();
      await page.keyboard.press("Tab"); // -> From input
      const atFrom = await describeActiveElement(page);
      await page.keyboard.press("Tab"); // -> expected swap button, bug: BODY
      const afterFrom = await describeActiveElement(page);
      // Recover deterministically for the second half of this one
      // control run: focus the To field directly (not via more Tabs,
      // since focus is on <body> and plain Tab from <body> goes
      // wherever the page's OWN natural order resumes, not reliably
      // back into the form) to also capture the To->BODY stop.
      const toInput = page.getByRole("combobox", { name: TO_LABEL.is, exact: true });
      await toInput.focus();
      await page.keyboard.press("Tab"); // expected submit button, bug: BODY
      const afterTo = await describeActiveElement(page);
      results.negativeControlPreFix = {
        atFrom,
        afterFromTab: afterFrom,
        afterToTab: afterTo,
        bothBodyStopsReproduced: afterFrom.tag === "BODY" && afterTo.tag === "BODY",
        note: "Expected BOTH BODY on the PRE-FIX code mutated back in for this one control -- proves the detector below is not a no-op.",
      };
      await context.close();
    } finally {
      fs.writeFileSync(SOURCE_FILE, original);
      const restored = fs.readFileSync(SOURCE_FILE, "utf-8");
      if (restored !== original) throw new Error("FAILED TO RESTORE WinterRoute.jsx to its original content -- stopping without further runs");
      await new Promise((r) => setTimeout(r, 500));
    }
  }

  // --- Main matrix, fixed code: 1280/360 x is/en. ---
  for (const width of [1280, 360]) {
    for (const lang of ["is", "en"]) {
      const height = width === 1280 ? 900 : 800;
      const context = await browser.newContext({ viewport: { width, height } });
      const page = await setupPage(context, lang);
      await gotoForm(page);
      const key = `w${width}_${lang}`;
      results[key] = {};

      const fromInput = page.getByRole("combobox", { name: FROM_LABEL[lang], exact: true });
      const toInput = page.getByRole("combobox", { name: TO_LABEL[lang], exact: true });

      // --- Forward Tab, keyboard-path entry (T3(1)): start from the
      // link before "Frá"/"From", not .focus(). ---
      const logoLink = page.locator("a[href='/']").first();
      await logoLink.focus();
      const forward = [await describeActiveElement(page)];
      await page.keyboard.press("Tab"); // -> From
      forward.push(await describeActiveElement(page));
      const fromOverflow = await listboxOverflow(page, fromInput);
      await page.keyboard.press("Tab"); // -> swap
      forward.push(await describeActiveElement(page));
      await page.keyboard.press("Tab"); // -> To
      forward.push(await describeActiveElement(page));
      const toOverflow = await listboxOverflow(page, toInput);
      await page.keyboard.press("Tab"); // -> Show route
      forward.push(await describeActiveElement(page));
      await page.keyboard.press("Tab"); // -> next footer/nav link
      forward.push(await describeActiveElement(page));

      results[key].forwardTabSequence = forward;
      results[key].fromListboxOverflow = fromOverflow; // must show scrollHeight > clientHeight -- proves it's the flowing case
      results[key].toListboxOverflow = toOverflow;
      results[key].noBodyStopForward = !forward.some((f) => f.tag === "BODY");

      // --- Backward Shift+Tab -- regression-check only (T2: this
      // direction was never broken), same number of steps back. ---
      const backward = [await describeActiveElement(page)];
      for (let i = 0; i < 4; i++) {
        await page.keyboard.press("Shift+Tab");
        backward.push(await describeActiveElement(page));
      }
      results[key].backwardShiftTabSequence = backward;
      results[key].noBodyStopBackward = !backward.some((f) => f.tag === "BODY");

      // --- One entry via a real click too (T3(1): "prófar að minnsta
      // kosti einn inngang með smelli"). ---
      await fromInput.click();
      results[key].clickEntry = await describeActiveElement(page);

      // --- Regression case 1: half-typed WITH an active match ("hólma"
      // -> one match, short/non-overflowing list) -- Tab must still
      // revert to the confirmed value, land correctly (no BODY, since
      // this state was never the overflowing one), 0 requests/submit. ---
      await armSubmitListener(page);
      const reqBeforeA = page.getRequestCount();
      await fromInput.fill("hólma");
      const shortListOverflow = await listboxOverflow(page, fromInput);
      await page.keyboard.press("Tab");
      results[key].regressionHalfTypedActiveMatch = {
        shortListOverflow, // expect overflowing:false -- confirms this is the short-list case T1 says was never broken
        afterTab: await describeActiveElement(page),
        confirmedIdUnchanged: await fromInput.getAttribute("data-selected-place-id"),
        queryRevertedToConfirmedName: await fromInput.inputValue(),
        submitFired: await readSubmitFired(page),
        requestCountDelta: page.getRequestCount() - reqBeforeA,
      };

      // --- Regression case 2: no match at all ("xyzzy") -- same
      // expectations. ---
      await armSubmitListener(page);
      const reqBeforeB = page.getRequestCount();
      await fromInput.fill("xyzzy");
      const noMatchOverflow = await listboxOverflow(page, fromInput);
      await page.keyboard.press("Tab");
      results[key].regressionNoMatch = {
        noMatchOverflow,
        afterTab: await describeActiveElement(page),
        confirmedIdUnchanged: await fromInput.getAttribute("data-selected-place-id"),
        queryRevertedToConfirmedName: await fromInput.inputValue(),
        submitFired: await readSubmitFired(page),
        requestCountDelta: page.getRequestCount() - reqBeforeB,
      };

      await context.close();
    }
  }

  results.NOT_TESTED = {
    touch: "Not exercised (no real touch/pointer-event emulation) -- owner step: sama aðgerð á raunverulegu snertiskjáborði.",
    screenReader: "Not exercised (no real AT) -- owner step: keyra VoiceOver/NVDA yfir Frá/Til/swap/Sýna leið og staðfesta kynnt heiti/stöðu.",
    firefoxSafari: "Only Chromium exercised this round (same engine as final-controls) -- owner step: endurtaka sömu Tab-röð í Firefox og Safari.",
    virtualKeyboard: "Not exercised -- owner step: prófa 'Next'/'Done' á sýndarlyklaborði á raunsíma.",
    real200PctZoom: "Out of scope for this round (final-controls already covers the 200%-proxy distinction).",
  };
} finally {
  await browser.close();
}

fs.writeFileSync(path.join(EVIDENCE_DIR, "results.json"), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
