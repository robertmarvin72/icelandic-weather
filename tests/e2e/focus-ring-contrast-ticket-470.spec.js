import { test, expect } from "@playwright/test";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TILE_FIXTURE_PATH = path.join(__dirname, "fixtures", "tile-256.png");

// Ticket #470 (focus-ring follow-on) — bounded shared-`.focus-ring`-utility
// contrast check and fix. Consumers (confirmed via `rg`): CampsitePicker's
// trigger button, Toolbar's location + settings-panel controls (same
// translucent toolbar panel as the picker trigger), Top5Leaderboard's
// native site-name button, NotFound's "Go back home" link (light only — no
// dark variant on that page), and DevProToggle (dev-only, inspected as a
// consumer, not asserted as production functionality). Real app, real
// Chromium, same-origin API/tile/geolocation stubs — no live network, no
// real coordinates, no secrets.

const SITES = [
  { id: "site-1", name: "Site One", lat: 64.1, lon: -21.9, wind: 2, gust: 2, rain: 0, tmax: 16 },
  { id: "site-2", name: "Site Two", lat: 64.12, lon: -21.85, wind: 2, gust: 2, rain: 0, tmax: 13 },
  { id: "site-3", name: "Site Three", lat: 64.14, lon: -21.8, wind: 2, gust: 2, rain: 0, tmax: 10 },
];
const CAMPSITES_STUB = { ok: true, tier: "free", campsites: SITES.map(({ id, name, lat, lon }) => ({ id, name, lat, lon })) };
const ME_STUB_FREE = { ok: true, user: null, subscription: null, entitlements: { pro: false, proUntil: null } };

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
function forecastPayload({ wind = 5, gust = wind, rain = 0, tmax = 10 } = {}) {
  const time = dailyDates(7);
  const fill = (v) => Array.from({ length: time.length }, () => v);
  return {
    daily: {
      time,
      temperature_2m_max: fill(tmax),
      temperature_2m_min: fill(tmax - 5),
      precipitation_sum: fill(rain),
      windspeed_10m_max: fill(wind),
      windgusts_10m_max: fill(gust),
      winddirection_10m_dominant: fill(180),
      weathercode: fill(1),
    },
    hourly: { time: [], weathercode: [], temperature_2m: [], windspeed_10m: [], windgusts_10m: [], precipitation: [], precipitation_probability: [] },
  };
}
function closeTo(a, b, eps = 0.01) {
  return Math.abs(a - b) < eps;
}

async function stubApis(page, unexpectedRequests) {
  const tileBuffer = await import("fs").then((fs) => fs.promises.readFile(TILE_FIXTURE_PATH));
  await page.route("**/api/**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await page.route("**/api/me**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(ME_STUB_FREE) }));
  await page.route("**/api/campsites**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(CAMPSITES_STUB) }));
  await page.route("**/api/forecast**", (route) => {
    const url = new URL(route.request().url());
    const lat = Number(url.searchParams.get("latitude"));
    const lon = Number(url.searchParams.get("longitude"));
    const site = SITES.find((s) => closeTo(lat, s.lat) && closeTo(lon, s.lon));
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(forecastPayload(site)) });
  });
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

async function stubGeolocation(page) {
  await page.addInitScript(() => {
    window.navigator.geolocation = {
      getCurrentPosition: (_success, error) => { if (error) error({ code: 1, message: "stubbed: denied" }); },
    };
  });
}
async function primeStorage(page, { lang = "en", theme = "light", siteId = null } = {}) {
  await page.addInitScript(({ l, t, s }) => {
    window.localStorage.setItem("lang", JSON.stringify(l));
    window.localStorage.setItem("theme", JSON.stringify(t));
    if (s) window.localStorage.setItem("lastSite", JSON.stringify(s));
  }, { l: lang, t: theme, s: siteId });
}
async function dismissPwaToastIfPresent(page) {
  const later = page.getByRole("button", { name: /^(Later|Síðar)$/ }).first();
  await later.click({ timeout: 1500 }).catch(() => {});
}

