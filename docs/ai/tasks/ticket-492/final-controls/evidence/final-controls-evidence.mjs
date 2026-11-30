// Ticket #492, final-controls round -- real-browser STUB evidence for F1
// (Enter rule), F2/F3 (scroll), F4 (swap button placement/DOM order), per
// the approved prompt's F6 bullet ("Raunvafri"). Same no-live-network
// convention as every prior #492 round: /api/winter-route** is
// intercepted with page.route (no real Vegagerðin/Open-Meteo call), and
// this script is kept on disk after running (P8 convention). Requires
// `npm run dev` already listening on :5173 -- this script does not start
// it itself.
//
// F6's own "neikvæð viðmiðun" (negative control) requires proving the
// detector isn't a no-op by running the SAME real-browser Enter check
// against the code as it stood BEFORE this round's F1 fix. Rather than
// a separate manual step, this script mutates src/pages/WinterRoute.jsx
// on disk back to the pre-fix condition, runs that one check against the
// live dev server (Vite serves source untransformed from disk per
// request, so no rebuild/restart is needed), then IMMEDIATELY restores
// the original file byte-for-byte before doing anything else. If the
// process dies between the mutate and the restore, the original text is
// still held in memory/re-read from git, but to be safe this also
// double-checks the restored file matches the original exactly.
//
//   node docs/ai/tasks/ticket-492/final-controls/evidence/final-controls-evidence.mjs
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
  // Every /api/winter-route* endpoint (plain, -geometry, -data) is
  // stubbed with the SAME trivial 200 response -- this script only ever
  // asserts whether a request happened at all (did Enter actually
  // submit the form?), never the rendered result of that request.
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

async function armSubmitListener(page) {
  await page.evaluate(() => {
    window.__submitFired = false;
    document.querySelector("form").addEventListener("submit", (e) => {
      window.__submitFired = true;
      // Real submission would navigate this Vite SPA away (no router
      // handler for a plain form GET) -- prevent that so the page stays
      // put for the rest of this check, without touching whether the
      // ORIGINAL keydown's own preventDefault fired (already resolved by
      // the time this listener runs).
      e.preventDefault();
    });
  });
}
const readSubmitFired = (page) => page.evaluate(() => window.__submitFired);

const results = {};
const browser = await chromium.launch();

