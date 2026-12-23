import { test, expect } from "@playwright/test";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TILE_FIXTURE_PATH = path.join(__dirname, "fixtures", "tile-256.png");

// Ticket #466 — real-Chromium reproduction (Step 1) and, if reproduced,
// before/after regression proof (Step 2) for the reported homepage
// campsite-map popup/flicker instability. Deliberately uses the REAL lazy
// map/Leaflet/cluster plugin (never mocked, unlike src/MapView.test.jsx's
// own jsdom suite, whose Popup mock renders unconditionally and cannot
// prove real popup lifecycle correctness) — same-origin APIs, OSM tiles
// and analytics are stubbed; no live network egress.

// Close enough together that both stay within the map's own viewport
// after flyTo recenters/zooms to A (zoom 8) — but still far enough apart
// that they render as two distinct, individually clickable markers, never
// merged into one cluster icon, at that same zoom.
const SITE_A = { id: "site-a", name: "Alpha Camp", lat: 64.1, lon: -21.9 }; // Reykjavík area
// Far enough east that A's own open popup content never visually overlaps
// B's marker on screen at the post-flyTo zoom level (unlike a close ~35km
// separation, which it does) — while both still stay within the viewport.
const SITE_B = { id: "site-b", name: "Beta Camp", lat: 64.2, lon: -18.5 };
// Phone-only pair: close enough (~35km) to both stay within a 375px-wide
// viewport at the post-flyTo zoom level — the desktop pair above is
// deliberately too far apart for that narrow a viewport.
const SITE_B_NEAR = { id: "site-b-near", name: "Beta Camp", lat: 64.25, lon: -21.3 };

const CAMPSITES_STUB = { ok: true, tier: "free", campsites: [SITE_A, SITE_B] };
const CAMPSITES_STUB_PHONE = { ok: true, tier: "free", campsites: [SITE_A, SITE_B_NEAR] };
const ME_STUB = { ok: true, user: null, subscription: null, entitlements: { pro: false, proUntil: null } };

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
function forecastPayload({ wind = 5, gust = 8, rain = 0, tmax = 10 }) {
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
    hourly: {
      time: [],
      weathercode: [],
      temperature_2m: [],
      windspeed_10m: [],
      windgusts_10m: [],
      precipitation: [],
      precipitation_probability: [],
    },
  };
}

function closeTo(a, b, eps = 0.01) {
  return Math.abs(a - b) < eps;
}

function makeDeferred() {
  let resolve;
  const promise = new Promise((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

async function primeStorage(page, { lang = "is" } = {}) {
  await page.addInitScript((langValue) => {
    window.localStorage.setItem("lang", JSON.stringify(langValue));
    window.localStorage.setItem("theme", JSON.stringify("light"));
  }, lang);
}

// C1 — tiles are fulfilled with a real valid 256x256 PNG (never aborted;
// aborting tiles would instead reproduce MapView's own 5s mapFailed
// overlay, a different, unrelated code path). Same-origin APIs are routed
// to local fixtures. Analytics/GTM are explicitly blocked, not silently
// allowed through. Any other, truly unexpected non-same-origin request is
// recorded so it can be asserted against (never silently allowed as real
// egress).
async function stubApis(page, { aDeferred, bDeferred, siteA = SITE_A, siteB = SITE_B, campsites = CAMPSITES_STUB }, unexpectedRequests, tileLog = []) {
  const tileBuffer = await import("fs").then((fs) => fs.promises.readFile(TILE_FIXTURE_PATH));

  await page.route("**/api/**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await page.route("**/api/me**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(ME_STUB) }));
  await page.route("**/api/campsites**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(campsites) }));
  await page.route("**/api/forecast**", async (route) => {
    const url = new URL(route.request().url());
    const lat = Number(url.searchParams.get("latitude"));
    const lon = Number(url.searchParams.get("longitude"));
    const isA = closeTo(lat, siteA.lat) && closeTo(lon, siteA.lon);
    const isB = closeTo(lat, siteB.lat) && closeTo(lon, siteB.lon);
    if (isA) await aDeferred.promise;
    else if (isB) await bDeferred.promise;
    const payload = isA ? forecastPayload({ wind: 4, rain: 0, tmax: 12 }) : forecastPayload({ wind: 9, rain: 3, tmax: 6 });
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(payload) });
  });

  await page.route(/[abc]\.tile\.openstreetmap\.org/, (route) => {
    const m = /\/(\d+)\/(\d+)\/(\d+)\.png/.exec(route.request().url());
    if (m) tileLog.push({ z: Number(m[1]), x: Number(m[2]), y: Number(m[3]) });
    return route.fulfill({ status: 200, contentType: "image/png", body: tileBuffer });
  });
  await page.route("**/google-analytics.com/**", (route) => route.abort());
  await page.route("**/googletagmanager.com/**", (route) => route.abort());
  await page.route("**/analytics.google.com/**", (route) => route.abort());
  // The real index.html/dev server also loads Google Fonts and Vercel
  // Speed Insights/Analytics scripts unconditionally — not this ticket's
  // concern, but still real non-same-origin egress that must be blocked,
  // never silently allowed through, for an accurate "no live calls" claim.
  await page.route("**/fonts.googleapis.com/**", (route) => route.abort());
  await page.route("**/fonts.gstatic.com/**", (route) => route.abort());
  await page.route("**/va.vercel-scripts.com/**", (route) => route.abort());
  await page.route("**/vitals.vercel-insights.com/**", (route) => route.abort());

  page.on("request", (request) => {
    const url = request.url();
    if (url.startsWith("http://localhost") || url.startsWith("https://localhost")) return; // same-origin dev server
    if (/[abc]\.tile\.openstreetmap\.org/.test(url)) return; // expected, fulfilled fixture
    if (/google-analytics\.com|googletagmanager\.com|analytics\.google\.com/.test(url)) return; // expected, blocked
    if (/fonts\.googleapis\.com|fonts\.gstatic\.com|va\.vercel-scripts\.com|vitals\.vercel-insights\.com/.test(url)) return; // expected, blocked
    unexpectedRequests.push(url);
  });
}

