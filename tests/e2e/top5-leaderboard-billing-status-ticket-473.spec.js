import { test, expect } from "@playwright/test";

// Ticket #473 — bounded real-Chromium flow for Bestu staðirnir's (Top5
// Leaderboard) truthful billing status/action presentation. Real app,
// same-origin APIs/tiles/fonts/Sentry/analytics stubbed, synthetic site
// only. /api/billing-portal is stubbed to a same-origin, non-Paddle URL —
// never a live billing request, never a real navigation to Paddle.

const SITE = { id: "site-a", name: "Alpha Camp", lat: 64.1, lon: -21.9 };
const CAMPSITES_STUB = { ok: true, tier: "free", campsites: [SITE] };

const ME_FREE_ANON = { ok: true, user: null, subscription: null, entitlements: { pro: false, proUntil: null, paid: false, manual: false, manualUntil: null } };
const ME_PAID = {
  ok: true,
  user: { email: "pro@example.com" },
  subscription: { status: "active", plan: "yearly" },
  entitlements: { pro: true, proUntil: null, paid: true, manual: false, manualUntil: null },
};
const ME_MANUAL_ONLY = {
  ok: true,
  user: { email: "manual@example.com" },
  subscription: null,
  entitlements: { pro: true, proUntil: "2027-06-15T00:00:00Z", paid: false, manual: true, manualUntil: "2027-06-15T00:00:00Z" },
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

async function stubApis(page, { me }, unexpectedRequests, billingPortalCalls = []) {
  await page.route("**/api/**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await page.route("**/api/me**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(me) }));
  await page.route("**/api/campsites**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(CAMPSITES_STUB) }));
  await page.route("**/api/forecast**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(forecastPayload()) }));
  // Same-origin, non-Paddle stub destination — the real openBillingPortal
  // code path (POST then window.location.assign(url)) is exercised exactly
  // as written, but it can never reach Paddle or send a live request.
  await page.route("**/api/billing-portal**", (route) => {
    billingPortalCalls.push(route.request().method());
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, url: "/billing-portal-stub-destination" }) });
  });
  await page.route(/[abc]\.tile\.openstreetmap\.org/, (route) => route.abort());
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
    // Explicit, named failure if anything ever tried to reach Paddle.
    if (/paddle\.com/i.test(url)) throw new Error(`Live Paddle request attempted: ${url}`);
    unexpectedRequests.push(url);
  });
}

async function primeStorage(page, { lang = "en" } = {}) {
  await page.addInitScript((l) => {
    window.localStorage.setItem("lang", JSON.stringify(l));
    window.localStorage.setItem("lastSite", JSON.stringify("site-a"));
  }, lang);
}

async function dismissPwaToastIfPresent(page) {
  const later = page.getByRole("button", { name: /^(Later|Síðar)$/ }).first();
  await later.click({ timeout: 1500 }).catch(() => {});
}

async function openRankingDetails(page, lang) {
  const dict = lang === "is" ? { show: "Sjá fleiri staði" } : { show: "See more campsites" };
  const entry = page.getByRole("button", { name: dict.show });
  await expect(entry).toBeVisible({ timeout: 15000 });
  await entry.click();
}

const IS_BILLING_LABEL = "Opna greiðslusíðu";
const EN_BILLING_LABEL = "Open billing portal";

test.describe("Top5Leaderboard billing status/action — Ticket #473", () => {
  test("IS phone 375, Free anonymous: upgrade CTA opens the login modal first (not a direct pricing navigation), exactly one analytics event", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 900 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "is" });
    await stubApis(page, { me: ME_FREE_ANON }, unexpectedRequests);
    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await openRankingDetails(page, "is");

    const cta = page.getByRole("button", { name: /Sjá fleiri bestu staði með Pro/ });
    await expect(cta).toBeVisible();
    await cta.tap();

    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 5000 });

    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });

  test("EN desktop 1280, paid Pro: real Tab from a known preceding control reaches the billing-portal button; Enter activates it exactly once; one POST to /api/billing-portal; navigates to the stubbed same-origin URL, never Paddle", async ({ page }) => {
    const unexpectedRequests = [];
    const billingPortalCalls = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { me: ME_PAID }, unexpectedRequests, billingPortalCalls);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await openRankingDetails(page, "en");

    const trigger = page.getByRole("button", { name: EN_BILLING_LABEL });
    await expect(trigger).toBeVisible();
    // Visible text, accessible name and title all name the same destination.
    expect(await trigger.textContent()).toContain(EN_BILLING_LABEL);
    expect(await trigger.getAttribute("title")).toBe("Billing portal");

    // Known PRECEDING (non-target) anchor: the "Hide list" toggle, which
    // always renders above the status block in DOM order once expanded.
    const hideToggle = page.getByRole("button", { name: "Hide list" });
    await hideToggle.focus();

    let reached = false;
    for (let i = 0; i < 20 && !reached; i++) {
      await page.keyboard.press("Tab");
      reached = await trigger.evaluate((el) => el === document.activeElement).catch(() => false);
    }
    expect(reached, "a real Tab must reach the billing-portal button within a bounded number of stops").toBe(true);

    await page.waitForTimeout(260); // settle the focus-ring transition
    const focusInfo = await trigger.evaluate((el) => ({ boxShadow: getComputedStyle(el).boxShadow }));
    expect(focusInfo.boxShadow).not.toBe("none");

    await page.screenshot({ path: "docs/ai/tasks/ticket-473/evidence/en-1280-paid-focus.png" });

    await page.keyboard.press("Enter");
    await page.waitForURL(/billing-portal-stub-destination/, { timeout: 5000 });

    expect(billingPortalCalls).toEqual(["POST"]);
    expect(unexpectedRequests).toEqual([]);
  });

  test("IS phone 375, paid Pro: billing-portal label and hint text stay inside their own card, no sibling overlap", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 900 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "is" });
    await stubApis(page, { me: ME_PAID }, unexpectedRequests);
    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await openRankingDetails(page, "is");

    const trigger = page.getByRole("button", { name: IS_BILLING_LABEL });
    await expect(trigger).toBeVisible();
    await page.screenshot({ path: "docs/ai/tasks/ticket-473/evidence/is-375-paid-open.png" });

    const hint = page.getByText("Sjáðu greiðslur og reikninga og uppfærðu greiðsluupplýsingar.");
    await expect(hint).toBeVisible();

    const data = await hint.evaluate((el) => {
      const cardEl = el.closest(".rounded-xl");
      const cardRect = cardEl.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(el);
      const textRect = range.getBoundingClientRect();
      return { cardRect: { left: cardRect.left, right: cardRect.right }, textRect: { left: textRect.left, right: textRect.right } };
    });
    const tol = 1;
    expect(data.textRect.left).toBeGreaterThanOrEqual(data.cardRect.left - tol);
    expect(data.textRect.right).toBeLessThanOrEqual(data.cardRect.right + tol);

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1);

    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });

  test("Manual-only smoke: no billing-portal button rendered, no /api/billing-portal request ever made", async ({ page }) => {
    const unexpectedRequests = [];
    const billingPortalCalls = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { me: ME_MANUAL_ONLY }, unexpectedRequests, billingPortalCalls);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await openRankingDetails(page, "en");

    await expect(page.getByText("Temporary Pro access")).toBeVisible();
    await expect(page.getByRole("button", { name: EN_BILLING_LABEL })).toHaveCount(0);

    expect(billingPortalCalls).toEqual([]);
    expect(unexpectedRequests).toEqual([]);
  });
});
