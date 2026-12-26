import { test, expect } from "@playwright/test";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TILE_FIXTURE_PATH = path.join(__dirname, "fixtures", "tile-256.png");

// Ticket #470 — bounded accessibility/keyboard/focus/contrast check for the
// homepage's shared header controls: PageHeader (Header/ServiceNav/Brand)
// and Toolbar (CampsitePicker, use-my-location, settings disclosure with
// its language/units/theme controls). Real app, real Chromium, same-origin
// APIs/tiles/geolocation stubbed (C5) — no live network egress, no real
// coordinates in this file.

const SITE = { id: "site-a", name: "Alpha Camp", lat: 64.1, lon: -21.9 };
const CAMPSITES_STUB = { ok: true, tier: "free", campsites: [SITE] };
const ME_STUB_FREE = { ok: true, user: null, subscription: null, entitlements: { pro: false, proUntil: null } };
const ME_STUB_PRO = {
  ok: true,
  user: { email: "pro@example.com" },
  subscription: { status: "active", plan: "yearly" },
  entitlements: { pro: true, proUntil: "2099-01-01T00:00:00.000Z" },
};

function todayISO() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}
function dailyDates(n = 7) {
  const start = todayISO();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() + i);
    return d.toISOString().slice(0, 10);
  });
}
function forecastPayload() {
  const time = dailyDates(7);
  return {
    daily: {
      time,
      temperature_2m_max: time.map(() => 10),
      temperature_2m_min: time.map(() => 5),
      precipitation_sum: time.map(() => 0),
      windspeed_10m_max: [6, 7, 5, 8, 6, 7, 6],
      windgusts_10m_max: [9, 10, 8, 11, 9, 10, 9],
      winddirection_10m_dominant: [220, 225, 215, 230, 220, 225, 220],
      weathercode: time.map(() => 1),
    },
    hourly: { time: [], weathercode: [], temperature_2m: [], windspeed_10m: [], windgusts_10m: [], precipitation: [], precipitation_probability: [] },
  };
}