// Geometry-based ring/offset layer detection with fail-loud color parsing
// (C2): identifies layers by their x/y/blur/spread geometry, not by color
// function, so an opaque sky-600 ring (serialized as oklch(...), same as a
// translucent color-mix would have been) is found reliably either way.
// Measures against the PARENT's composited background (C1/C3) — the ring
// sits outside the focused element's own border box, over whatever is
// actually behind/around it, never the element's own (possibly opaque)
// background.
function installRingHelpers(page) {
  return page.addInitScript(() => {
    function oklabToSrgb(L, a, b) {
      const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
      const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
      const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
      const l = Math.pow(l_, 3), m = Math.pow(m_, 3), s = Math.pow(s_, 3);
      const rLin = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
      const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
      const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
      const enc = (c) => { const cc = Math.min(Math.max(c, 0), 1); return cc <= 0.0031308 ? 12.92 * cc : 1.055 * Math.pow(cc, 1 / 2.4) - 0.055; };
      return [enc(rLin) * 255, enc(gLin) * 255, enc(bLin) * 255];
    }
    function parseColor(str) {
      if (!str) throw new Error("parseColor: empty color string");
      if (str === "transparent") return [0, 0, 0, 0];
      let m = str.match(/^rgba?\(([^)]+)\)$/);
      if (m) {
        const p = m[1].split(",").map(parseFloat);
        return [p[0], p[1], p[2], p[3] === undefined ? 1 : p[3]];
      }
      m = str.match(/^oklch\(([^)]+)\)$/);
      if (m) {
        const parts = m[1].split("/");
        const nums = parts[0].trim().split(/\s+/).map(parseFloat);
        const a = parts[1] !== undefined ? parseFloat(parts[1]) : 1;
        const hRad = (nums[2] || 0) * Math.PI / 180;
        const rgb = oklabToSrgb(nums[0], nums[1] * Math.cos(hRad), nums[1] * Math.sin(hRad));
        return [rgb[0], rgb[1], rgb[2], a];
      }
      m = str.match(/^oklab\(([^)]+)\)$/);
      if (m) {
        const parts = m[1].split("/");
        const nums = parts[0].trim().split(/\s+/).map(parseFloat);
        const a = parts[1] !== undefined ? parseFloat(parts[1]) : 1;
        const rgb = oklabToSrgb(nums[0], nums[1], nums[2]);
        return [rgb[0], rgb[1], rgb[2], a];
      }
      m = str.match(/^color\(([^)]+)\)$/);
      if (m) {
        const parts = m[1].trim().split(/\s+/);
        const space = parts[0];
        const nums = [];
        let alpha = 1;
        for (let i = 1; i < parts.length; i++) {
          if (parts[i] === "/") { alpha = parseFloat(parts[i + 1]); break; }
          nums.push(parseFloat(parts[i]));
        }
        if (space === "srgb" || space === "srgb-linear") return [nums[0] * 255, nums[1] * 255, nums[2] * 255, alpha];
        throw new Error("parseColor: unsupported color() space: " + space);
      }
      throw new Error("parseColor: unparsed color string: " + str);
    }
    function compositeOver(fg, bg) {
      const fr = fg[0], fgc = fg[1], fb = fg[2], fa = fg[3];
      const br = bg[0], bgc = bg[1], bb = bg[2], ba = bg[3];
      const outA = fa + ba * (1 - fa);
      if (outA === 0) return [255, 255, 255, 0];
      return [
        (fr * fa + br * ba * (1 - fa)) / outA,
        (fgc * fa + bgc * ba * (1 - fa)) / outA,
        (fb * fa + bb * ba * (1 - fa)) / outA,
        outA,
      ];
    }
    function luminance(rgb) {
      const f = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
    }
    function ratio(l1, l2) {
      const hi = l1 > l2 ? l1 : l2, lo = l1 > l2 ? l2 : l1;
      return (hi + 0.05) / (lo + 0.05);
    }
    function effectiveBg(el) {
      let node = el;
      const stack = [];
      while (node) { stack.push(parseColor(getComputedStyle(node).backgroundColor)); node = node.parentElement; }
      let result = [255, 255, 255, 1];
      for (let i = stack.length - 1; i >= 0; i--) result = compositeOver(stack[i], result);
      return result;
    }
    function splitBoxShadowLayers(boxShadow) {
      if (!boxShadow || boxShadow === "none") return [];
      const layers = [];
      let depth = 0, start = 0;
      for (let i = 0; i < boxShadow.length; i++) {
        const c = boxShadow[i];
        if (c === "(") depth++;
        else if (c === ")") depth--;
        else if (c === "," && depth === 0) { layers.push(boxShadow.slice(start, i).trim()); start = i + 1; }
      }
      layers.push(boxShadow.slice(start).trim());
      return layers;
    }
    function parseLayer(layer) {
      const m = layer.match(/^(inset\s+)?(.+?)\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+(-?[\d.]+)px$/);
      if (!m) throw new Error("parseLayer: unparsed box-shadow layer: " + layer);
      return { inset: !!m[1], color: m[2], x: parseFloat(m[3]), y: parseFloat(m[4]), blur: parseFloat(m[5]), spread: parseFloat(m[6]) };
    }
    window.__ringMeasure = function (el) {
      const cs = getComputedStyle(el);
      const layers = splitBoxShadowLayers(cs.boxShadow).map(parseLayer);
      const candidates = layers.filter((l) => !l.inset && l.x === 0 && l.y === 0 && l.blur === 0 && l.spread > 0);
      if (candidates.length === 0) throw new Error("__ringMeasure: no ring/offset candidate layers found in: " + cs.boxShadow);
      candidates.sort((a, b) => a.spread - b.spread);
      const offsetLayer = candidates[0];
      const ringLayer = candidates[candidates.length - 1];
      if (!el.parentElement) throw new Error("__ringMeasure: element has no parent to measure the real outer backdrop against");
      const bg = effectiveBg(el.parentElement);
      const offsetColor = parseColor(offsetLayer.color);
      const ringColor = parseColor(ringLayer.color);
      const ringOverGap = compositeOver(ringColor, offsetColor);
      const ringOverBg = compositeOver(ringColor, bg);
      return {
        boxShadow: cs.boxShadow,
        ringSpread: ringLayer.spread,
        offsetSpread: offsetLayer.spread,
        offsetColor,
        ringColor,
        bg: bg.map((n) => Math.round(n * 100) / 100),
        contrastRingVsGap: Math.round(ratio(luminance(ringOverGap), luminance(offsetColor)) * 100) / 100,
        contrastRingVsBg: Math.round(ratio(luminance(ringOverBg), luminance(bg)) * 100) / 100,
        focusVisible: el.matches(":focus-visible"),
      };
    };
    // Clipping/viewport check (C3): the focused element's box, expanded by
    // the ring's own spread on all sides, must stay inside the viewport and
    // inside every overflow-clipping ancestor (notably Top5's scrolling
    // table wrapper and any clipping ancestor around the picker panel).
    window.__ringClipCheck = function (el, ringSpread) {
      const er = el.getBoundingClientRect();
      const expanded = { top: er.top - ringSpread, left: er.left - ringSpread, right: er.right + ringSpread, bottom: er.bottom + ringSpread };
      const vw = window.innerWidth, vh = window.innerHeight;
      const inViewport = expanded.top >= 0 && expanded.left >= 0 && expanded.right <= vw && expanded.bottom <= vh;
      const ancestorClips = [];
      let node = el.parentElement;
      while (node) {
        const cs = getComputedStyle(node);
        const clips = /(hidden|auto|scroll|clip)/.test(cs.overflow) || /(hidden|auto|scroll|clip)/.test(cs.overflowX) || /(hidden|auto|scroll|clip)/.test(cs.overflowY);
        if (clips) {
          const nr = node.getBoundingClientRect();
          const containedByThis = expanded.top >= nr.top - 0.5 && expanded.left >= nr.left - 0.5 && expanded.right <= nr.right + 0.5 && expanded.bottom <= nr.bottom + 0.5;
          ancestorClips.push({ tag: node.tagName, className: String(node.className).slice(0, 80), rect: { top: nr.top, left: nr.left, right: nr.right, bottom: nr.bottom }, containedByThis });
        }
        node = node.parentElement;
      }
      return { elementRect: { top: er.top, left: er.left, right: er.right, bottom: er.bottom }, expandedRingRect: expanded, inViewport, ancestorClips };
    };
  });
}

