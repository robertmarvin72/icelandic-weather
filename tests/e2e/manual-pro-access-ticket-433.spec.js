import { test, expect } from "@playwright/test";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TILE_FIXTURE_PATH = path.join(__dirname, "fixtures", "tile-256.png");

// Ticket #433 — bounded real-Chromium recipient-UI check: manual-only vs
// paid Top5Leaderboard status block, IS + EN, plus one phone smoke. Real
// app, route-stubbed /api/* responses only — no live DB/auth/checkout, no
// admin form (none exists in this scope).

const SITES = [
  { id: "site-1", name: "Site One", lat: 64.1, lon: -21.9, wind: 2, gust: 2, rain: 0, tmax: 16 },
  { id: "site-2", name: "Site Two", lat: 64.12, lon: -21.85, wind: 2, gust: 2, rain: 0, tmax: 13 },
  { id: "site-3", name: "Site Three", lat: 64.14, lon: -21.8, wind: 2, gust: 2, rain: 0, tmax: 10 },
];
const CAMPSITES_STUB_FULL = { ok: true, tier: "pro", campsites: SITES.map(({ id, name, lat, lon }) => ({ id, name, lat, lon })) };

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

async function stubApis(page, { me }, unexpectedRequests) {
  const tileBuffer = await import("fs").then((fs) => fs.promises.readFile(TILE_FIXTURE_PATH));
  await page.route("**/api/**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await page.route("**/api/me**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(me) }));
  await page.route("**/api/campsites**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(CAMPSITES_STUB_FULL) }));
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

async function primeStorage(page, { lang = "en" } = {}) {
  await page.addInitScript((l) => {
    window.localStorage.setItem("lang", JSON.stringify(l));
    window.localStorage.setItem("theme", JSON.stringify("light"));
  }, lang);
}
async function dismissPwaToastIfPresent(page) {
  const later = page.getByRole("button", { name: /^(Later|Síðar)$/ }).first();
  await later.click({ timeout: 1500 }).catch(() => {});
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
async function waitForAllScored(page, lang = "en") {
  const pattern = lang === "is" ? /af 3 reiknuð/ : /from 3 scored/;
  await expect(page.getByText(pattern)).toBeVisible({ timeout: 20000 });
}
async function expandRanking(page) {
  await page.getByRole("button", { name: "See more campsites" }).click();
}
async function expandRankingIs(page) {
  await page.getByRole("button", { name: "Sjá fleiri staði" }).click();
}

function manualOnlyMe() {
  return {
    ok: true,
    user: { id: "u1", email: "reviewer@example.com", tier: "free", display_name: null, created_at: "2026-01-01T00:00:00Z" },
    subscription: null,
    entitlements: {
      pro: true,
      proUntil: "2027-06-15T00:00:00Z",
      paid: false,
      manual: true,
      manualUntil: "2027-06-15T00:00:00Z",
      accessSource: "manual",
    },
  };
}
function paidMe() {
  return {
    ok: true,
    user: { id: "u2", email: "payer@example.com", tier: "pro", display_name: null, created_at: "2026-01-01T00:00:00Z" },
    subscription: { id: "sub-1", status: "active", plan: "monthly", current_period_end: "2060-01-01T00:00:00Z" },
    entitlements: {
      pro: true,
      proUntil: null,
      paid: true,
      manual: false,
      manualUntil: null,
      accessSource: "paid",
    },
  };
}

test.describe("Ticket #433 — manual-only vs paid recipient UI (real Chromium, route-stubbed /api)", () => {
  test("EN desktop: manual-only shows truthful temporary-access copy, no Manage button", async ({ page }) => {
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { me: manualOnlyMe() }, unexpectedRequests);
    await page.setViewportSize({ width: 1280, height: 900 });

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "en");
    await waitForAllScored(page);
    await expandRanking(page);

    await expect(page.getByText("Temporary Pro access")).toBeVisible();
    await expect(page.getByText(/Access until/)).toBeVisible();
    await expect(page.getByText("This is a temporary access grant, not a paid subscription.")).toBeVisible();
    await expect(page.getByText("Pro active")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Manage" })).toHaveCount(0);

    expect(unexpectedRequests).toEqual([]);
  });

  test("IS desktop: manual-only shows the Icelandic truthful copy, no Stjórna button", async ({ page }) => {
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "is" });
    await stubApis(page, { me: manualOnlyMe() }, unexpectedRequests);
    await page.setViewportSize({ width: 1280, height: 900 });

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "is");
    await waitForAllScored(page, "is");
    await expandRankingIs(page);

    await expect(page.getByText("Tímabundinn Pro aðgangur")).toBeVisible();
    await expect(page.getByText(/Aðgangur til/)).toBeVisible();
    await expect(page.getByText("Þetta er tímabundinn aðgangur, ekki greidd áskrift.")).toBeVisible();
    await expect(page.getByText("Pro virkt")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Stjórna" })).toHaveCount(0);

    expect(unexpectedRequests).toEqual([]);
  });

  test("EN desktop: a real paid user keeps the existing Pro status block and Manage button, unchanged", async ({ page }) => {
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { me: paidMe() }, unexpectedRequests);
    await page.setViewportSize({ width: 1280, height: 900 });

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "en");
    await waitForAllScored(page);
    await expandRanking(page);

    await expect(page.getByText("Pro active")).toBeVisible();
    await expect(page.getByRole("button", { name: "Manage" })).toBeVisible();
    await expect(page.getByText("Temporary Pro access")).toHaveCount(0);

    expect(unexpectedRequests).toEqual([]);
  });

  test("IS phone 375 touch smoke: manual-only copy renders correctly, no clipping, no Stjórna button", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 800 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "is" });
    await stubApis(page, { me: manualOnlyMe() }, unexpectedRequests);

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await scrollToRanking(page, "is");
    await waitForAllScored(page, "is");
    await expandRankingIs(page);

    const badge = page.getByText("Tímabundinn Pro aðgangur");
    await badge.scrollIntoViewIfNeeded();
    await expect(badge).toBeInViewport();
    await expect(page.getByRole("button", { name: "Stjórna" })).toHaveCount(0);

    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });
});
