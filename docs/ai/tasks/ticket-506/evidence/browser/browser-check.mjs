// #506 -- bounded real-browser check for the shared, opt-in service
// navigation (Tjaldsvæði/Norðurljós/Ferðaveður — Campsites/Northern
// Lights/Route Weather) added to Header via ServiceNav, and reused across
// the homepage (via PageHeader), /about, the EN Aurora landing, and
// /route-weather. jsdom (ServiceNav.test.jsx, NorthernLightsLanding.test.jsx,
// WinterRoute.test.jsx, App.logoutWiring.test.jsx) already proves the
// click-handler logic, active-state resolution, and D2/persistence
// decisions in isolation; this script proves the real end-to-end behavior
// a jsdom unit test cannot: actual same-page hash scrollIntoView past a
// REAL sticky header, real CSS responsive hide/show (Tailwind's `hidden`
// class is a no-op in jsdom), real focus/Escape/Tab order, and a genuine
// cross-page SPA transition.
//
// Upstream (/api/campsites, /api/me, /api/forecast, /api/aurora-decision,
// /api/winter-route-geometry, /api/winter-route-data) is stubbed via
// Playwright route interception -- never called live, per the approved
// prompt ("Upstream má stubba; ekki kalla það lifandi veitur"). What's
// stubbed is recorded in README.md.
import { chromium } from "@playwright/test";
import path from "node:path";

const BASE = "http://localhost:5190";
const OUT = path.resolve(import.meta.dirname);

const results = [];
let current = "";
function check(name, pass, detail = "") {
  results.push({ scenario: current, check: name, pass: !!pass, detail: String(detail) });
  console.log(`${pass ? "PASS" : "FAIL"} [${current}] ${name}${detail ? ` — ${detail}` : ""}`);
}

const SITES = [
  { id: "site-1", name: "Thingvellir", lat: 64.25, lon: -21.13, region: "south" },
];

const ANON_ME = { ok: true, user: null, subscription: null, entitlements: { pro: false, proUntil: null } };
const SIGNED_IN_ME = {
  ok: true,
  user: { id: "u1", email: "camper@example.com" },
  subscription: { status: "active" },
  entitlements: { pro: false, proUntil: null },
};

// One real daily row (not an empty array): useBooting only clears the
// homepage's splash overlay once `rows.length > 0` -- a real user's splash
// also waits for a real first forecast. Not the focus of this round; the
// homepage's weather pipeline itself is untouched by #506.
function isoDate(offsetDays) {
  return new Date(Date.now() + offsetDays * 86400000).toISOString().slice(0, 10);
}
const FORECAST_BODY = {
  daily: {
    time: [isoDate(0), isoDate(1)],
    temperature_2m_max: [8, 7],
    temperature_2m_min: [2, 1],
    precipitation_sum: [0, 1],
    windspeed_10m_max: [5, 6],
    windgusts_10m_max: [8, 9],
    weathercode: [1, 3],
  },
  hourly: { time: [], temperature_2m: [], precipitation: [], windspeed_10m: [], windgusts_10m: [], weathercode: [] },
};

const GEOMETRY_FIXTURE = {
  schemaVersion: 1, compositionVersion: 1, regionVersion: "x", from: "budardalur", to: "holmavik",
  crs: "EPSG:3057", tier: 0, drivingAccess: "UNVERIFIED", status: "geometry_only", geometryId: "g1",
  lengthM: 78697.77, lengthNote: "Tier-0 planar geometry length (EPSG:3057)", estimatedConnectorLengthM: 0,
  via: ["Gilsfjörður"], idButurIds: [1],
  accessApproach: { budardalur: { ownerCoordinateOffsetM: 160.1 }, holmavik: { ownerCoordinateOffsetM: 437.3 } },
  coordinates: [{ x: 305000, y: 430000, z: 10 }, { x: 318000, y: 445000, z: 20 }, { x: 330000, y: 460000, z: 15 }],
  slices: [{ sourceId: 1, idbutur: 1 }],
};