async function measureRing(locator) {
  return locator.evaluate((el) => window.__ringMeasure(el));
}
async function clipCheck(locator, ringSpread = 3) {
  return locator.evaluate((el, spread) => window.__ringClipCheck(el, spread), ringSpread);
}

async function scrollToRanking(page, lang = "en") {
  const showText = lang === "is" ? "Sjá fleiri staði" : "See more campsites";
  const hideText = lang === "is" ? "Fela lista" : "Hide list";
  for (let i = 0; i < 30; i++) {
    const visible = await page.getByText(new RegExp(`^(${showText}|${hideText})$`)).first().isVisible().catch(() => false);
    if (visible) return;
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(100);
  }
}
async function waitForAllScored(page) {
  await expect(page.getByText(/from 3 scored/)).toBeVisible({ timeout: 20000 });
}
async function expandRanking(page) {
  await page.getByRole("button", { name: "See more campsites" }).click();
}

// Mouse-wheel scrolling establishes pointer input modality, which suppresses
// :focus-visible even after a later real keyboard action lands on a new
// element. A Tab/Shift+Tab round trip after a direct .focus() re-establishes
// keyboard modality and lands back on the exact same element — used only
// where a direct sequential Tab walk from the top of the page would be
// impractically slow (e.g. reaching a specific Top5 row after scrolling).
async function reestablishKeyboardModality(page, locator) {
  await locator.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
}