async function stubApis(page, { me }, unexpectedRequests) {
  const tileBuffer = await import("fs").then((fs) => fs.promises.readFile(TILE_FIXTURE_PATH));
  await page.route("**/api/**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await page.route("**/api/me**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(me) }));
  await page.route("**/api/campsites**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(CAMPSITES_STUB) }));
  await page.route("**/api/forecast**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(forecastPayload()) }));
  await page.route(/[abc]\.tile\.openstreetmap\.org/, (route) => route.fulfill({ status: 200, contentType: "image/png", body: tileBuffer }));
  await page.route("**/google-analytics.com/**", (route) => route.abort());
  await page.route("**/googletagmanager.com/**", (route) => route.abort());
  await page.route("**/analytics.google.com/**", (route) => route.abort());
  await page.route("**/fonts.googleapis.com/**", (route) => route.abort());
  await page.route("**/fonts.gstatic.com/**", (route) => route.abort());
  await page.route("**/va.vercel-scripts.com/**", (route) => route.abort());
  await page.route("**/vitals.vercel-insights.com/**", (route) => route.abort());
  await page.route("**/*.sentry.io/**", (route) => route.abort());

  page.on("request", (request) => {
    const url = request.url();
    if (url.startsWith("http://localhost") || url.startsWith("https://localhost")) return;
    if (/[abc]\.tile\.openstreetmap\.org/.test(url)) return;
    if (/google-analytics\.com|googletagmanager\.com|analytics\.google\.com/.test(url)) return;
    if (/fonts\.googleapis\.com|fonts\.gstatic\.com|va\.vercel-scripts\.com|vitals\.vercel-insights\.com/.test(url)) return;
    if (/\.sentry\.io/.test(url)) return;
    unexpectedRequests.push(url);
  });
}

async function primeStorage(page, { lang, theme = "light" }) {
  await page.addInitScript(({ langValue, themeValue }) => {
    window.localStorage.setItem("lang", JSON.stringify(langValue));
    window.localStorage.setItem("theme", JSON.stringify(themeValue));
    window.localStorage.setItem("lastSite", JSON.stringify("site-a"));
  }, { langValue: lang, themeValue: theme });
}

// C5: geolocation is stubbed, never real — no coordinates in this file beyond
// the synthetic fixture SITE above, and the callback always reports denial
// so no native permission dialog can block the test.
async function stubGeolocation(page) {
  await page.addInitScript(() => {
    window.navigator.geolocation = {
      getCurrentPosition: (_success, error) => {
        if (error) error({ code: 1, message: "stubbed: denied" });
      },
    };
  });
}

async function dismissPwaToastIfPresent(page) {
  const later = page.getByRole("button", { name: /^(Later|Síðar)$/ }).first();
  await later.click({ timeout: 1500 }).catch(() => {});
}

// Correction (v2, C1): a real January date satisfies BOTH the hero-variant
// window (UTC Sept-March) and the browser-local winter-hint/badge window
// (Oct-April), so the whole spec — not just a badge-specific test — reaches
// a consistent "Explore the weather" hero CTA and a rendered winter badge.
// setFixedTime (not clock.install) keeps real timers running, so
// waitForTimeout-based settle waits and CSS transitions still behave
// normally. Must be called before page.goto.
const WINTER_FIXED_TIME = "2026-01-15T12:00:00Z";
async function pinWinterClock(page) {
  await page.clock.setFixedTime(new Date(WINTER_FIXED_TIME));
}

// WCAG relative-luminance contrast, with an OKLab/OKLCH -> sRGB conversion
// since this Chromium build returns getComputedStyle colors in oklch()/
// oklab() notation for Tailwind v4's authored colors (confirmed by probing
// canvas 2D fillStyle, which echoes oklch() back unchanged rather than
// normalizing it — so a plain rgb()-only parser would silently read many
// of this app's real colors as transparent black).
const CONTRAST_SCRIPT = `
function oklabToSrgb(L, a, b) {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ ** 3, m = m_ ** 3, s = s_ ** 3;
  const rLin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
  const enc = (c) => { const cc = Math.min(Math.max(c, 0), 1); return cc <= 0.0031308 ? 12.92 * cc : 1.055 * Math.pow(cc, 1 / 2.4) - 0.055; };
  return [enc(rLin) * 255, enc(gLin) * 255, enc(bLin) * 255];
}
function parseColor(str) {
  if (!str || str === 'transparent') return [0,0,0,0];
  let m = str.match(/^rgba?\\(([^)]+)\\)$/);
  if (m) { const p = m[1].split(',').map(parseFloat); return [p[0],p[1],p[2], p[3]===undefined?1:p[3]]; }
  m = str.match(/^oklch\\(([^)]+)\\)$/);
  if (m) {
    const [main, alphaPart] = m[1].split('/');
    const [L,C,H] = main.trim().split(/\\s+/).map(parseFloat);
    const a = alphaPart !== undefined ? parseFloat(alphaPart) : 1;
    const hRad = (H||0) * Math.PI/180;
    const [r,g,b] = oklabToSrgb(L, C*Math.cos(hRad), C*Math.sin(hRad));
    return [r,g,b,a];
  }
  m = str.match(/^oklab\\(([^)]+)\\)$/);
  if (m) {
    const [main, alphaPart] = m[1].split('/');
    const [L,A,B] = main.trim().split(/\\s+/).map(parseFloat);
    const a = alphaPart !== undefined ? parseFloat(alphaPart) : 1;
    const [r,g,b] = oklabToSrgb(L, A, B);
    return [r,g,b,a];
  }
  return [0,0,0,0];
}
function compositeOver(fg, bg) {
  const [fr,fgc,fb,fa] = fg, [br,bgc,bb,ba] = bg;
  const outA = fa + ba*(1-fa);
  if (outA === 0) return [255,255,255,0];
  return [(fr*fa+br*ba*(1-fa))/outA,(fgc*fa+bgc*ba*(1-fa))/outA,(fb*fa+bb*ba*(1-fa))/outA,outA];
}
function luminance([r,g,b]) {
  const f = (c) => { const s=c/255; return s<=0.03928 ? s/12.92 : Math.pow((s+0.055)/1.055,2.4); };
  return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b);
}
function ratio(l1,l2) { const [a,b] = l1>l2?[l1,l2]:[l2,l1]; return (a+0.05)/(b+0.05); }
function effectiveBg(el) {
  let node = el; const stack = [];
  while (node) { stack.push(parseColor(getComputedStyle(node).backgroundColor)); node = node.parentElement; }
  let result = [255,255,255,1];
  for (let i = stack.length - 1; i >= 0; i--) result = compositeOver(stack[i], result);
  return result;
}
window.__a11yMeasure = function(el) {
  const cs = getComputedStyle(el);
  const fg = parseColor(cs.color);
  const bg = effectiveBg(el);
  const fgOverBg = compositeOver(fg, bg);
  return {
    contrast: Math.round(ratio(luminance(fgOverBg), luminance(bg)) * 100) / 100,
    outlineStyle: cs.outlineStyle,
    boxShadow: cs.boxShadow,
    focusVisible: el.matches(':focus-visible'),
  };
};
window.__parseColor = parseColor;
window.__compositeOver = compositeOver;
window.__luminance = luminance;
window.__ratio = ratio;
window.__effectiveBg = effectiveBg;
// Correction (v2, R2): the settled .focus-ring box-shadow's ring layer is
// an oklab(...) function with nonzero spread (the other box-shadow layers
// from shadow-sm etc. have zero spread), composited against the real
// surface behind the control (not the bare page background).
window.__measureRingContrast = function(el) {
  const cs = getComputedStyle(el);
  const layers = cs.boxShadow.split(/,(?![^(]*\\))/).map((s) => s.trim());
  const ringLayer = layers.find((l) => /^oklab\\(/.test(l) && !/\\s0px 0px 0px 0px$/.test(l));
  if (!ringLayer) return { boxShadow: cs.boxShadow, ringLayer: null };
  const colorMatch = ringLayer.match(/^(oklab\\([^)]+\\))/);
  const ringColor = parseColor(colorMatch[1]);
  const panel = el.closest(".backdrop-blur-sm, #toolbar-settings-panel") || el.parentElement;
  const panelBg = effectiveBg(panel);
  const composited = compositeOver(ringColor, panelBg);
  return {
    boxShadow: cs.boxShadow,
    ringLayer,
    panelBg: panelBg.map((n) => Math.round(n * 100) / 100),
    contrastVsPanel: Math.round(ratio(luminance(composited), luminance(panelBg)) * 100) / 100,
  };
};
`;

async function measureFocused(page) {
  return page.evaluate(() => {
    const el = document.activeElement;
    const measure = window.__a11yMeasure(el);
    return { tag: el.tagName, text: (el.textContent || "").trim().slice(0, 40), ...measure };
  });
}

// The "smooth"/transition-all utility animates box-shadow (the ring) over
// 200ms; sampling sooner reads a mid-transition value, not the real settled
// state a human would actually see.
async function tabAndSettle(page) {
  await page.keyboard.press("Tab");
  await page.waitForTimeout(260);
}

test.describe("Shared header controls accessibility — Ticket #470", () => {
  test("EN desktop light+dark: Brand link and ServiceNav links keep a visible native focus indicator even though they don't use the .focus-ring utility", async ({ page }) => {
    const unexpectedRequests = [];
    await pinWinterClock(page);
    await primeStorage(page, { lang: "en", theme: "light" });
    await stubApis(page, { me: ME_STUB_FREE }, unexpectedRequests);
    await page.addInitScript({ content: CONTRAST_SCRIPT });
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await dismissPwaToastIfPresent(page);

    const brandLink = page.getByRole("link", { name: /Find better weather/ });
    const campsitesLink = page.getByRole("link", { name: "Campsites" });
    for (const [label, loc] of [["brand", brandLink], ["service-nav-campsites", campsitesLink]]) {
      await loc.focus();
      await page.waitForTimeout(260);
      const info = await measureFocused(page);
      expect(info.focusVisible).toBe(true);
      // Neither control sets outline-none, so the browser's own default
      // focus outline (outline-style: auto) remains in effect — confirmed
      // by reading computed style while genuinely keyboard-focused, not
      // merely by the absence of a .focus-ring class.
      expect(info.outlineStyle).toBe("auto");
      await page.screenshot({ path: `docs/ai/tasks/ticket-470/evidence/en-desktop-${label}-focus.png` });
    }

    await page.evaluate(() => document.documentElement.classList.add("dark"));
    await brandLink.focus();
    await page.waitForTimeout(260);
    const darkInfo = await measureFocused(page);
    expect(darkInfo.focusVisible).toBe(true);
    expect(darkInfo.outlineStyle).toBe("auto");

    expect(unexpectedRequests).toEqual([]);
  });

  test("EN desktop light+dark: native Tab sequence reaches picker/location/settings in order, with visible focus and no raw-key leak", async ({ page }) => {
    const unexpectedRequests = [];
    await pinWinterClock(page);
    await primeStorage(page, { lang: "en", theme: "light" });
    await stubApis(page, { me: ME_STUB_FREE }, unexpectedRequests);
    await stubGeolocation(page);
    await page.addInitScript({ content: CONTRAST_SCRIPT });
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await dismissPwaToastIfPresent(page);

    await page.locator("body").evaluate((el) => el.focus());
    const order = [];
    let reachedHeroCta = false;
    for (let i = 0; i < 8; i++) {
      await tabAndSettle(page);
      const info = await measureFocused(page);
      order.push(info.text || info.tag);
      if (/Explore the weather/.test(info.text)) {
        reachedHeroCta = true;
        // Hero CTA: fixed from bg-emerald-600 (measured ~3.67:1) to
        // bg-emerald-700 (measured ~5.37:1) — must clear 4.5:1 now.
        expect(info.contrast).toBeGreaterThanOrEqual(4.5);
      }
    }
    // Correction (v2, C1/N1): this must not be a conditional that silently
    // passes if the CTA is never reached by native Tab (it previously was,
    // since without a pinned clock the CTA's own text varies by real date).
    expect(reachedHeroCta).toBe(true);

    // Correction (v2, R1): the winter BADGE's own text color
    // (text-sky-700/dark:text-sky-400) is distinct from the slate-colored
    // hint line next to it. Pinned to a winter date above so it actually
    // renders. v1's report measured only the hint and wrongly implied the
    // badge was covered by that same PASS.
    const badge = page.getByText("Winter mode");
    await expect(badge).toBeVisible();
    const badgeLocator = badge.locator("xpath=ancestor::div[contains(@title,'Wind and precipitation')][1]");
    const badgeInfo = await badgeLocator.evaluate((el) => window.__a11yMeasure(el));
    expect(badgeInfo.contrast).toBeGreaterThanOrEqual(4.5);

    // Mutation proof (read-only, in-DOM only — no source file touched): the
    // OLD class (text-sky-300, this file's own real pre-fix value per
    // `git show HEAD`) genuinely fails this same assertion, measured live
    // in this same real Chromium page.
    const badgeInfoWithOldClass = await badgeLocator.evaluate((el) => {
      const prev = el.className;
      el.className = prev.replace("text-sky-700", "text-sky-300");
      const measured = window.__a11yMeasure(el);
      el.className = prev; // never persisted; this page is torn down after the test
      return measured;
    });
    expect(badgeInfoWithOldClass.contrast).toBeLessThan(4.5);

    // Picker trigger, location button and settings toggle all appear, in
    // this relative order, within the header's native tab sequence.
    const pickerIdx = order.findIndex((t) => /Alpha Camp|Select campsite/.test(t));
    const locationIdx = order.findIndex((t) => /My location/.test(t));
    const settingsIdx = order.findIndex((t) => /Settings/.test(t));
    expect(pickerIdx).toBeGreaterThanOrEqual(0);
    expect(locationIdx).toBeGreaterThan(pickerIdx);
    expect(settingsIdx).toBeGreaterThan(locationIdx);

    // Correction (v2, R2): picker-trigger ring vs its real backdrop (light).
    const pickerTriggerForRing = page.getByRole("button", { name: /Alpha Camp|Select campsite/ }).first();
    await pickerTriggerForRing.focus();
    await page.waitForTimeout(260);
    const pickerRingLight = await pickerTriggerForRing.evaluate((el) => window.__measureRingContrast(el));
    test.info().annotations.push({
      type: "ring-contrast-picker-light",
      description: `picker trigger ring (light): ${JSON.stringify(pickerRingLight)}`,
    });
    console.log("[ring-contrast] picker trigger (light):", JSON.stringify(pickerRingLight));

    // Open settings via real keyboard (Enter), then confirm the raw-key
    // regression and the localized units/theme names, in both themes.
    await page.locator("body").evaluate((el) => el.focus());
    const settingsToggle = page.getByRole("button", { name: /Settings/ });
    await settingsToggle.focus();
    await page.keyboard.press("Enter");
    await expect(settingsToggle).toHaveAttribute("aria-expanded", "true");

    const langButton = page.getByTitle("Switch language");
    await expect(langButton).toBeVisible();
    await expect(langButton).not.toHaveAttribute("title", "toolbar.toggleLanguage");

    const unitsButton = page.getByRole("button", { name: /°C — Switch to imperial units/ });
    await expect(unitsButton).toBeVisible();
    await expect(unitsButton).toHaveAttribute("title", "Metric units: °C, mm, m/s");

    const themeButton = page.getByRole("button", { name: "Switch to dark mode" });
    await expect(themeButton).toBeVisible();
    await themeButton.focus();
    await page.waitForTimeout(260);
    const themeFocus = await measureFocused(page);
    expect(themeFocus.focusVisible).toBe(true);

    // Correction (v2, R2): re-measure the settled .focus-ring color against
    // its REAL composited backdrop (the toolbar panel / settings panel
    // surface it's actually drawn over), not the page alone. This finding
    // stays OPEN (below 3:1) — reported here, not fixed; no index.css or
    // ring-class change in this correction.
    await unitsButton.focus();
    await page.waitForTimeout(260);
    const settingsRing = await unitsButton.evaluate((el) => window.__measureRingContrast(el));
    test.info().annotations.push({
      type: "ring-contrast-settings-light",
      description: `settings control ring (light): ${JSON.stringify(settingsRing)}`,
    });
    console.log("[ring-contrast] settings control (light):", JSON.stringify(settingsRing));

    await page.screenshot({ path: "docs/ai/tasks/ticket-470/evidence/en-desktop-light-tab-sequence.png" });

    // Switch to dark mode via the REAL toggle button (not localStorage +
    // reload — addInitScript re-fires on every navigation including a
    // reload and would silently re-write theme back to "light" right as the
    // reload happens, making a reload-based approach measure light-mode
    // colors under a dark label without ever failing loudly).
    await themeButton.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("html")).toHaveClass(/dark/);

    const heroCta = page.getByRole("button", { name: /Explore the weather/ });
    await heroCta.focus();
    await page.waitForTimeout(260);
    const heroDark = await measureFocused(page);
    expect(heroDark.contrast).toBeGreaterThanOrEqual(4.5);
    await page.screenshot({ path: "docs/ai/tasks/ticket-470/evidence/en-desktop-dark-hero-cta-focus.png" });

    // Correction (v2, R1): dark text-sky-400 badge already passed in v1's
    // (correct, separate) measurement of ~9.24:1 — re-confirmed here on the
    // same pinned winter date, unchanged (dark shade was not touched).
    const badgeDark = page.getByText("Winter mode");
    await expect(badgeDark).toBeVisible();
    const badgeDarkLocator = badgeDark.locator("xpath=ancestor::div[contains(@title,'Wind and precipitation')][1]");
    const badgeDarkInfo = await badgeDarkLocator.evaluate((el) => window.__a11yMeasure(el));
    expect(badgeDarkInfo.contrast).toBeGreaterThanOrEqual(4.5);

    // Correction (v2, R2): ring-vs-backdrop in dark, same two controls.
    // Settings is still open (toggling theme doesn't close it).
    const pickerTriggerDark = page.getByRole("button", { name: /Alpha Camp|Select campsite/ }).first();
    await pickerTriggerDark.focus();
    await page.waitForTimeout(260);
    const pickerRingDark = await pickerTriggerDark.evaluate((el) => window.__measureRingContrast(el));
    console.log("[ring-contrast] picker trigger (dark):", JSON.stringify(pickerRingDark));
    test.info().annotations.push({
      type: "ring-contrast-picker-dark",
      description: `picker trigger ring (dark): ${JSON.stringify(pickerRingDark)}`,
    });

    await expect(page.locator("#toolbar-settings-panel")).toBeVisible();
    const unitsButtonDark = page.getByRole("button", { name: /°C — Switch to imperial units/ });
    await unitsButtonDark.focus();
    await page.waitForTimeout(260);
    const settingsRingDark = await unitsButtonDark.evaluate((el) => window.__measureRingContrast(el));
    console.log("[ring-contrast] settings control (dark):", JSON.stringify(settingsRingDark));
    test.info().annotations.push({
      type: "ring-contrast-settings-dark",
      description: `settings control ring (dark): ${JSON.stringify(settingsRingDark)}`,
    });

    // Close settings; its own controls must not be reachable while hidden.
    await settingsToggle.focus();
    await page.keyboard.press("Enter");
    await expect(settingsToggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#toolbar-settings-panel")).toHaveCount(0);

    expect(unexpectedRequests).toEqual([]);
  });

  test("EN desktop: picker keyboard Tab/Shift+Tab/Enter/Space/Escape — real selection via Enter, focus returns to trigger, no accidental double-select, non-modal Tab-out is observed not fixed", async ({ page }) => {
    const unexpectedRequests = [];
    await pinWinterClock(page);
    await primeStorage(page, { lang: "en", theme: "light" });
    await stubApis(page, { me: ME_STUB_FREE }, unexpectedRequests);
    await stubGeolocation(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await dismissPwaToastIfPresent(page);

    const trigger = page.getByRole("button", { name: /Select campsite|Alpha Camp/ }).first();
    await trigger.focus();
    await page.keyboard.press("Enter"); // native button activation, not jsdom
    const dialog = page.locator('[role="dialog"]');
    await expect(dialog).toBeVisible();

    const input = dialog.getByRole("textbox", { name: "Search campsites…" });
    await expect(input).toBeFocused(); // autoFocus, unchanged

    // Tab from the input to the one real site row, then select it with
    // Enter (not a click) — exact id, exactly once.
    await page.keyboard.press("Tab");
    const siteButton = page.locator('[role="dialog"] button', { hasText: "Alpha Camp" });
    await expect(siteButton).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused(); // C3: ref-based focus return, confirmed missing before the fix
    await expect(trigger).toContainText("Alpha Camp");

    // Reopen, Escape: dialog closes, focus returns to the trigger.
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    // Reopen, Close button via Enter: same return-focus contract.
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    const closeButton = dialog.getByRole("button", { name: "Close" });
    await closeButton.focus();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    // Non-modal behaviour: Tab out of an open dialog is NOT trapped by this
    // component (observed and reported per C3, not fixed in this lot).
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
    const stillInDialog = await page.evaluate(() => !!document.activeElement.closest('[role="dialog"]'));
    test.info().annotations.push({
      type: "non-modal-tab-out",
      description: `After 4 Tabs from the picker's own input, focus is ${stillInDialog ? "still" : "no longer"} inside the dialog — the open picker has no focus trap by design; reported, not fixed (C3).`,
    });

    expect(unexpectedRequests).toEqual([]);
  });

  test("EN desktop: one real Enter-key activation of the location button (geolocation stubbed, never real coordinates)", async ({ page }) => {
    const unexpectedRequests = [];
    await pinWinterClock(page);
    await primeStorage(page, { lang: "en", theme: "light" });
    await stubApis(page, { me: ME_STUB_FREE }, unexpectedRequests);
    await stubGeolocation(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await dismissPwaToastIfPresent(page);

    const locationButton = page.getByRole("button", { name: "My location" });
    await expect(locationButton).toHaveAttribute("title", "Use my current location");
    await locationButton.focus();
    await page.keyboard.press("Enter");
    // The stub reports denial; the app's own existing geoMsg surfaces it.
    await expect(page.getByText(/Permission denied/i)).toBeVisible({ timeout: 5000 });

    expect(unexpectedRequests).toEqual([]);
  });

  test("IS phone 375 touch: tap picker/settings, localized names, accessibility-tree snapshot, no clipping of named controls", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 800 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await pinWinterClock(page);
    await primeStorage(page, { lang: "is", theme: "light" });
    await stubApis(page, { me: ME_STUB_FREE }, unexpectedRequests);
    await stubGeolocation(page);
    await page.goto("/");
    await dismissPwaToastIfPresent(page);

    const pickerTrigger = page.getByRole("button", { name: /Velja tjaldsvæði|Alpha Camp/ }).first();
    const locationButton = page.getByRole("button", { name: "Staðsetning mín" });
    const settingsToggle = page.getByRole("button", { name: /Stillingar/ });

    for (const control of [pickerTrigger, locationButton, settingsToggle]) {
      await control.scrollIntoViewIfNeeded();
      await expect(control).toBeInViewport();
    }

    // No dangling orphan label.
    await expect(page.locator('label[for="site"]')).toHaveCount(0);

    const headerSnapshotBefore = await page.locator("header").first().ariaSnapshot();
    test.info().annotations.push({ type: "a11y-tree-is-phone-header-before", description: headerSnapshotBefore });

    await pickerTrigger.tap();
    const dialog = page.locator('[role="dialog"]');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: "Leita að tjaldsvæðum…" })).toBeVisible();
    await page.getByRole("button", { name: "Loka" }).tap();
    await expect(dialog).toBeHidden();
    await expect(pickerTrigger).toBeFocused();

    await settingsToggle.tap();
    const unitsButton = page.getByRole("button", { name: /°C — Skipta yfir í breskar einingar/ });
    const themeButton = page.getByRole("button", { name: "Skipta yfir í dökkt þema" });
    await expect(unitsButton).toBeVisible();
    await expect(themeButton).toBeVisible();
    for (const control of [unitsButton, themeButton]) {
      await expect(control).toBeInViewport();
    }

    const headerSnapshotAfter = await page.locator("header").first().ariaSnapshot();
    test.info().annotations.push({ type: "a11y-tree-is-phone-header-settings-open", description: headerSnapshotAfter });

    await page.screenshot({ path: "docs/ai/tasks/ticket-470/evidence/is-phone-settings-open.png" });

    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });

  test("EN desktop: Pro smoke — same shared controls, same localized names, under Pro entitlements", async ({ page }) => {
    const unexpectedRequests = [];
    await pinWinterClock(page);
    await primeStorage(page, { lang: "en", theme: "light" });
    await stubApis(page, { me: ME_STUB_PRO }, unexpectedRequests);
    await stubGeolocation(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await dismissPwaToastIfPresent(page);

    await page.getByRole("button", { name: "Settings" }).click();
    await expect(page.getByRole("button", { name: "My location" })).toHaveAttribute("title", "Use my current location");
    await expect(page.getByRole("button", { name: /°C — Switch to imperial units/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Switch to dark mode" })).toBeVisible();
    await expect(page.getByTitle("Switch language")).toBeVisible();

    expect(unexpectedRequests).toEqual([]);
  });
});
