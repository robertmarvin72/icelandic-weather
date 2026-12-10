import { chromium } from "@playwright/test";

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true });
const page = await context.newPage();
await page.setContent(`<input id="x" value="Reykjavik Raudavatn" style="font-size:16px;width:300px" />`);
await page.evaluate(() => {
  const el = document.getElementById("x");
  el.focus();
  el.setSelectionRange(0, el.value.length);
});
console.log("before tap:", await page.$eval("#x", (el) => [el.selectionStart, el.selectionEnd]));
await page.locator("#x").tap({ position: { x: 40, y: 10 } });
console.log("after tap at x=40:", await page.$eval("#x", (el) => [el.selectionStart, el.selectionEnd]));
await browser.close();