async function dismissPwaToastIfPresent(page) {
  const later = page.getByRole("button", { name: /^(Later|Síðar)$/ }).first();
  await later.click({ timeout: 1500 }).catch(() => {});
}

// LazyMap mounts the real map only once its (otherwise empty) container
// scrolls within 200px of the viewport (IntersectionObserver rootMargin);
// the homepage has substantial content above the map, so the test must
// actually scroll there first, same as a real user would.
async function scrollToMap(page) {
  for (let i = 0; i < 20; i++) {
    if (await page.locator(".leaflet-marker-icon").first().isVisible().catch(() => false)) return;
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(150);
  }
}

// Real Leaflet/the cluster plugin do not guarantee DOM insertion order
// matches `campsites` array order, so `.nth(0)`/`.nth(1)` cannot reliably
// identify "A" vs "B". SITE_A's own longitude is west of SITE_B's, so the
// two markers are identified by their actual on-screen X position instead
// (never by index or by any app-added test-only attribute).
async function getMarkersByGeography(page) {
  const markers = page.locator(".leaflet-marker-icon");
  await expect(markers).toHaveCount(2);
  const first = markers.nth(0);
  const second = markers.nth(1);
  const [box1, box2] = await Promise.all([first.boundingBox(), second.boundingBox()]);
  return box1.x <= box2.x ? { markerA: first, markerB: second } : { markerA: second, markerB: first };
}

// C2 — temporary, test-only DOM-lifecycle instrumentation (never shipped):
// a MutationObserver logging real Leaflet popup add/remove, marker-icon
// node replacement, and movement (map-pane transform) mutations, so
// "eventual popup visibility" alone can never stand in for proof of a
// stable (or unstable) lifecycle across the traced sequence.
async function installDomLifecycleProbe(page) {
  await page.addInitScript(() => {
    window.__domEvents = [];
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "childList") {
          for (const node of m.addedNodes) {
            if (node.nodeType !== 1) continue;
            if (node.classList?.contains("leaflet-popup")) window.__domEvents.push({ t: Date.now(), type: "popup-added" });
            if (node.classList?.contains("leaflet-marker-icon")) window.__domEvents.push({ t: Date.now(), type: "marker-added" });
          }
          for (const node of m.removedNodes) {
            if (node.nodeType !== 1) continue;
            if (node.classList?.contains("leaflet-popup")) window.__domEvents.push({ t: Date.now(), type: "popup-removed" });
            if (node.classList?.contains("leaflet-marker-icon")) window.__domEvents.push({ t: Date.now(), type: "marker-removed" });
          }
        } else if (m.type === "attributes" && m.attributeName === "style") {
          const el = m.target;
          if (el.classList?.contains("leaflet-map-pane")) {
            window.__domEvents.push({ t: Date.now(), type: "map-pane-transform", value: el.getAttribute("style") });
          }
        }
      }
    });
    // document.body may not exist yet this early (addInitScript runs before
    // the page's own HTML is parsed) — poll briefly rather than assume it,
    // so the observer is attached before React/Leaflet ever mount, not
    // silently skipped by an unobserved exception.
    function startWhenBodyExists() {
      if (document.body) {
        observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style"] });
      } else {
        requestAnimationFrame(startWhenBodyExists);
      }
    }
    startWhenBodyExists();
  });
}