function futureHourString(offsetHours) {
  const d = new Date(Date.now() + offsetHours * 3600000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:00`;
}
const DATA_HOURS = [futureHourString(2), futureHourString(3)];
const DATA_FIXTURE = {
  from: "budardalur", to: "holmavik", geometryId: "g1", regionVersion: "r1", routeLengthM: 78697.77,
  generatedAt: new Date().toISOString(),
  roadSections: [],
  roadMeta: { available: true, stale: false, cacheAgeMs: 0, segmentsAvailable: true, pointsAvailable: true, pointsFeedUnavailableOrStale: false },
  forecast: {
    available: true,
    window: { startHour: DATA_HOURS[0], endHour: DATA_HOURS[1], expectedHours: DATA_HOURS },
    points: [
      { id: "budardalur-route", labelIs: "Búðardalur", labelEn: "Búðardalur", available: true, returnedLatitude: 65.1, returnedLongitude: -21.7, elevation: 22, hours: DATA_HOURS, series: { temperature_2m: [-1, -2], wind_speed_10m: [1, 1], wind_gusts_10m: [1, 1], precipitation: [0, 0], weather_code: [3, 3] } },
      { id: "holmavik-route", labelIs: "Hólmavík", labelEn: "Hólmavík", available: true, returnedLatitude: 65.7, returnedLongitude: -21.68, elevation: 20, hours: DATA_HOURS, series: { temperature_2m: [0, -1], wind_speed_10m: [3, 3], wind_gusts_10m: [4, 4], precipitation: [0, 0], weather_code: [3, 3] } },
    ],
    stale: false, cacheAgeMs: 0,
  },
};

async function openPage(browser, { width, height, lang, signedIn = false, theme = "light" }) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(
    ({ l, th }) => {
      try {
        window.localStorage.setItem("lang", JSON.stringify(l));
        // This app's dark mode is a `.dark` class on <html> driven by its own
        // saved "theme" state -- NOT prefers-color-scheme (see CLAUDE.md
        // gotcha) -- so a context-level colorScheme option would do nothing.
        window.localStorage.setItem("theme", JSON.stringify(th));
      } catch {}
    },
    { l: lang, th: theme },
  );

  // Catch-all first, specific overrides registered after (Playwright gives
  // priority to the LAST-registered matching route).
  await context.route("**/api/**", (route) => route.fulfill({ status: 200, json: { ok: true } }));
  await context.route("**/api/campsites**", (route) => route.fulfill({ status: 200, json: { ok: true, tier: "free", campsites: SITES } }));
  await context.route("**/api/me**", (route) => route.fulfill({ status: 200, json: signedIn ? SIGNED_IN_ME : ANON_ME }));
  await context.route("**/api/forecast**", (route) => route.fulfill({ status: 200, json: FORECAST_BODY }));
  await context.route("**/api/aurora-decision**", (route) => route.fulfill({ status: 503, json: { ok: false, error: "stubbed-unavailable" } }));
  await context.route("**/api/winter-route-geometry**", (route) => route.fulfill({ status: 200, json: GEOMETRY_FIXTURE }));
  await context.route("**/api/winter-route-data**", (route) => route.fulfill({ status: 200, json: DATA_FIXTURE }));

  const page = await context.newPage();
  page.on("pageerror", (e) => console.log(`[pageerror] ${e.message}`));
  return { context, page };
}

// The homepage (/, /about) shows a splash overlay (min 700ms + 500ms
// fade-out) that intercepts pointer events until it unmounts -- not
// related to #506, but real clicks must wait for it like a real user would.
async function waitForSplashGone(page) {
  await page.waitForSelector("text=Athuga aðstæður", { state: "detached", timeout: 10000 }).catch(() => {});
}

async function run() {
  const browser = await chromium.launch();

  // Scenario 1: desktop 1280, IS -- homepage nav, same-page Aurora hash
  // transition, Campsites round-trip, cross-page to Route Weather, in-place
  // language switch there, and the settings panel (signed-in) unaffected.
  current = "1280-is-homepage-and-flow";
  {
    const { context, page } = await openPage(browser, { width: 1280, height: 900, lang: "is", signedIn: true });
    await page.goto(`${BASE}/`);
    await waitForSplashGone(page);
    const nav = page.getByRole("navigation", { name: "Valmynd" });
    check("desktop nav is visible", await nav.isVisible().catch(() => false));

    const campsitesLink = nav.getByRole("link", { name: "Tjaldsvæði" });
    const auroraLink = nav.getByRole("link", { name: "Norðurljós" });
    const routeWeatherLink = nav.getByRole("link", { name: "Ferðaveður" });
    check("Campsites is active on /", (await campsitesLink.getAttribute("aria-current")) === "page");
    check("Northern Lights is NOT active on /", (await auroraLink.getAttribute("aria-current")) === null);

    // Signed-in settings panel still works alongside the new header nav.
    await page.getByRole("button", { name: "Stillingar" }).click();
    const logoutButton = page.getByRole("button", { name: /Skrá út/ });
    check("signed-in settings panel still shows Log out (no new auth gate)", await logoutButton.isVisible({ timeout: 3000 }).catch(() => false));
    await page.getByRole("button", { name: "Stillingar" }).click(); // close it again

    // Same-page hash transition to Aurora (no remount): real sticky-header
    // clearance via scroll-mt-* and App.jsx's location.hash-reactive effect.
    await auroraLink.click();
    await page.waitForURL(`${BASE}/#northern-lights`);
    await page
      .waitForFunction(() => document.querySelector('nav a[href="/#northern-lights"]')?.getAttribute("aria-current") === "page", { timeout: 5000 })
      .catch(() => {});
    check("aria-current moves to Northern Lights after the in-page hash click", (await auroraLink.getAttribute("aria-current")) === "page");
    check("Campsites is no longer active", (await campsitesLink.getAttribute("aria-current")) === null);
    await page.waitForFunction(() => {
      const el = document.getElementById("northern-lights");
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return r.top >= 0 && r.top < 300; // cleared the sticky header, not far below the fold
    }, { timeout: 5000 }).then(() => check("the Aurora anchor scrolled clear of the sticky header", true))
      .catch(() => check("the Aurora anchor scrolled clear of the sticky header", false));

    // Back to Campsites: hash clears, scrolls to top.
    await campsitesLink.click();
    await page.waitForFunction(() => !window.location.hash, { timeout: 5000 });
    check("Campsites link clears the hash", true);
    await page.waitForFunction(() => window.scrollY < 10, { timeout: 5000 })
      .then(() => check("scrolled back to top", true))
      .catch(() => check("scrolled back to top", false));
    check("Campsites is active again", (await campsitesLink.getAttribute("aria-current")) === "page");

    // Cross-page to Route Weather (a genuine remount -- wait for the new
    // page's own content, not just the URL, before asserting on it).
    await routeWeatherLink.click();
    await page.waitForURL(`${BASE}/route-weather`);
    await page.waitForSelector("#winter-route-from-input", { timeout: 5000 }).catch(() => {});
    check("Route Weather is active on /route-weather", (await routeWeatherLink.getAttribute("aria-current")) === "page");

    // In-place language switch (no navigation) via the compact header button.
    const langButton = nav.getByRole("button", { name: "Breyta tungumáli" });
    check("compact language button is present on Route Weather", await langButton.isVisible({ timeout: 3000 }).catch(() => false));
    await langButton.click();
    await page.waitForFunction(() => document.querySelector("h1")?.textContent === "Route Weather", { timeout: 5000 });
    check("switches to English in place (same URL, no navigation)", page.url() === `${BASE}/route-weather`, page.url());
    check("persists 'en' to localStorage", await page.evaluate(() => JSON.parse(localStorage.getItem("lang"))) === "en");

    await context.close();
  }

  // Scenario 2: mobile 375, IS -- real CSS responsive hide/show (Tailwind
  // `hidden`/`md:flex` is a no-op in jsdom but real here), the mobile
  // disclosure's accessibility contract, and no horizontal scroll.
  current = "375-mobile-disclosure";
  {
    const { context, page } = await openPage(browser, { width: 375, height: 800, lang: "is" });
    await page.goto(`${BASE}/`);
    await waitForSplashGone(page);

    const desktopNav = page.getByRole("navigation", { name: "Valmynd" });
    check("the desktop <nav> row is CSS-hidden at 375px (real browser, unlike jsdom)", !(await desktopNav.isVisible().catch(() => true)));

    const toggle = page.getByRole("button", { name: "Valmynd" });
    check("the hamburger toggle is visible", await toggle.isVisible().catch(() => false));
    check("aria-expanded starts false", (await toggle.getAttribute("aria-expanded")) === "false");

    await toggle.click();
    check("aria-expanded flips to true", (await toggle.getAttribute("aria-expanded")) === "true");
    const panel = page.locator("#service-nav-panel");
    check("the panel is visible once open", await panel.isVisible({ timeout: 3000 }).catch(() => false));

    await page.keyboard.press("Escape");
    check("Escape closes the panel", !(await panel.isVisible().catch(() => true)));
    check("Escape returns focus to the toggle button", await page.evaluate(() => document.activeElement?.getAttribute("aria-label")) === "Valmynd");

    await toggle.click();
    await panel.getByRole("link", { name: "Ferðaveður" }).click();
    await page.waitForURL(`${BASE}/route-weather`);
    check("selecting a link inside the panel navigates AND closes it", !(await panel.isVisible().catch(() => true)));

    const hasHorizontalScroll = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    check("no horizontal scroll at 375px", !hasHorizontalScroll);

    await context.close();
  }

  // Scenario 3: the forced-English Aurora landing -- active state, SEO
  // canonical untouched, the compact language button's own target, and
  // D2 (Campsites/Route Weather links persist 'en' before navigating away,
  // overriding a stale saved 'is').
  current = "en-aurora-landing";
  {
    const { context, page } = await openPage(browser, { width: 1280, height: 900, lang: "is" }); // stale saved "is"
    await page.goto(`${BASE}/en/northern-lights`);
    const nav = page.getByRole("navigation", { name: "Menu" });
    const auroraLink = nav.getByRole("link", { name: "Northern Lights" });
    check("Northern Lights is active on the EN landing", (await auroraLink.getAttribute("aria-current")) === "page");

    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    check("canonical is unchanged (.../en/northern-lights)", canonical?.endsWith("/en/northern-lights"), canonical);

    const campsitesLink = nav.getByRole("link", { name: "Campsites" });
    await campsitesLink.click();
    await page.waitForURL(`${BASE}/`);
    check("D2: clicking Campsites from the EN landing persists 'en' before navigating", await page.evaluate(() => JSON.parse(localStorage.getItem("lang"))) === "en");
    // Proof it actually took effect end-to-end, not just the storage key:
    // the freshly-mounted homepage itself now renders in English.
    check("D2 end-to-end: the destination homepage itself renders in English", await page.getByRole("link", { name: "Campsites" }).isVisible().catch(() => false));

    await context.close();
  }

  // Scenario 4: the IS Aurora link's own target, confirmed from a second,
  // fresh EN-landing context (its compact language button).
  current = "en-aurora-language-button";
  {
    const { context, page } = await openPage(browser, { width: 1280, height: 900, lang: "en" });
    await page.goto(`${BASE}/en/northern-lights`);
    const nav = page.getByRole("navigation", { name: "Menu" });
    const langButton = nav.getByRole("button", { name: "Switch language" });
    await langButton.click();
    await page.waitForURL(`${BASE}/#northern-lights`);
    check("the language button lands on the IS homepage Aurora anchor", page.url() === `${BASE}/#northern-lights`, page.url());
    check("persists 'is' to localStorage", await page.evaluate(() => JSON.parse(localStorage.getItem("lang"))) === "is");
    await context.close();
  }

  // Screenshots (light + dark, desktop + mobile) -- reviewed, not asserted.
  {
    const { context, page } = await openPage(browser, { width: 1280, height: 900, lang: "is", theme: "light" });
    await page.goto(`${BASE}/`);
    await waitForSplashGone(page);
    await page.screenshot({ path: path.join(OUT, "screenshot-1280-is-light.png") });
    await context.close();
  }
  {
    const { context, page } = await openPage(browser, { width: 1280, height: 900, lang: "is", theme: "dark" });
    await page.goto(`${BASE}/`);
    await waitForSplashGone(page);
    await page.screenshot({ path: path.join(OUT, "screenshot-1280-is-dark.png") });
    await context.close();
  }
  {
    const { context, page } = await openPage(browser, { width: 375, height: 800, lang: "is", theme: "light" });
    await page.goto(`${BASE}/`);
    await waitForSplashGone(page);
    await page.getByRole("button", { name: "Valmynd" }).click();
    await page.screenshot({ path: path.join(OUT, "screenshot-375-is-menu-open.png") });
    await context.close();
  }
  // The shared Header is now 6xl-wide on these two service pages (it used
  // to be a narrower 3xl/4xl inline header of their own) -- reviewed here
  // to confirm that's a harmless width change, not a broken layout.
  {
    const { context, page } = await openPage(browser, { width: 1280, height: 900, lang: "is", theme: "light" });
    await page.goto(`${BASE}/route-weather`);
    await page.screenshot({ path: path.join(OUT, "screenshot-1280-route-weather.png") });
    await context.close();
  }
  {
    const { context, page } = await openPage(browser, { width: 1280, height: 900, lang: "en", theme: "light" });
    await page.goto(`${BASE}/en/northern-lights`);
    await page.screenshot({ path: path.join(OUT, "screenshot-1280-en-aurora-landing.png") });
    await context.close();
  }

  await browser.close();

  const allPass = results.every((r) => r.pass);
  console.log(`\n${results.filter((r) => r.pass).length}/${results.length} checks passed.`);
  if (!allPass) process.exitCode = 1;
}

run();