test.describe("Shared .focus-ring utility contrast — Ticket #470 (focus-ring follow-on)", () => {
  for (const theme of ["light", "dark"]) {
    test(`EN desktop ${theme}: picker trigger ring on the real toolbar panel — real Tab, >=3:1 both pairs, not clipped`, async ({ page }) => {
      const unexpectedRequests = [];
      await primeStorage(page, { lang: "en", theme });
      await stubApis(page, unexpectedRequests);
      await stubGeolocation(page);
      await installRingHelpers(page);
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto("/");
      await dismissPwaToastIfPresent(page);

      await page.locator("body").evaluate((el) => el.focus());
      let found = false;
      for (let i = 0; i < 10 && !found; i++) {
        await page.keyboard.press("Tab");
        const text = await page.evaluate(() => document.activeElement.textContent);
        if (/Site One|Select campsite/.test(text)) found = true;
      }
      expect(found).toBe(true);
      await page.waitForTimeout(300); // settle past the "smooth" transition

      const trigger = page.locator(":focus");
      const measure = await measureRing(trigger);
      test.info().annotations.push({ type: `ring-picker-${theme}`, description: JSON.stringify(measure) });
      expect(measure.focusVisible).toBe(true);
      expect(measure.contrastRingVsGap).toBeGreaterThanOrEqual(3);
      expect(measure.contrastRingVsBg).toBeGreaterThanOrEqual(3);

      const clip = await clipCheck(trigger, measure.ringSpread);
      test.info().annotations.push({ type: `clip-picker-${theme}`, description: JSON.stringify(clip) });
      expect(clip.inViewport).toBe(true);
      for (const ancestor of clip.ancestorClips) expect(ancestor.containedByThis).toBe(true);

      await page.screenshot({ path: `docs/ai/tasks/ticket-470/focus-ring/evidence/${theme}-picker-trigger-focus.png` });
      expect(unexpectedRequests).toEqual([]);
    });
  }

  for (const theme of ["light", "dark"]) {
    test(`EN desktop ${theme}: settings-panel control ring — real Tab, >=3:1 both pairs, not clipped`, async ({ page }) => {
      const unexpectedRequests = [];
      await primeStorage(page, { lang: "en", theme });
      await stubApis(page, unexpectedRequests);
      await stubGeolocation(page);
      await installRingHelpers(page);
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto("/");
      await dismissPwaToastIfPresent(page);

      const settingsToggle = page.getByRole("button", { name: /Settings/ });
      await settingsToggle.focus();
      await page.keyboard.press("Enter");
      let found = false;
      for (let i = 0; i < 5 && !found; i++) {
        await page.keyboard.press("Tab");
        const text = await page.evaluate(() => document.activeElement.textContent);
        if (/°C/.test(text)) found = true;
      }
      expect(found).toBe(true);
      await page.waitForTimeout(300);

      const unitsButton = page.locator(":focus");
      const measure = await measureRing(unitsButton);
      test.info().annotations.push({ type: `ring-settings-${theme}`, description: JSON.stringify(measure) });
      expect(measure.focusVisible).toBe(true);
      expect(measure.contrastRingVsGap).toBeGreaterThanOrEqual(3);
      expect(measure.contrastRingVsBg).toBeGreaterThanOrEqual(3);

      const clip = await clipCheck(unitsButton, measure.ringSpread);
      expect(clip.inViewport).toBe(true);
      for (const ancestor of clip.ancestorClips) expect(ancestor.containedByThis).toBe(true);

      await page.screenshot({ path: `docs/ai/tasks/ticket-470/focus-ring/evidence/${theme}-settings-control-focus.png` });
      expect(unexpectedRequests).toEqual([]);
    });
  }

  for (const theme of ["light", "dark"]) {
    test(`EN desktop ${theme}: Top5 site button ring on its real row background (rank-1 tinted row), real Tab, not clipped by the scrolling table wrapper`, async ({ page }) => {
      const unexpectedRequests = [];
      await primeStorage(page, { lang: "en", theme });
      await stubApis(page, unexpectedRequests);
      await stubGeolocation(page);
      await installRingHelpers(page);
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto("/");
      await dismissPwaToastIfPresent(page);
      await scrollToRanking(page);
      await waitForAllScored(page);
      await expandRanking(page);

      const rows = page.locator("#ranking-details-panel table tbody tr");
      await expect(rows).toHaveCount(3);
      const firstRowButton = rows.nth(0).getByRole("button").first();
      await reestablishKeyboardModality(page, firstRowButton);
      await page.waitForTimeout(300);

      const focused = page.locator(":focus");
      const measure = await measureRing(focused);
      test.info().annotations.push({ type: `ring-top5-${theme}`, description: JSON.stringify(measure) });
      expect(measure.focusVisible).toBe(true);
      expect(measure.contrastRingVsGap).toBeGreaterThanOrEqual(3);
      expect(measure.contrastRingVsBg).toBeGreaterThanOrEqual(3);

      const clip = await clipCheck(focused, measure.ringSpread);
      test.info().annotations.push({ type: `clip-top5-${theme}`, description: JSON.stringify(clip) });
      expect(clip.inViewport).toBe(true);
      for (const ancestor of clip.ancestorClips) expect(ancestor.containedByThis).toBe(true);

      await page.screenshot({ path: `docs/ai/tasks/ticket-470/focus-ring/evidence/${theme}-top5-row-focus.png` });
      expect(unexpectedRequests).toEqual([]);
    });
  }

  test("EN desktop light only: NotFound link ring on the real page background (no dark variant on this page)", async ({ page }) => {
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en", theme: "light" });
    await stubApis(page, unexpectedRequests);
    await installRingHelpers(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/this-route-does-not-exist-470");
    await expect(page.getByText("404")).toBeVisible();

    await page.locator("body").evaluate((el) => el.focus());
    await page.keyboard.press("Tab");
    await page.waitForTimeout(300);
    const link = page.locator(":focus");
    const measure = await measureRing(link);
    test.info().annotations.push({ type: "ring-notfound-light", description: JSON.stringify(measure) });
    expect(measure.focusVisible).toBe(true);
    expect(measure.contrastRingVsGap).toBeGreaterThanOrEqual(3);
    expect(measure.contrastRingVsBg).toBeGreaterThanOrEqual(3);

    const clip = await clipCheck(link, measure.ringSpread);
    expect(clip.inViewport).toBe(true);
    for (const ancestor of clip.ancestorClips) expect(ancestor.containedByThis).toBe(true);

    await page.screenshot({ path: "docs/ai/tasks/ticket-470/focus-ring/evidence/light-notfound-link-focus.png" });
    expect(unexpectedRequests).toEqual([]);
  });

  for (const theme of ["light", "dark"]) {
    test(`EN desktop ${theme}: DevProToggle ring (dev-only consumer, inspected only — not asserted as production functionality)`, async ({ page }) => {
      const unexpectedRequests = [];
      await primeStorage(page, { lang: "en", theme });
      await stubApis(page, unexpectedRequests);
      await stubGeolocation(page);
      await installRingHelpers(page);
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto("/");
      await dismissPwaToastIfPresent(page);

      const settingsToggle = page.getByRole("button", { name: /Settings/ });
      await settingsToggle.focus();
      await page.keyboard.press("Enter");
      let found = false;
      for (let i = 0; i < 6 && !found; i++) {
        await page.keyboard.press("Tab");
        const text = await page.evaluate(() => document.activeElement.textContent);
        if (/Dev Pro/.test(text)) found = true;
      }
      if (!found) {
        test.info().annotations.push({ type: `dev-pro-toggle-${theme}`, description: "DevProToggle not present in this build/env — skipped (dev-only consumer, not a production gate)." });
        return;
      }
      await page.waitForTimeout(300);
      const devToggle = page.locator(":focus");
      const measure = await measureRing(devToggle);
      test.info().annotations.push({ type: `ring-devpro-${theme}`, description: JSON.stringify(measure) });
      expect(measure.focusVisible).toBe(true);
      expect(measure.contrastRingVsGap).toBeGreaterThanOrEqual(3);
      expect(measure.contrastRingVsBg).toBeGreaterThanOrEqual(3);

      expect(unexpectedRequests).toEqual([]);
    });
  }

  test("Mutation proof: the FORMER translucent ring (reversible inline style override, no file touched) measures below 3:1 on the real picker trigger", async ({ page }) => {
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en", theme: "light" });
    await stubApis(page, unexpectedRequests);
    await stubGeolocation(page);
    await installRingHelpers(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await dismissPwaToastIfPresent(page);

    await page.locator("body").evaluate((el) => el.focus());
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press("Tab");
      const text = await page.evaluate(() => document.activeElement.textContent);
      if (/Site One|Select campsite/.test(text)) break;
    }
    await page.waitForTimeout(300);

    const trigger = page.locator(":focus");
    const fixedMeasure = await measureRing(trigger);
    expect(fixedMeasure.contrastRingVsBg).toBeGreaterThanOrEqual(3); // sanity: the real fix passes first

    // Reversible, class-independent, DOM-only mutation (no file touched):
    // an attempt to override the live focused element's own box-shadow via
    // inline style (even with `!important`) was tried first and did NOT
    // take effect against the `:focus-visible` stylesheet rule — Tailwind
    // v4's CSS Cascade Layers interact with `!important` in a way where an
    // inline/unlayered `!important` declaration does not simply win the way
    // a normal inline declaration would (a real, documented but surprising
    // cascade-layers + !important interaction, not a bug in this test).
    // Instead of fighting that cascade, this proof inserts a plain,
    // classless sibling element (no .focus-ring, no pseudo-class involved)
    // into the EXACT SAME parent panel as the real trigger — so it shares
    // the identical real backdrop — with the FORMER translucent ring
    // reproduced via a direct, uncontested inline box-shadow. Appended and
    // removed within this test; never written to any file.
    const oldRingMeasure = await trigger.evaluate((el) => {
      const probe = document.createElement("div");
      probe.style.position = "fixed";
      probe.style.top = "-9999px";
      probe.style.left = "-9999px";
      probe.style.width = "10px";
      probe.style.height = "10px";
      // Same geometry (2px ring + 1px white offset = 3px total spread) as
      // the shared .focus-ring utility, with the FORMER translucent
      // sky-500-at-50%-alpha ring color instead of the current opaque one.
      probe.style.boxShadow = "rgb(255, 255, 255) 0px 0px 0px 1px, rgba(14, 165, 233, 0.5) 0px 0px 0px 3px";
      el.parentElement.appendChild(probe);
      const measured = window.__ringMeasure(probe);
      probe.remove();
      return measured;
    });
    test.info().annotations.push({ type: "mutation-proof-old-ring", description: JSON.stringify(oldRingMeasure) });
    expect(oldRingMeasure.contrastRingVsBg).toBeLessThan(3);

    expect(unexpectedRequests).toEqual([]);
  });

  test("IS phone 375 touch smoke: picker and settings still operate correctly after the ring color change (CSS-only, no behavior change)", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 800 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "is", theme: "light", siteId: "site-1" });
    await stubApis(page, unexpectedRequests);
    await stubGeolocation(page);
    await page.goto("/");
    await dismissPwaToastIfPresent(page);

    // title is constant regardless of selection state — unlike matching on
    // the visible site name, which can latch onto a stale same-named match
    // elsewhere on the page (e.g. the Best-sites ranking table) once the
    // trigger's own text changes.
    // Multiple pickers can exist on the homepage (Toolbar's own, plus one
    // inside the nearby-comparison section with 3+ sites) — the Toolbar's
    // is first in DOM order.
    const pickerTrigger = page.getByTitle("Velja tjaldsvæði").first();
    await pickerTrigger.tap();
    const dialog = page.locator('[role="dialog"]');
    await expect(dialog).toBeVisible();
    await dialog.getByText("Site Two", { exact: true }).tap();
    await expect(dialog).toBeHidden();
    await expect(pickerTrigger).toContainText("Site Two");

    const settingsToggle = page.getByRole("button", { name: /Stillingar/ });
    await settingsToggle.tap();
    await expect(page.locator("#toolbar-settings-panel")).toBeVisible();

    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });
});
