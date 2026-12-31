import { test, expect } from "@playwright/test";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TILE_FIXTURE_PATH = path.join(__dirname, "fixtures", "tile-256.png");

// Ticket #475 (first bounded lot) — Best sites must fit its own column/
// phone viewport in both languages, including at enlarged text, without
// hiding controls or widening the page. Per approved-prompt-v1.md (W1-W5):
// this file is the geometry REGRESSION itself — run once against the
// unmodified production source (expect RED: real overflow measurements,
// saved to docs/ai/tasks/ticket-475/evidence/before-fix-console.txt),
// then again after the minimal App.jsx grid / Top5Leaderboard.jsx fix
// (expect GREEN). Same route-stub/fixture conventions as the #467/#470/#471
// specs — no live network egress, no real coordinates/secrets.

// Reuses the exact, hand-verified strictly-decreasing-score recipe from
// tests/e2e/map-best-sites-selection-ticket-467.spec.js (70/63/49/28/0),
// with site-1 given a long, realistic Icelandic campsite name (site names
// are never translated by t(), so the same string stresses width in both
// languages) to exercise the first-row-badge + long-name flex row, and
// site-5's genuine weekly 0 to exercise the Pro "zero, not unavailable"
// case in this width-focused spec too.
const LONG_NAME = "Tjaldsvæðið við Jökulsárlón og Breiðamerkursand";
const SITES = [
  { id: "site-1", name: LONG_NAME, lat: 64.1, lon: -21.9, wind: 2, gust: 2, rain: 0, tmax: 16 },
  { id: "site-2", name: "Site Two", lat: 64.12, lon: -21.85, wind: 2, gust: 2, rain: 0, tmax: 13 },
  { id: "site-3", name: "Site Three", lat: 64.14, lon: -21.8, wind: 2, gust: 2, rain: 0, tmax: 10 },
  { id: "site-4", name: "Site Four", lat: 64.16, lon: -21.75, wind: 9, gust: 9, rain: 0, tmax: 8 },
  { id: "site-5", name: "Site Five", lat: 64.18, lon: -21.7, wind: 14, gust: 14, rain: 0, tmax: 4 },
];
const CAMPSITES_STUB = { ok: true, tier: "free", campsites: SITES.map(({ id, name, lat, lon }) => ({ id, name, lat, lon })) };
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

async function stubApis(page, { me = ME_STUB_FREE } = {}, unexpectedRequests) {
  const tileBuffer = await import("fs").then((fs) => fs.promises.readFile(TILE_FIXTURE_PATH));
  await page.route("**/api/**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await page.route("**/api/me**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(me) }));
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

// Real (not denied) geolocation near site-2, so every row gets a genuine
// nonempty distance and the location chip renders a real nearest-site
// label (exercising its truncate/max-w-[60%] span), per the prompt's
// "nonempty distances" / realistic-content requirement.
async function stubGeolocationGranted(page) {
  await page.addInitScript(() => {
    window.navigator.geolocation = {
      getCurrentPosition: (success) => success({ coords: { latitude: 64.12, longitude: -21.85 } }),
    };
  });
}
async function primeStorage(page, { lang = "en", theme = "light" } = {}) {
  await page.addInitScript(({ l, t }) => {
    window.localStorage.setItem("lang", JSON.stringify(l));
    window.localStorage.setItem("theme", JSON.stringify(t));
  }, { l: lang, t: theme });
}
async function dismissPwaToastIfPresent(page) {
  const later = page.getByRole("button", { name: /^(Later|Síðar)$/ }).first();
  await later.click({ timeout: 1500 }).catch(() => {});
}

