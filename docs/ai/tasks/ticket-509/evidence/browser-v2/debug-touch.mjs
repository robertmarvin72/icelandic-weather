import { chromium } from "@playwright/test";

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true });
await context.addInitScript(() => { try { window.localStorage.setItem("lang", JSON.stringify("en")); } catch {} });
const page = await context.newPage();
page.on("console", (m) => console.log("[console]", m.text()));
await page.goto("http://localhost:5184/winter-route");
const from = page.locator("#winter-route-from-input");

// instrument event order
await page.evaluate(() => {
  const el = document.getElementById("winter-route-from-input");
  for (const ev of ["touchstart", "touchend", "mousedown", "mouseup", "click", "focus"]) {
    el.addEventListener(ev, () => console.log("EVT", ev), true);
  }
});

await page.evaluate(() => document.getElementById("winter-route-from-input").focus());
console.log("after programmatic focus:", await page.$eval("#winter-route-from-input", (el) => [el.selectionStart, el.selectionEnd]));

console.log("--- now locator.tap() ---");
await from.tap();
console.log("after locator.tap():", await page.$eval("#winter-route-from-input", (el) => [el.selectionStart, el.selectionEnd]));

await browser.close();