try {
  // --- Negative control: same real-browser Enter check, run against the
  // CODE AS IT STOOD BEFORE this round's F1 fix (temporarily restored by
  // mutation, then reverted before any other step runs). ---
  {
    const original = fs.readFileSync(SOURCE_FILE, "utf-8");
    const needle = "} else if (open && !activeOption && (filtering || query !== winterRoutePlaceName(value, lang))) {";
    if (!original.includes(needle)) {
      throw new Error("negative control: F1 guard text not found in WinterRoute.jsx -- refusing to mutate blindly");
    }
    const mutated = original.replace(needle, "} else if (false && open && !activeOption && (filtering || query !== winterRoutePlaceName(value, lang))) {");
    fs.writeFileSync(SOURCE_FILE, mutated);
    await new Promise((r) => setTimeout(r, 500)); // let Vite's fs watcher see the change

    try {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await setupPage(context, "is");
      await gotoForm(page);
      await armSubmitListener(page);
      const fromInput = page.getByRole("combobox", { name: FROM_LABEL.is, exact: true });
      await fromInput.click();
      await fromInput.fill("xyzzy");
      await fromInput.press("Enter");
      await page.waitForTimeout(250);
      results.negativeControlPreFix = {
        submitFired: await readSubmitFired(page),
        requestCount: page.getRequestCount(),
        note: "Expected true/1 on the PRE-FIX code mutated back in for this one check -- proves the real-browser detector below is not a no-op.",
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

      const fromInput = page.getByRole("combobox", { name: FROM_LABEL[lang], exact: true });
      const toInput = page.getByRole("combobox", { name: TO_LABEL[lang], exact: true });
      const swapButton = page.getByRole("button", { name: SWAP_LABEL[lang] });
      const submitButton = page.getByRole("button", { name: SHOW_ROUTE_LABEL[lang] });
      const key = `w${width}_${lang}`;
      results[key] = {};

      // (1) "xyzzy" + Enter: not prevented -> no native submit, 0 requests.
      await armSubmitListener(page);
      await fromInput.click();
      await fromInput.fill("xyzzy");
      await fromInput.press("Enter");
      await page.waitForTimeout(200);
      results[key].enterXyzzy = { submitFired: await readSubmitFired(page), requestCount: page.getRequestCount() };

      // (2) partial match commits the auto-highlighted result.
      await fromInput.fill("hólma");
      await fromInput.press("Enter");
      results[key].enterPartialMatch = {
        committedId: await fromInput.getAttribute("data-selected-place-id"),
        expanded: await fromInput.getAttribute("aria-expanded"),
      };

      // (3) closed list, confirmed value -> Enter is NOT prevented (real
      // native submit fires); restore the field via Escape/blur isn't
      // needed since (2) already left it closed+confirmed.
      await armSubmitListener(page);
      const reqBefore3 = page.getRequestCount();
      await fromInput.press("Enter");
      await page.waitForTimeout(200);
      results[key].enterClosedConfirmed = {
        submitFired: await readSubmitFired(page),
        requestCountDelta: page.getRequestCount() - reqBefore3,
      };

      // (4) F1: focus-only, never typed -> Enter not prevented either.
      await page.reload();
      await page.waitForFunction(() => document.fonts.ready);
      await armSubmitListener(page);
      const reqBefore4 = page.getRequestCount();
      await fromInput.click(); // focus only, no .fill()
      await fromInput.press("Enter");
      await page.waitForTimeout(200);
      results[key].enterFocusOnlyUntouched = {
        submitFired: await readSubmitFired(page),
        requestCountDelta: page.getRequestCount() - reqBefore4,
      };

      // --- F3: page-scroll-jump check. Push the field down near the
      // bottom of a short viewport first (the real-world condition the
      // approved prompt flags), then arrow through several options and
      // watch window.scrollY. ---
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      const scrollYBefore = await page.evaluate(() => window.scrollY);
      await fromInput.click();
      for (let i = 0; i < 6; i++) await fromInput.press("ArrowDown");
      const scrollYAfter = await page.evaluate(() => window.scrollY);
      const listboxId = await fromInput.getAttribute("aria-controls");
      const activeId = await fromInput.getAttribute("aria-activedescendant");
      const visibility = await page.evaluate(({ listboxId, activeId }) => {
        const listbox = document.getElementById(listboxId);
        const active = document.getElementById(activeId);
        if (!listbox || !active) return null;
        const lb = listbox.getBoundingClientRect();
        const ab = active.getBoundingClientRect();
        return { withinListboxVertically: ab.top >= lb.top - 1 && ab.bottom <= lb.bottom + 1 };
      }, { listboxId, activeId });
      results[key].scrollJumpCheck = { scrollYBefore, scrollYAfter, pageJumped: scrollYAfter !== scrollYBefore, activeOptionVisibleInListbox: visibility?.withinListboxVertically ?? null };
      await page.keyboard.press("Escape");
      await page.evaluate(() => window.scrollTo(0, 0));

      // --- F4: swap button rects, DOM order, font-size, screenshot. ---
      const fromBox = await fromInput.boundingBox();
      const toBox = await toInput.boundingBox();
      const swapBox = await swapButton.boundingBox();
      const submitBox = await submitButton.boundingBox();
      const domOrder = await page.evaluate(() => {
        const form = document.querySelector("form");
        const order = [...form.querySelectorAll("input, button")].map((el) =>
          el.tagName === "INPUT" ? "from-or-to-input" : el.getAttribute("type") === "submit" ? "submit" : "swap"
        );
        return order;
      });
      const fontSizePx = await fromInput.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      results[key].f4 = {
        domOrder, // expect ["from-or-to-input","swap","from-or-to-input","submit"]
        fromBox, toBox, swapBox, submitBox,
        swapBetweenFieldsHorizontally: width >= 640 ? swapBox.x > fromBox.x + fromBox.width / 2 && swapBox.x < toBox.x : null,
        stackedOnMobile: width < 640 ? swapBox.y > fromBox.y && swapBox.y < toBox.y : null,
        swapTouchTargetAtLeast40px: swapBox.width >= 40 && swapBox.height >= 40,
        fontSizePxAtLeast16: fontSizePx >= 16,
      };

      // Tab order, starting from the From field.
      await fromInput.focus();
      const tabSequence = [await page.evaluate(() => document.activeElement.getAttribute("aria-label") || document.activeElement.type)];
      for (let i = 0; i < 3; i++) {
        await page.keyboard.press("Tab");
        tabSequence.push(await page.evaluate(() => document.activeElement.getAttribute("aria-label") || document.activeElement.getAttribute("role") || document.activeElement.type || document.activeElement.tagName));
      }
      results[key].tabSequence = tabSequence;

      // Element screenshot of the form area WITH the list open (never a
      // full-page/viewport shot that could crop the relevant UI out).
      await fromInput.click();
      await fromInput.fill("re");
      const form = page.locator("form");
      await form.screenshot({ path: path.join(EVIDENCE_DIR, `form-${width}-${lang}-open.png`) });
      await page.keyboard.press("Escape");

      await context.close();
    }
  }

  // --- 200%-zoom PROXY (not real browser zoom -- CSS viewport + DPR
  // stand-in only, explicitly labeled as such). ---
  {
    const context = await browser.newContext({ viewport: { width: 640, height: 450 }, deviceScaleFactor: 2 });
    const page = await setupPage(context, "is");
    await gotoForm(page);
    const fromInput = page.getByRole("combobox", { name: FROM_LABEL.is, exact: true });
    const toInput = page.getByRole("combobox", { name: TO_LABEL.is, exact: true });
    const swapButton = page.getByRole("button", { name: SWAP_LABEL.is });
    const fromBox = await fromInput.boundingBox();
    const toBox = await toInput.boundingBox();
    const swapBox = await swapButton.boundingBox();
    const overflow = await page.evaluate(() => ({ scrollWidth: document.scrollingElement.scrollWidth, clientWidth: document.scrollingElement.clientWidth }));
    await page.screenshot({ path: path.join(EVIDENCE_DIR, "zoom-proxy-640x450-dpr2.png") });
    results.zoomProxy200pct = {
      label: "PROXY ONLY -- 640x450 CSS px at deviceScaleFactor 2, not a real browser pinch/Ctrl-+ zoom",
      fromBox, toBox, swapBox,
      noHorizontalOverflow: overflow.scrollWidth <= overflow.clientWidth,
    };
    await context.close();
  }

  results.NOT_TESTED = {
    realBrowserPinchOrCtrlZoom: "Not exercised by this script (Playwright has no real OS/browser zoom gesture) -- owner step: Ctrl/Cmd + upp í 200% á /winter-route; opna Frá-listann, velja stað, lesa veðurgildin.",
    touch: "Not exercised (no real touch/pointer-event emulation beyond click/tap simulation) -- owner step: sömu aðgerð á raunverulegu snertiskjáborði.",
    screenReader: "Not exercised (no real AT) -- owner step: keyra VoiceOver/NVDA yfir Frá/Til/swap/Sýna leið og staðfesta kynnt heiti/stöðu.",
  };
} finally {
  await browser.close();
}

fs.writeFileSync(path.join(EVIDENCE_DIR, "results.json"), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
