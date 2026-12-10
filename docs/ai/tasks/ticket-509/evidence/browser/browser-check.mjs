// #509 -- real-browser proof that PlaceField selects the whole displayed
// name on the FIRST focus of a session (mouse/touch/Tab), without
// re-selecting on later clicks/typing within that same session. jsdom
// (see src/pages/WinterRoute.test.jsx, "Ticket #509" describe block)
// already proves the setSelectionRange/preventDefault wiring, but cannot
// prove a REAL click actually repositions the caret at the clicked
// coordinate, or that a real mouseup/touchend sequence is defended
// correctly -- that is what this script drives, against the real dev
// server (no network stubbing needed: the From/To fields render and are
// interactive before any fetch happens).
import { chromium } from "@playwright/test";
import path from "node:path";

const BASE = "http://localhost:5183";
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

async function run() {
  const browser = await chromium.launch();

  // Scenario 1: desktop mouse click selects the whole name; a later click
  // within the same focus session moves the caret instead of re-selecting.
  current = "1280-is-mouse-click";
  {
    const { context, page } = await openPage(browser, { width: 1280, height: 900, lang: "is" });
    const from = page.locator("#winter-route-from-input");
    await from.click();
    const afterFirstClick = await selectionOf(page, "winter-route-from-input");
    check("first click selects the entire name", afterFirstClick.start === 0 && afterFirstClick.end === afterFirstClick.value.length, JSON.stringify(afterFirstClick));

    // Immediate typing must overwrite the whole name, not insert into it.
    await page.keyboard.type("Sel");
    const afterTypeValue = await from.inputValue();
    check("typing immediately after click overwrites the full name", afterTypeValue === "Sel", afterTypeValue);

    // Escape reverts to the confirmed name and keeps focus; a second click
    // in a NEW focus is out of scope here (blur happened via Escape's own
    // revert -- it does not blur), so re-click without an intervening
    // blur must move the caret, not re-select, proving same-session clicks
    // are not fought.
    await page.keyboard.press("Escape");
    const afterEscape = await from.inputValue();
    check("Escape reverts to the confirmed name", afterEscape === "Reykjavík (Rauðavatn)", afterEscape);

    // Click near the start of the text (same focus session, no blur in
    // between) -- must place the caret, not re-select everything.
    const box = await from.boundingBox();
    await page.mouse.click(box.x + 10, box.y + box.height / 2);
    const afterSecondClick = await selectionOf(page, "winter-route-from-input");
    const collapsedOrPartial = afterSecondClick.start !== 0 || afterSecondClick.end !== afterSecondClick.value.length;
    check("a later same-session click moves the caret instead of re-selecting the whole name", collapsedOrPartial, JSON.stringify(afterSecondClick));

    // A brand-new session (blur then refocus) re-arms the full selection.
    await page.locator("#winter-route-to-input").click();
    await from.click();
    const afterRefocus = await selectionOf(page, "winter-route-from-input");
    check("blur + refocus starts a new session and re-selects the whole name", afterRefocus.start === 0 && afterRefocus.end === afterRefocus.value.length, JSON.stringify(afterRefocus));

    await context.close();
  }

  // Scenario 2: Tab focus (keyboard only, no mouse event at all) also
  // selects the whole name. DOM/tab order is From -> swap button -> To
  // (see the F4 comment above the swap button in WinterRoute.jsx), so
  // Shift+Tab from the swap button -- not from "To" -- lands on "From".
  current = "1280-is-tab-focus";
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

  // Scenario 3: 360px EN, touch emulation (tap-to-focus).
  current = "360-en-touch-tap";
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

  await browser.close();

  const allPass = results.every((r) => r.pass);
  console.log(`\n${results.filter((r) => r.pass).length}/${results.length} checks passed.`);
  if (!allPass) process.exitCode = 1;
}

run();