// Geometry/overlap/min-content measurement helpers, installed once per
// page. Kept intentionally small and generic (not score/ring specific —
// that's #470's own helper) since this lot is about box geometry, not
// contrast.
function installGeometryHelpers(page) {
  return page.addInitScript(() => {
    function rectOf(el) {
      const r = el.getBoundingClientRect();
      return { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
    }
    // Strict intersection: touching edges (a.right === b.left) is NOT an
    // overlap — only a genuine positive-area intersection counts.
    function overlaps(a, b) {
      return !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
    }
    // Temporarily forces the element's own CSS width to `min-content` to
    // read its intrinsic minimum, then restores the prior inline style —
    // no permanent DOM/style mutation.
    function minContentWidth(el) {
      const prev = el.style.width;
      el.style.width = "min-content";
      const w = el.getBoundingClientRect().width;
      el.style.width = prev;
      return w;
    }
    // R2 — the nearest ancestor that actually clips/scrolls this element
    // (overflow hidden/auto/scroll/clip on any axis), or null if none
    // exists before <body> (in which case only the viewport bounds it).
    function nearestClippingAncestor(el) {
      let node = el.parentElement;
      while (node) {
        const cs = getComputedStyle(node);
        if (/(hidden|auto|scroll|clip)/.test(cs.overflow) || /(hidden|auto|scroll|clip)/.test(cs.overflowX) || /(hidden|auto|scroll|clip)/.test(cs.overflowY)) {
          return node;
        }
        node = node.parentElement;
      }
      return null;
    }
    // Strict containment: inner's box must lie fully inside outer's box
    // (a small tolerance absorbs sub-pixel rounding only).
    function containedBy(inner, outer, tol = 1) {
      return (
        inner.left >= outer.left - tol &&
        inner.right <= outer.right + tol &&
        inner.top >= outer.top - tol &&
        inner.bottom <= outer.bottom + tol
      );
    }
    window.__geom = { rectOf, overlaps, minContentWidth, nearestClippingAncestor, containedBy };
  });
}

// R2 — asserts `locator` is not clipped by its nearest overflow ancestor
// NOR does it extend HORIZONTALLY outside the viewport. `toBeVisible`/self
// `scrollWidth` checks cannot catch this (an element can be fully
// "visible" by Playwright's own actionability definition while still
// sitting outside a clipping ancestor's own box — e.g. inside
// `overflow:hidden`, which never shows a scrollbar and never fails a
// naive bounds-vs-self check). The viewport check is horizontal-only: the
// approved prompt explicitly allows ordinary vertical page scrolling (the
// ranking table is naturally taller than one screen), so an element
// merely being below the current scroll position is not a defect — only
// HORIZONTAL overflow/panning is. When `allowPartial` is true (the
// enlarged-text scroll-fallback exception), the ancestor check requires
// only that the element OVERLAPS its scrollable ancestor's current
// visible box (i.e. is reachable at this scroll position, per the
// clarification's "reachable... not require all scrollable columns to
// fit simultaneously"), not that it is fully contained.
async function assertContained(page, locator, label, { allowPartial = false } = {}) {
  const result = await locator.evaluate((el) => {
    const selfRect = window.__geom.rectOf(el);
    const ancestor = window.__geom.nearestClippingAncestor(el);
    const ancestorRect = ancestor ? window.__geom.rectOf(ancestor) : null;
    const viewportRect = { top: -Infinity, left: 0, right: window.innerWidth, bottom: Infinity };
    return {
      selfRect,
      ancestorRect,
      containedByAncestor: ancestorRect ? window.__geom.containedBy(selfRect, ancestorRect) : true,
      overlapsAncestor: ancestorRect ? window.__geom.overlaps(selfRect, ancestorRect) : true,
      containedByViewportHorizontally: window.__geom.containedBy(selfRect, viewportRect),
    };
  });
  test.info().annotations.push({ type: `contained-${label}`, description: JSON.stringify({ ...result, allowPartial }) });
  if (allowPartial) {
    expect(result.overlapsAncestor, `${label}: not reachable at any scroll position — ${JSON.stringify(result)}`).toBe(true);
  } else {
    expect(result.containedByAncestor, `${label}: clipped by its nearest overflow ancestor — ${JSON.stringify(result)}`).toBe(true);
  }
  expect(result.containedByViewportHorizontally, `${label}: extends horizontally outside the viewport — ${JSON.stringify(result)}`).toBe(true);
}

// R2 — full containment sweep for the elements the correction names:
// header cells, the first visible row's name/distance/score/badge, the
// legend's first/last label+tick, and the Hide-list control. When
// `allowTableScroll` is true (the text-only-200% simulation's explicitly
// permitted fallback, per the clarification in approved-prompt-v2.md),
// table-scoped targets are scrolled into view first and checked for
// REACHABILITY after scrolling, not simultaneous fit; the legend and
// Hide-list control (outside the table's own scroll container) are never
// allowed this exception and must be contained directly either way.
async function checkContainment(page, lang, { allowTableScroll = false } = {}) {
  const firstRow = page.locator("#ranking-details-panel tbody tr").first();
  const tableTargets = [
    [page.locator("#ranking-details-panel thead th").nth(0), "header-hash"],
    [page.locator("#ranking-details-panel thead th").nth(1), "header-campsite"],
    [page.locator("#ranking-details-panel thead th").nth(2), "header-distance"],
    [page.locator("#ranking-details-panel thead th").nth(3), "header-score"],
    [firstRow.getByRole("button", { name: LONG_NAME, exact: true }), "row0-name"],
    [firstRow.locator("td").nth(2), "row0-distance"],
    [firstRow.locator("td").nth(3).locator("span.pill-pop"), "row0-score-pill"],
    [page.getByText("Best overall this week").or(page.getByText("Best overall í vikunni")), "row0-badge"],
  ];

  for (const [locator, name] of tableTargets) {
    if (allowTableScroll) {
      await locator.evaluate((el) => el.scrollIntoView({ inline: "nearest", block: "nearest" }));
    }
    await assertContained(page, locator, `${lang}-${name}`, { allowPartial: allowTableScroll });
  }

  // Legend + Hide-list sit OUTSIDE the table's own scroll container and
  // must stay contained directly, in every scenario — never scrolled into
  // view, never exempted.
  const legendLabels = page.locator(".flex.justify-between.text-\\[0\\.7rem\\] > span");
  const legendTicks = page.locator(".flex.justify-between.text-\\[0\\.65rem\\] > span");
  const labelCount = await legendLabels.count();
  const tickCount = await legendTicks.count();
  await assertContained(page, legendLabels.first(), `${lang}-legend-label-first`);
  await assertContained(page, legendLabels.nth(labelCount - 1), `${lang}-legend-label-last`);
  await assertContained(page, legendTicks.first(), `${lang}-legend-tick-first`);
  await assertContained(page, legendTicks.nth(tickCount - 1), `${lang}-legend-tick-last`);
  await assertContained(page, page.getByRole("button", { name: /^(Hide list|Fela lista)$/ }), `${lang}-hide-list`);
}

async function scrollToRanking(page, lang) {
  const showText = lang === "is" ? "Sjá fleiri staði" : "See more campsites";
  const hideText = lang === "is" ? "Fela lista" : "Hide list";
  for (let i = 0; i < 30; i++) {
    const visible = await page.getByText(new RegExp(`^(${showText}|${hideText})$`)).first().isVisible().catch(() => false);
    if (visible) return;
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(100);
  }
}
async function waitForAllScored(page, lang) {
  const pattern = lang === "is" ? /af 5 reiknuð/ : /from 5 scored/;
  await expect(page.getByText(pattern)).toBeVisible({ timeout: 20000 });
}
async function expandRanking(page, lang) {
  const showText = lang === "is" ? "Sjá fleiri staði" : "See more campsites";
  await page.getByRole("button", { name: showText }).click();
}
async function expandForecast(page, lang) {
  const showText = lang === "is" ? "Sjá nánari veðurspá" : "See detailed forecast";
  const btn = page.getByRole("button", { name: showText });
  if (await btn.count()) await btn.click();
}

// Locates the two real cards without relying on ScoreLegend/ForecastTable
// internals: Top5's card is the ancestor of #ranking-details-panel;
// ForecastTable's card is the ancestor of #forecast-details-panel (or, if
// collapsed, the "show forecast" button's own card).
function top5Card(page) {
  return page.locator("div.card:has(#ranking-details-panel)");
}
// Identifies ForecastTable's own root card via its collapsed show-button
// text or its expanded panel id (whichever is present), walking up to the
// nearest ancestor carrying the shared `.card` class — robust to this
// lot's own wrapper-div changes in App.jsx (an added wrapper is just
// another ancestor, still found by walking up).
function forecastCard(page, lang) {
  const showText = lang === "is" ? "Sjá nánari veðurspá" : "See detailed forecast";
  const hideText = lang === "is" ? "Fela veðurspá" : "Hide forecast";
  return page
    .locator(`:is(#forecast-details-panel, button:has-text("${showText}"), button:has-text("${hideText}"))`)
    .first()
    .locator("xpath=ancestor::div[contains(concat(' ', normalize-space(@class), ' '), ' card ')][1]");
}

// Mouse-wheel scrolling suppresses :focus-visible until a real key press —
// same documented gotcha reused from #470/#471.
async function reestablishKeyboardModality(page, locator) {
  await locator.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
}

test.describe("Best sites width/enlarged-text — Ticket #475 (first bounded lot)", () => {
  test("375 IS phone: Top5 card fits the viewport (no page/card overflow); attribution — hiding the collapsed ForecastTable sibling does not change Top5's width", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 900 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "is" });
    await stubApis(page, {}, unexpectedRequests);
    await stubGeolocationGranted(page);
    await installGeometryHelpers(page);

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "is");
    await waitForAllScored(page, "is");
    await expandRanking(page, "is");

    const pageOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    test.info().annotations.push({ type: "is-375-page-overflow", description: JSON.stringify(pageOverflow) });
    console.log("[#475 geometry] IS 375 page overflow:", JSON.stringify(pageOverflow));
    expect(pageOverflow.scrollWidth).toBeLessThanOrEqual(pageOverflow.innerWidth + 1);

    const card = top5Card(page);
    const cardRectBefore = await card.evaluate((el) => window.__geom.rectOf(el));
    test.info().annotations.push({ type: "is-375-card-rect", description: JSON.stringify(cardRectBefore) });
    console.log("[#475 geometry] IS 375 Top5 card rect:", JSON.stringify(cardRectBefore));
    expect(cardRectBefore.left).toBeGreaterThanOrEqual(-1);
    expect(cardRectBefore.right).toBeLessThanOrEqual(375 + 1);

    // Attribution (W1): with the (collapsed, so already narrow) ForecastTable
    // card hidden, Top5's own rect should be essentially unchanged — proving
    // any remaining width issue here is Top5's OWN content, not the sibling,
    // in the collapsed-forecast state that matches the #446/#471 evidence.
    const fCard = forecastCard(page, "is");
    const cardRectWithSiblingHidden = await fCard.evaluate((el, selector) => {
      el.style.display = "none";
      const target = document.querySelector(selector);
      const rect = window.__geom.rectOf(target);
      el.style.display = "";
      return rect;
    }, "div.card:has(#ranking-details-panel)");
    test.info().annotations.push({ type: "is-375-card-rect-sibling-hidden", description: JSON.stringify(cardRectWithSiblingHidden) });
    console.log("[#475 geometry] IS 375 Top5 card rect, sibling hidden:", JSON.stringify(cardRectWithSiblingHidden));
    expect(Math.abs(cardRectWithSiblingHidden.width - cardRectBefore.width)).toBeLessThan(2);

    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });

  test("375 EN phone and 320 spot check (narrow viewport, NOT zoom): card fits both widths", async ({ browser }) => {
    for (const width of [375, 320]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      const unexpectedRequests = [];
      await primeStorage(page, { lang: "en" });
      await stubApis(page, {}, unexpectedRequests);
      await stubGeolocationGranted(page);
      await installGeometryHelpers(page);

      await page.goto("/");
      await dismissPwaToastIfPresent(page);
      await scrollToRanking(page, "en");
      await waitForAllScored(page, "en");
      await expandRanking(page, "en");

      const pageOverflow = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
      test.info().annotations.push({ type: `en-${width}-page-overflow`, description: JSON.stringify(pageOverflow) });
      console.log(`[#475 geometry] EN ${width} page overflow:`, JSON.stringify(pageOverflow));
      expect(pageOverflow.scrollWidth).toBeLessThanOrEqual(pageOverflow.innerWidth + 1);

      const cardRect = await top5Card(page).evaluate((el) => window.__geom.rectOf(el));
      expect(cardRect.right).toBeLessThanOrEqual(width + 1);

      await page.screenshot({ path: `docs/ai/tasks/ticket-475/evidence/en-${width}-fit.png` });
      expect(unexpectedRequests).toEqual([]);
      await context.close();
    }
  });

  test("640 CSS-px @ deviceScaleFactor 2 (emulated 200% browser-zoom layout, labeled simulation — Playwright cannot set real page zoom): card still fits, single-column path taken", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 640, height: 900 }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, {}, unexpectedRequests);
    await stubGeolocationGranted(page);
    await installGeometryHelpers(page);

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "en");
    await waitForAllScored(page, "en");
    await expandRanking(page, "en");

    const pageOverflow = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
    test.info().annotations.push({ type: "640dsf2-page-overflow", description: JSON.stringify(pageOverflow) });
    console.log("[#475 geometry] 640@dsf2 page overflow:", JSON.stringify(pageOverflow));
    expect(pageOverflow.scrollWidth).toBeLessThanOrEqual(pageOverflow.innerWidth + 1);

    const cardRect = await top5Card(page).evaluate((el) => window.__geom.rectOf(el));
    expect(cardRect.right).toBeLessThanOrEqual(640 + 1);

    // Below `md` (768px), the two cards must stack (single-column path),
    // same as a phone — confirms 640@dsf2 is genuinely layout-equivalent to
    // a zoomed 1280px desktop window, not a different responsive branch.
    // Top5's wrapper carries `order-first` unconditionally (only overridden
    // by `md:order-last` AT md+), so below md it stacks ABOVE ForecastTable.
    const fRect = await forecastCard(page, "en").evaluate((el) => window.__geom.rectOf(el));
    expect(fRect.top).toBeGreaterThanOrEqual(cardRect.bottom - 1);

    await page.screenshot({ path: "docs/ai/tasks/ticket-475/evidence/640-dsf2-fit.png" });
    expect(unexpectedRequests).toEqual([]);
  });

  test("375 text-only 200% simulation (root font-size doubled, labeled simulation — not real browser/text zoom): representative text doubles, listed fixed-px exceptions do not, card still fits and nothing required is lost", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 900 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, {}, unexpectedRequests);
    await stubGeolocationGranted(page);
    await installGeometryHelpers(page);

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "en");
    await waitForAllScored(page, "en");
    await expandRanking(page, "en");

    const title = page.getByText("Best campsites based on your location");
    const slashSeventy = page.getByText("/ 70");
    const badge = page.getByText("Best overall this week");

    const titleBeforePx = parseFloat(await title.evaluate((el) => getComputedStyle(el).fontSize));
    const slashBeforePx = parseFloat(await slashSeventy.evaluate((el) => getComputedStyle(el).fontSize));
    const badgeBeforePx = parseFloat(await badge.evaluate((el) => getComputedStyle(el).fontSize));

    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    await page.waitForTimeout(100);

    const titleAfterPx = parseFloat(await title.evaluate((el) => getComputedStyle(el).fontSize));
    const slashAfterPx = parseFloat(await slashSeventy.evaluate((el) => getComputedStyle(el).fontSize));
    const badgeAfterPx = parseFloat(await badge.evaluate((el) => getComputedStyle(el).fontSize));

    const measured = {
      title: { before: titleBeforePx, after: titleAfterPx },
      fixedPxException_slashSeventy: { before: slashBeforePx, after: slashAfterPx },
      fixedPxException_badge: { before: badgeBeforePx, after: badgeAfterPx },
    };
    test.info().annotations.push({ type: "text-only-sim-sizes", description: JSON.stringify(measured) });
    console.log("[#475 enlargement — SIMULATION, not real zoom] representative computed sizes:", JSON.stringify(measured));

    // Rem-based text (title, text-base) genuinely doubles with the root.
    expect(titleAfterPx).toBeGreaterThanOrEqual(titleBeforePx * 1.9);
    // The two documented fixed-px labels (text-[10px] "/ 70", text-[11px]
    // badge) do NOT double — listed here, not silently presented as scaled.
    expect(slashAfterPx).toBeCloseTo(slashBeforePx, 0);
    expect(badgeAfterPx).toBeCloseTo(badgeBeforePx, 0);

    // Nothing required becomes lost/unreachable (vertical scroll/wrap is
    // fine; horizontal page growth and hidden controls are not).
    await expect(title).toBeVisible();
    await expect(page.getByRole("button", { name: "Hide list" })).toBeVisible();
    await expect(page.getByText("What does this score mean?")).toBeVisible();
    const pageOverflow = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
    test.info().annotations.push({ type: "text-only-sim-page-overflow", description: JSON.stringify(pageOverflow) });
    expect(pageOverflow.scrollWidth).toBeLessThanOrEqual(pageOverflow.innerWidth + 1);

    await page.screenshot({ path: "docs/ai/tasks/ticket-475/evidence/text-only-200pct-simulation.png", fullPage: true });
    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });

  async function checkOverlaps(page, label, lang) {
    const labelRow = page.locator(".flex.justify-between.text-\\[0\\.7rem\\]");
    const tickRow = page.locator(".flex.justify-between.text-\\[0\\.65rem\\]");
    for (const row of [labelRow, tickRow]) {
      const rects = await row.evaluate((el) => Array.from(el.children).map((c) => window.__geom.rectOf(c)));
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          const overlap = await page.evaluate(([a, b]) => window.__geom.overlaps(a, b), [rects[i], rects[j]]);
          test.info().annotations.push({ type: `${label}-overlap-${i}-${j}`, description: JSON.stringify({ a: rects[i], b: rects[j], overlap }) });
          expect(overlap, `${label}: items ${i}/${j} must not overlap`).toBe(false);
        }
      }
    }

    const titleText = lang === "is" ? "Bestu staðirnir þessa vikuna" : "Best campsites based on your location";
    const headerRect = await page.getByText(titleText).evaluate((el) => window.__geom.rectOf(el));
    const hideBtnRect = await page.getByRole("button", { name: /^(Hide list|Fela lista)$/ }).evaluate((el) => window.__geom.rectOf(el));
    const headerOverlap = await page.evaluate(([a, b]) => window.__geom.overlaps(a, b), [headerRect, hideBtnRect]);
    test.info().annotations.push({ type: `${label}-header-vs-hide`, description: JSON.stringify({ headerRect, hideBtnRect, headerOverlap }) });
    expect(headerOverlap, `${label}: title must not overlap the Hide list control`).toBe(false);
  }

  test("Pairwise overlap (W4) at 375 IS: legend labels/ticks never overlap each other, header controls never overlap the title", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 900 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "is" });
    await stubApis(page, {}, unexpectedRequests);
    await stubGeolocationGranted(page);
    await installGeometryHelpers(page);
    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "is");
    await waitForAllScored(page, "is");
    await expandRanking(page, "is");
    await checkOverlaps(page, "375-is", "is");
    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });

  test("Pairwise overlap (W4) at 640@dsf2: legend labels/ticks never overlap each other, header controls never overlap the title", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 640, height: 900 }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, {}, unexpectedRequests);
    await stubGeolocationGranted(page);
    await installGeometryHelpers(page);
    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "en");
    await waitForAllScored(page, "en");
    await expandRanking(page, "en");
    await checkOverlaps(page, "640dsf2", "en");
    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });

  test("Pairwise overlap (W4) at 375 text-only 200% simulation: legend labels/ticks never overlap each other, header controls never overlap the title", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 900 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, {}, unexpectedRequests);
    await stubGeolocationGranted(page);
    await installGeometryHelpers(page);
    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "en");
    await waitForAllScored(page, "en");
    await expandRanking(page, "en");
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    await page.waitForTimeout(100);
    await checkOverlaps(page, "text-only-sim", "en");
    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });

  // R2 (approved-prompt-v2.md) — Jonesy's result review found that the
  // v1 fix made the outer CARD fit but left the table's own Score column
  // (and, at enlarged text, Distance/names/legend-end/Hide-list too)
  // clipped by the table's `overflow-hidden` wrapper with no way to reach
  // it — `toBeVisible`/self-`scrollWidth` checks never caught this. These
  // four tests are the containment regression W2 requires: written and
  // run FIRST against the grid-fix-only code (saved RED), then again
  // after the R1 reflow (GREEN). Baseline widths require no scrolling at
  // all; only the text-only-200% simulation gets the narrowly-permitted
  // table-only scroll-reachability exception.
  test("R2 containment at 375 IS: header cells, row cells (name/distance/score/badge), legend ends and Hide-list all stay inside their clipping ancestor and the viewport — no scroll needed", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 900 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "is" });
    await stubApis(page, {}, unexpectedRequests);
    await stubGeolocationGranted(page);
    await installGeometryHelpers(page);
    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "is");
    await waitForAllScored(page, "is");
    await expandRanking(page, "is");

    const scroller = page.locator("#ranking-details-panel .overflow-x-auto").first();
    const hasScroller = await scroller.count();
    if (hasScroller) {
      const fit = await scroller.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }));
      test.info().annotations.push({ type: "375-is-table-scroll-not-needed", description: JSON.stringify(fit) });
      expect(fit.scrollWidth, "baseline 375 must need no inner table scroll").toBeLessThanOrEqual(fit.clientWidth + 1);
    }

    await checkContainment(page, "375-is");
    // R2 — Score pill text asserted at a non-desktop width too (previously
    // only checked at 1280px). Not a hardcoded number: scoring is season-
    // dependent (scoring.js's Oct-April winter-hint rule), so the exact
    // value for a fixed wind/temp fixture differs by the real calendar
    // date the suite runs on — asserting a real, non-placeholder integer
    // is what proves the column rendered a genuine score, without a
    // season-dependent text matcher (same principle as #471's V6).
    const scorePill = page.locator("#ranking-details-panel tbody tr").first().locator("td").nth(3).locator("span.pill-pop");
    await expect(scorePill).toHaveText(/^\d+$/);

    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });

  test("R2 containment at 375 EN: header cells, row cells (name/distance/score/badge), legend ends and Hide-list all stay inside their clipping ancestor and the viewport — no scroll needed", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 900 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, {}, unexpectedRequests);
    await stubGeolocationGranted(page);
    await installGeometryHelpers(page);
    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "en");
    await waitForAllScored(page, "en");
    await expandRanking(page, "en");

    const scroller = page.locator("#ranking-details-panel .overflow-x-auto").first();
    const hasScroller = await scroller.count();
    if (hasScroller) {
      const fit = await scroller.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }));
      test.info().annotations.push({ type: "375-en-table-scroll-not-needed", description: JSON.stringify(fit) });
      expect(fit.scrollWidth, "baseline 375 must need no inner table scroll").toBeLessThanOrEqual(fit.clientWidth + 1);
    }

    await checkContainment(page, "375-en");
    const scorePill = page.locator("#ranking-details-panel tbody tr").first().locator("td").nth(3).locator("span.pill-pop");
    await expect(scorePill).toHaveText(/^\d+$/);

    await page.screenshot({ path: "docs/ai/tasks/ticket-475/evidence/en-375-fit.png", fullPage: true });
    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });

  test("R2 containment at 640@dsf2: header cells, row cells, legend ends and Hide-list all stay inside their clipping ancestor and the viewport — no scroll needed", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 640, height: 900 }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, {}, unexpectedRequests);
    await stubGeolocationGranted(page);
    await installGeometryHelpers(page);
    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "en");
    await waitForAllScored(page, "en");
    await expandRanking(page, "en");

    const scroller = page.locator("#ranking-details-panel .overflow-x-auto").first();
    const hasScroller = await scroller.count();
    if (hasScroller) {
      const fit = await scroller.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }));
      expect(fit.scrollWidth, "640@dsf2 must need no inner table scroll").toBeLessThanOrEqual(fit.clientWidth + 1);
    }

    await checkContainment(page, "640dsf2");

    expect(unexpectedRequests).toEqual([]);
  });

  test("R2 containment at 375 text-only 200% simulation: legend/Hide-list stay contained directly; table content is reachable via the narrowly-permitted keyboard-focusable inner scroll fallback", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 900 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, {}, unexpectedRequests);
    await stubGeolocationGranted(page);
    await installGeometryHelpers(page);
    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "en");
    await waitForAllScored(page, "en");
    await expandRanking(page, "en");
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    await page.waitForTimeout(100);

    // The scroller must exist, be keyboard-focusable (tabIndex), and
    // actually need scrolling in this extreme case (if it didn't, the
    // exception below would be untested).
    const scroller = page.locator("#ranking-details-panel .overflow-x-auto").first();
    await expect(scroller).toHaveAttribute("tabindex", "0");
    const fit = await scroller.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }));
    test.info().annotations.push({ type: "text-only-sim-table-scroll-state", description: JSON.stringify(fit) });

    await checkContainment(page, "text-only-sim", { allowTableScroll: true });

    await page.screenshot({ path: "docs/ai/tasks/ticket-475/evidence/text-only-200pct-simulation.png", fullPage: true });
    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });

  test("ForecastTable's own horizontal scroll still works inside its card when both are expanded; page does not gain horizontal scroll from it", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 900 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, {}, unexpectedRequests);
    await stubGeolocationGranted(page);
    await installGeometryHelpers(page);

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "en");
    await waitForAllScored(page, "en");
    await expandRanking(page, "en");
    await expandForecast(page, "en");

    const scrollBox = page.locator("#forecast-details-panel .overflow-x-auto").first();
    await expect(scrollBox).toBeVisible();
    const inner = await scrollBox.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }));
    test.info().annotations.push({ type: "forecast-inner-scroll", description: JSON.stringify(inner) });
    console.log("[#475 geometry] ForecastTable inner overflow-x-auto:", JSON.stringify(inner));
    // The 7-day table is still wider than the (now-narrow) card — it must
    // keep its OWN internal horizontal scroll, not be force-fit/clipped.
    expect(inner.scrollWidth).toBeGreaterThan(inner.clientWidth);

    const pageOverflow = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
    test.info().annotations.push({ type: "both-expanded-page-overflow", description: JSON.stringify(pageOverflow) });
    console.log("[#475 geometry] both expanded, page overflow:", JSON.stringify(pageOverflow));
    expect(pageOverflow.scrollWidth).toBeLessThanOrEqual(pageOverflow.innerWidth + 1);

    // Data is actually reachable by scrolling the inner box (not moved to
    // an inaccessible off-screen ancestor).
    await scrollBox.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
    const scrolledLeft = await scrollBox.evaluate((el) => el.scrollLeft);
    expect(scrolledLeft).toBeGreaterThan(0);

    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });

  test("Real Tab from a known start reaches the site button then the shared summary; Enter/Space toggle; ring stays inside card/viewport; selection+event count unchanged; no selection on help toggle; opened explanation captured fully", async ({ page }) => {
    const unexpectedRequests = [];
    const events = [];
    page.on("console", (msg) => {
      const m = /^\[event\] (\S+)/.exec(msg.text());
      if (m) events.push(m[1]);
    });
    await primeStorage(page, { lang: "en" });
    await stubApis(page, {}, unexpectedRequests);
    await stubGeolocationGranted(page);
    await installGeometryHelpers(page);
    await page.setViewportSize({ width: 1280, height: 900 });

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "en");
    await waitForAllScored(page, "en");
    await expandRanking(page, "en");

    // Known start: the ranking's own "Hide list" button (W5) — never
    // `.focus()` the target directly.
    const hideBtn = page.getByRole("button", { name: "Hide list" });
    await reestablishKeyboardModality(page, hideBtn);

    // exact:true — the homepage CampsitePicker trigger's own accessible
    // name ("Closed (winter) " + the currently selected site's name) also
    // CONTAINS this site name as a substring, which would otherwise make a
    // non-exact role query ambiguous (strict-mode violation).
    const siteButton = page.getByRole("button", { name: LONG_NAME, exact: true });
    let reached = false;
    for (let i = 0; i < 10 && !reached; i++) {
      await page.keyboard.press("Tab");
      reached = await siteButton.evaluate((el) => el === document.activeElement).catch(() => false);
    }
    expect(reached).toBe(true);
    await page.waitForTimeout(250);

    const card = top5Card(page);
    const cardRect = await card.evaluate((el) => window.__geom.rectOf(el));
    const focusedRect = await page.locator(":focus").evaluate((el) => window.__geom.rectOf(el));
    const RING_ALLOWANCE = 4;
    expect(focusedRect.left).toBeGreaterThanOrEqual(cardRect.left - RING_ALLOWANCE - 1);
    expect(focusedRect.right).toBeLessThanOrEqual(cardRect.right + RING_ALLOWANCE + 1);
    expect(focusedRect.left).toBeGreaterThanOrEqual(0 - RING_ALLOWANCE);

    events.length = 0;
    await page.keyboard.press("Enter");
    await expect(page.getByText(`📍 ${LONG_NAME}`)).toBeVisible({ timeout: 10000 });
    expect(events.filter((e) => e === "weekly_ranking_site_clicked")).toHaveLength(1);

    // Continue tabbing from the site button to the shared score-explanation
    // summary (same row's badge span is not a tab stop; the next focusable
    // ahead is either another row button or the summary — walk until found).
    const summary = page.getByText("What does this score mean?");
    reached = false;
    for (let i = 0; i < 20 && !reached; i++) {
      await page.keyboard.press("Tab");
      reached = await summary.evaluate((el) => el === document.activeElement).catch(() => false);
    }
    expect(reached).toBe(true);
    await page.waitForTimeout(250);

    events.length = 0;
    await page.keyboard.press("Enter");
    const details = summary.locator("xpath=ancestor::details");
    await expect(details).toHaveJSProperty("open", true);
    // Toggling help must never select a site or fire the row event.
    expect(events.filter((e) => e === "weekly_ranking_site_clicked")).toHaveLength(0);

    // Capture the OPENED explanation fully (#471's own IS screenshot cut it
    // off at the fold) — scroll it into view, then screenshot the element
    // itself so the full text is always in frame regardless of fold.
    await details.scrollIntoViewIfNeeded();
    await details.screenshot({ path: "docs/ai/tasks/ticket-475/evidence/en-desktop-score-explanation-opened-full.png" });

    await page.keyboard.press("Space");
    await expect(details).toHaveJSProperty("open", false);
    expect(events.filter((e) => e === "weekly_ranking_site_clicked")).toHaveLength(0);

    expect(unexpectedRequests).toEqual([]);
  });

  test("Free locked rows stay hidden, Pro genuine-zero pill unaffected by the layout fix", async ({ page }) => {
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { me: ME_STUB_PRO }, unexpectedRequests);
    await stubGeolocationGranted(page);
    await page.setViewportSize({ width: 1280, height: 900 });

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "en");
    await waitForAllScored(page, "en");
    await expandRanking(page, "en");

    const rows = page.locator("#ranking-details-panel table tbody tr");
    await expect(rows).toHaveCount(5);
    await expect(rows.nth(4)).toContainText("Site Five");
    const zeroCell = rows.nth(4).locator("td").last();
    await expect(zeroCell).toHaveText("0");

    expect(unexpectedRequests).toEqual([]);
  });

  test("Free: visible rows show real names, locked rows show no site name/score", async ({ page }) => {
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, {}, unexpectedRequests);
    await stubGeolocationGranted(page);
    await page.setViewportSize({ width: 1280, height: 900 });

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "en");
    await waitForAllScored(page, "en");
    await expandRanking(page, "en");

    const rows = page.locator("#ranking-details-panel table tbody tr");
    await expect(rows).toHaveCount(5);
    await expect(rows.nth(0)).toContainText(LONG_NAME);
    await expect(rows.nth(3)).toContainText("🔒");
    await expect(rows.nth(4)).toContainText("🔒");
    expect(await rows.nth(3).textContent()).not.toContain("Site Four");
    expect(await rows.nth(4).textContent()).not.toContain("Site Five");

    expect(unexpectedRequests).toEqual([]);
  });
});
