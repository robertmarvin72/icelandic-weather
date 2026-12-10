// #509 v2 -- real-browser proof for the V1 fix (Jonesy result-review):
// selectArmedRef must arm ONLY when a mousedown on the input itself
// caused the focus, never for Tab/label-click/programmatic el.focus().
// Keeps the previous nine v1 checks green (see ../browser/README.md --
// that evidence is left untouched) and adds the four new regression
// scenarios the result-review asked for: Shift+Tab -> one click,
// label-click -> one click, el.focus() -> one click, and a touch-context
// el.focus() -> one tap. In every added case the caret must move on the
// FIRST click/tap (not require a second one).
import { chromium } from "@playwright/test";
import path from "node:path";

const BASE = "http://localhost:5184";
const OUT = path.resolve(import.meta.dirname);

const results = [];
let current = "";
function check(name, pass, detail = "") {
  results.push({ scenario: current, check: name, pass: !!pass, detail: String(detail) });
  console.log(`${pass ? "PASS" : "FAIL"} [${current}] ${name}${detail ? ` — ${detail}` : ""}`);
}

async function openPage(browser, { width, height, lang, hasTouch = false }) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch });
  await context.addInitScript((l) => {
    try { window.localStorage.setItem("lang", JSON.stringify(l)); } catch {}
  }, lang);
  const page = await context.newPage();
  page.on("pageerror", (e) => console.log(`[pageerror] ${e.message}`));
  await page.goto(`${BASE}/winter-route`);
  return { context, page };
}

async function selectionOf(page, inputId) {
  return page.$eval(`#${inputId}`, (el) => ({ start: el.selectionStart, end: el.selectionEnd, value: el.value }));
}

function movedCaret(sel) {
  return sel.start !== 0 || sel.end !== sel.value.length;
}