async function clearDomEvents(page) {
  await page.evaluate(() => {
    window.__domEvents = [];
  });
}
async function readDomEvents(page) {
  return page.evaluate(() => window.__domEvents || []);
}

test.describe("Homepage campsite map — Ticket #466 popup/flicker reproduction and fix proof", () => {
  // C3 — the auto-select-on-mount moment (no site persisted yet; App.jsx's
  // own effect picks siteList[0] shortly after mount) is the ONE place
  // FlyTo's own effect genuinely mounts for the first time with a real
  // destination, so it is the place StrictMode's dev-only double-invoke of
  // effects (mount -> cleanup -> remount) could visibly double-fire
  // map.flyTo. Traced separately from the deliberate click-driven sequence
  // above, which starts from an already-selected, already-flown-to site.
  test("IS desktop: mount-time auto-select — count flyTo/map-pane-transform activity (StrictMode-mount vs genuine repeat)", async ({ page }) => {
    const unexpectedRequests = [];
    const tileLog = [];
    const aDeferred = makeDeferred();
    const bDeferred = makeDeferred();
    aDeferred.resolve();
    bDeferred.resolve();
    await primeStorage(page, { lang: "is" });
    await installDomLifecycleProbe(page);
    await stubApis(page, { aDeferred, bDeferred }, unexpectedRequests, tileLog);
    await page.setViewportSize({ width: 1280, height: 900 });

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToMap(page);
    await expect(page.locator(".leaflet-marker-icon").first()).toBeVisible({ timeout: 15000 });
    await page.waitForTimeout(3000); // let the mount-time auto-select + any double-invoke settle

    const events = await readDomEvents(page);
    const transforms = events.filter((e) => e.type === "map-pane-transform");
    test.info().annotations.push({ type: "mount-time-dom-events", description: JSON.stringify(events) });
    console.log("Mount-time DOM events:", JSON.stringify(events));
    const selectedBannerVisible = await page.getByText(`📍 ${SITE_A.name}`).isVisible().catch(() => false);
    const mapPaneStyle = await page.locator(".leaflet-map-pane").getAttribute("style");
    console.log("Selected banner visible (A auto-selected):", selectedBannerVisible, "map pane style:", mapPaneStyle);
    console.log("Tile requests (z/x/y) — distinct tiles prove real pan/zoom movement:", JSON.stringify(tileLog));
    await page.screenshot({ path: "docs/ai/tasks/ticket-466/evidence/mount-time-after-settle.png" });
    // Documented only — see cc-report.md for the actual count/interpretation
    // and the required build+preview re-check (C3) before concluding
    // anything about this count.
    expect(Array.isArray(transforms)).toBe(true);
  });

  test("IS desktop: select A, let B's delayed forecast complete in the background (same-A-selection rerender), switch A->B, dismiss, pan/zoom", async ({ page }) => {
    const unexpectedRequests = [];
    const tileLog = [];
    const aDeferred = makeDeferred();
    const bDeferred = makeDeferred();
    // Site A is the auto-selected default (siteList[0]) — its forecast
    // gates the whole app's own boot screen (useBooting), so it must
    // resolve immediately; B is the one deliberately held pending, to
    // reproduce a real async forecast completion for an UNRELATED site
    // while A's own popup is already open — the exact "parent rerender
    // with the same selected ID" trigger the approved prompt names.
    aDeferred.resolve();
    await primeStorage(page, { lang: "is" });
    await installDomLifecycleProbe(page);
    await stubApis(page, { aDeferred, bDeferred }, unexpectedRequests, tileLog);
    await page.setViewportSize({ width: 1280, height: 900 });

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToMap(page);

    // Real Leaflet/the cluster plugin do not guarantee DOM order matches
    // `campsites` array order — markers are identified by their actual
    // on-screen geography (SITE_A is west of SITE_B), never by index.
    const { markerA, markerB } = await getMarkersByGeography(page);

    // Step 1.1 — select A, open its popup.
    await markerA.click();
    await expect(page.locator(".leaflet-popup")).toContainText(SITE_A.name);
    const popupTextAfterSelectA = await page.locator(".leaflet-popup").textContent();

    await page.waitForTimeout(400); // let A's own flyTo-driven tile fetch finish before the real probe window starts
    await clearDomEvents(page);
    const tileCountBeforeBResolve = tileLog.length;

    // Step 1.2 — B's own forecast (already in flight since mount, via
    // MapView's "preload first batch" effect) completes NOW, while A's
    // popup is open and A itself has not changed — a parent rerender with
    // the same selected ID/coordinates, exactly as the approved prompt
    // describes.
    bDeferred.resolve();
    await page.waitForTimeout(800); // let the rerender settle
    // Real, independent proof of movement (or its absence): a genuine
    // repeated flyTo redraws tiles; the map-pane's own `style` transform
    // value alone is unreliable (Leaflet's internal pixel-origin reset can
    // return it to the same baseline regardless of whether a real pan/
    // zoom occurred — confirmed empirically against the mount-time test).
    const newTilesAfterBResolve = tileLog.length - tileCountBeforeBResolve;
    console.log("New tile requests after B's background forecast resolve (0 = no re-fly):", newTilesAfterBResolve);

    const eventsAfterDelayedResolve = await readDomEvents(page);
    await page.screenshot({ path: "docs/ai/tasks/ticket-466/evidence/after-desktop-is-after-delayed-resolve.png", fullPage: false });

    // The popup must still be open and still describe A (never unrequested
    // close/reopen, never a different site's content under A's selection).
    const popupStillOpen = await page.locator(".leaflet-popup").isVisible();
    const popupTextNow = popupStillOpen ? await page.locator(".leaflet-popup").textContent() : null;
    expect(popupStillOpen, "popup must still be open after an unrelated site's forecast resolves").toBe(true);
    expect(popupTextNow).toBe(popupTextAfterSelectA);

    // The regression this test guards: before the fix, the DOM showed a
    // popup-removed/popup-added (and marker-removed/marker-added) pair the
    // instant B's forecast resolved, even though A itself never changed.
    expect(eventsAfterDelayedResolve.filter((e) => e.type === "popup-removed"), JSON.stringify(eventsAfterDelayedResolve)).toHaveLength(0);
    expect(eventsAfterDelayedResolve.filter((e) => e.type === "popup-added"), JSON.stringify(eventsAfterDelayedResolve)).toHaveLength(0);

    // Step 1.3 — switch A -> B, then dismiss, then pan/zoom.
    await clearDomEvents(page);
    await markerB.click();
    // Leaflet's own popup close (via its real close animation/native
    // autoClose path, now actually reached since the fix above lets it
    // run) takes a brief moment to fully detach the old popup's DOM node.
    await page.waitForTimeout(1000);
    await expect(page.locator(".leaflet-popup")).toContainText(SITE_B.name);
    await expect(page.locator(".leaflet-popup")).toHaveCount(1); // switching never leaves the old popup open alongside the new one
    await page.screenshot({ path: "docs/ai/tasks/ticket-466/evidence/after-desktop-is-switched-to-b.png", fullPage: false });

    // Dismiss via the popup's own close control.
    const closeBtn = page.locator(".leaflet-popup-close-button").first();
    await closeBtn.click();
    await expect(page.locator(".leaflet-popup")).toHaveCount(0);

    // A routine, unrelated state tick (toggling the weather-color button)
    // must not reopen the dismissed popup.
    const toggleBtn = page.getByRole("button", { name: /Hide weather colors|Show weather colors|Fela veðurlit|Sýna veðurlit/i }).first();
    await toggleBtn.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(300);
    await expect(page.locator(".leaflet-popup")).toHaveCount(0);

    // Pan must register as a real, distinct map movement, and stay under
    // user control afterwards (no forced re-fly snapping back). A large
    // drag (well over one 256px tile) guarantees new tiles are actually
    // needed — Leaflet legitimately serves a small pan from its own
    // preloaded buffer around the viewport with zero new tile requests,
    // which is correct behavior, not something this test should flag.
    const tileCountBeforePan = tileLog.length;
    await page.mouse.move(900, 450);
    await page.mouse.down();
    await page.mouse.move(100, 450, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(500);
    expect(tileLog.length, "a large pan must request new tiles").toBeGreaterThan(tileCountBeforePan);
    const tileCountAfterPan = tileLog.length;
    await page.waitForTimeout(600); // give any unwanted auto-re-fly a chance to happen
    expect(tileLog.length, "no further unrequested movement after panning settles").toBe(tileCountAfterPan);

    expect(unexpectedRequests, `unexpected non-same-origin requests: ${JSON.stringify(unexpectedRequests)}`).toEqual([]);

    test.info().annotations.push({
      type: "repro-record",
      description: JSON.stringify({ popupStillOpenAfterDelayedResolve: popupStillOpen, domEventsAfterDelayedResolve: eventsAfterDelayedResolve }),
    });
  });

  test("EN phone: touch select A->B, delayed resolve, tap-dismiss on background", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 800 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    const aDeferred = makeDeferred();
    const bDeferred = makeDeferred();
    aDeferred.resolve(); // A gates the app's own boot screen — resolve immediately
    await primeStorage(page, { lang: "en" });
    await installDomLifecycleProbe(page);
    await stubApis(page, { aDeferred, bDeferred, siteB: SITE_B_NEAR, campsites: CAMPSITES_STUB_PHONE }, unexpectedRequests);

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToMap(page);

    await expect(page.locator(".leaflet-marker-icon").first()).toBeVisible({ timeout: 15000 });
    const { markerA, markerB } = await getMarkersByGeography(page);

    await markerA.tap();
    await expect(page.locator(".leaflet-popup")).toContainText(SITE_A.name);

    await clearDomEvents(page);
    bDeferred.resolve(); // B completes in the background while A's popup is open
    await page.waitForTimeout(800);
    const eventsAfterDelayedResolve = await readDomEvents(page);
    const popupStillOpen = await page.locator(".leaflet-popup").isVisible();
    await page.screenshot({ path: "docs/ai/tasks/ticket-466/evidence/after-phone-en-after-delayed-resolve.png" });
    expect(eventsAfterDelayedResolve.filter((e) => e.type === "popup-removed")).toHaveLength(0);

    // A's own open popup content overlaps B's nearby marker on a narrow
    // phone viewport — dismiss it via its own close control first (a
    // normal mobile flow), then tap B; the desktop test above already
    // covers "a direct switch auto-closes the old popup" on a wider
    // viewport where B is reachable without closing A's popup first.
    await page.locator(".leaflet-popup-close-button").first().click();
    await expect(page.locator(".leaflet-popup")).toHaveCount(0);

    await markerB.tap();
    await page.waitForTimeout(1000); // let Leaflet's own popup open transition settle
    await expect(page.locator(".leaflet-popup")).toContainText(SITE_B_NEAR.name);
    await expect(page.locator(".leaflet-popup")).toHaveCount(1);

    // Tap the background map (outside any popup/marker/legend/toggle
    // overlay) to dismiss — bottom-left: the popup renders near the top,
    // the weather-conditions legend and color toggle occupy the right
    // side, so this corner is the one genuinely empty map background area.
    const mapBox = await page.locator(".leaflet-container").boundingBox();
    await page.touchscreen.tap(mapBox.x + 20, mapBox.y + mapBox.height - 20);
    await page.waitForTimeout(300);
    await expect(page.locator(".leaflet-popup")).toHaveCount(0);

    expect(unexpectedRequests, `unexpected non-same-origin requests: ${JSON.stringify(unexpectedRequests)}`).toEqual([]);

    test.info().annotations.push({
      type: "repro-record",
      description: JSON.stringify({ popupStillOpenAfterDelayedResolve: popupStillOpen, domEventsAfterDelayedResolve: eventsAfterDelayedResolve }),
    });

    await context.close();
  });
});