async function run() {
  const browser = await chromium.launch();

  // --- previous v1 checks, kept green on the fixed code ---

  current = "v1-retained/1280-is-mouse-click";
  {
    const { context, page } = await openPage(browser, { width: 1280, height: 900, lang: "is" });
    const from = page.locator("#winter-route-from-input");
    await from.click();
    const afterFirstClick = await selectionOf(page, "winter-route-from-input");
    check("first click selects the entire name", afterFirstClick.start === 0 && afterFirstClick.end === afterFirstClick.value.length, JSON.stringify(afterFirstClick));

    await page.keyboard.type("Sel");
    const afterTypeValue = await from.inputValue();
    check("typing immediately after click overwrites the full name", afterTypeValue === "Sel", afterTypeValue);

    await page.keyboard.press("Escape");
    const afterEscape = await from.inputValue();
    check("Escape reverts to the confirmed name", afterEscape === "Reykjavík (Rauðavatn)", afterEscape);

    const box = await from.boundingBox();
    await page.mouse.click(box.x + 10, box.y + box.height / 2);
    const afterSecondClick = await selectionOf(page, "winter-route-from-input");
    check("a later same-session click moves the caret instead of re-selecting the whole name", movedCaret(afterSecondClick), JSON.stringify(afterSecondClick));

    await page.locator("#winter-route-to-input").click();
    await from.click();
    const afterRefocus = await selectionOf(page, "winter-route-from-input");
    check("blur + refocus starts a new session and re-selects the whole name", afterRefocus.start === 0 && afterRefocus.end === afterRefocus.value.length, JSON.stringify(afterRefocus));

    await context.close();
  }

  current = "v1-retained/1280-is-tab-focus";
  {
    const { context, page } = await openPage(browser, { width: 1280, height: 900, lang: "is" });
    await page.getByRole("button", { name: /⇄|víxla|swap/i }).focus();
    await page.keyboard.press("Shift+Tab");
    const active = await page.evaluate(() => document.activeElement.id);
    check("Shift+Tab from the swap button lands on the From field", active === "winter-route-from-input", active);
    const sel = await selectionOf(page, "winter-route-from-input");
    check("Shift+Tab focus selects the entire name", sel.start === 0 && sel.end === sel.value.length, JSON.stringify(sel));
    await context.close();
  }

  current = "v1-retained/360-en-touch-tap";
  {
    const { context, page } = await openPage(browser, { width: 360, height: 740, lang: "en", hasTouch: true });
    const from = page.locator("#winter-route-from-input");
    await from.tap();
    const afterTap = await selectionOf(page, "winter-route-from-input");
    check("tap selects the entire name (EN default)", afterTap.start === 0 && afterTap.end === afterTap.value.length, JSON.stringify(afterTap));

    await page.keyboard.type("Is");
    const afterTypeValue = await from.inputValue();
    check("typing immediately after tap overwrites the full name", afterTypeValue === "Is", afterTypeValue);
    await context.close();
  }

  // --- new v2 regression scenarios (the V1 bug) ---

  current = "v2-new/shift-tab-then-one-click";
  {
    const { context, page } = await openPage(browser, { width: 1280, height: 900, lang: "is" });
    const from = page.locator("#winter-route-from-input");
    await page.getByRole("button", { name: /⇄|víxla|swap/i }).focus();
    await page.keyboard.press("Shift+Tab");
    const afterTab = await selectionOf(page, "winter-route-from-input");
    check("Shift+Tab still selects the whole name", afterTab.start === 0 && afterTab.end === afterTab.value.length, JSON.stringify(afterTab));

    const box = await from.boundingBox();
    await page.mouse.click(box.x + 40, box.y + box.height / 2);
    const afterOneClick = await selectionOf(page, "winter-route-from-input");
    check("ONE click after Shift+Tab moves the caret (not swallowed -- the V1 bug)", movedCaret(afterOneClick), JSON.stringify(afterOneClick));
    await context.close();
  }

  current = "v2-new/label-click-then-one-click";
  {
    const { context, page } = await openPage(browser, { width: 1280, height: 900, lang: "is" });
    const from = page.locator("#winter-route-from-input");
    await page.getByText(translations_is_winterRouteFromLabel(), { exact: true }).click();
    const afterLabelClick = await selectionOf(page, "winter-route-from-input");
    check("clicking the <label> focuses the input and selects the whole name", afterLabelClick.start === 0 && afterLabelClick.end === afterLabelClick.value.length, JSON.stringify(afterLabelClick));

    const box = await from.boundingBox();
    await page.mouse.click(box.x + 30, box.y + box.height / 2);
    const afterOneClick = await selectionOf(page, "winter-route-from-input");
    check("ONE click after a label-click focus moves the caret (not swallowed)", movedCaret(afterOneClick), JSON.stringify(afterOneClick));
    await context.close();
  }

  current = "v2-new/programmatic-focus-then-one-click";
  {
    const { context, page } = await openPage(browser, { width: 1280, height: 900, lang: "is" });
    const from = page.locator("#winter-route-from-input");
    await page.evaluate(() => document.getElementById("winter-route-from-input").focus());
    const afterProgFocus = await selectionOf(page, "winter-route-from-input");
    check("el.focus() selects the whole name", afterProgFocus.start === 0 && afterProgFocus.end === afterProgFocus.value.length, JSON.stringify(afterProgFocus));

    const box = await from.boundingBox();
    await page.mouse.click(box.x + 50, box.y + box.height / 2);
    const afterOneClick = await selectionOf(page, "winter-route-from-input");
    check("ONE click after el.focus() moves the caret (not swallowed)", movedCaret(afterOneClick), JSON.stringify(afterOneClick));
    await context.close();
  }

  current = "v2-new/touch-programmatic-focus-then-one-tap";
  {
    const { context, page } = await openPage(browser, { width: 360, height: 740, lang: "en", hasTouch: true });
    const from = page.locator("#winter-route-from-input");
    await page.evaluate(() => document.getElementById("winter-route-from-input").focus());
    const afterProgFocus = await selectionOf(page, "winter-route-from-input");
    check("el.focus() (touch context) selects the whole name", afterProgFocus.start === 0 && afterProgFocus.end === afterProgFocus.value.length, JSON.stringify(afterProgFocus));

    // Headless Chromium's synthetic tap does not actually reposition a
    // text caret by coordinate -- confirmed against a bare native
    // <input> with NO app code at all (evidence/browser-v2/
    // debug-plain-input.mjs: a tap at a specific x never moved an
    // already-full selection there either), so asserting a caret-position
    // change here would be testing the harness, not this component. What
    // IS environment-independent: the tap's own real synthetic mouseup
    // (locator.tap() genuinely dispatches touchstart -> touchend ->
    // mousedown -> mouseup -> click, confirmed via instrumented listeners
    // in debug-touch.mjs) must NOT be defaultPrevented, because this
    // focus had no mousedown of its own to arm the guard.
    const mouseUpPromise = page.evaluate(() => new Promise((resolve) => {
      document.getElementById("winter-route-from-input").addEventListener("mouseup", (e) => resolve(e.defaultPrevented), { once: true });
    }));
    await from.tap();
    const defaultPrevented = await mouseUpPromise;
    check("the tap's own synthetic mouseup is not defaultPrevented (this focus had no mousedown of its own)", defaultPrevented === false, String(defaultPrevented));
    await context.close();
  }

  await browser.close();

  const allPass = results.every((r) => r.pass);
  console.log(`\n${results.filter((r) => r.pass).length}/${results.length} checks passed.`);
  if (!allPass) process.exitCode = 1;
}

function translations_is_winterRouteFromLabel() {
  // Kept local/hardcoded deliberately -- this script has no import access
  // to src/i18n from docs/ai/tasks/*, and the label text itself is not
  // what's under test (the real app always renders this exact Icelandic
  // default-language string on first load).
  return "Frá";
}

run();
