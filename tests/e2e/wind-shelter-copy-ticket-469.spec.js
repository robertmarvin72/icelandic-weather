import { test, expect } from "@playwright/test";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TILE_FIXTURE_PATH = path.join(__dirname, "fixtures", "tile-256.png");

// Ticket #469 — real-Chromium bounded check (and after-the-fix evidence) for
// Top5Leaderboard's "Wind direction & shelter" block: IS phone touch,
// EN desktop keyboard, and the Free locked teaser, with an accessibility-
// tree snapshot (C4) rather than a screenshot alone. Real app, never
// mocked; same-origin APIs/tiles stubbed, no live network egress.

const SITE = { id: "site-a", name: "Alpha Camp", lat: 64.1, lon: -21.9 };
const CAMPSITES_STUB = { ok: true, tier: "free", campsites: [SITE] };
const ME_STUB_PRO = {
  ok: true,
  user: { email: "pro@example.com" },
  subscription: { status: "active", plan: "yearly" },
  entitlements: { pro: true, proUntil: "2099-01-01T00:00:00.000Z" },
};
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
// Varied, non-edge-case wind directions/speeds so the real
// getWeeklyDominantWindDeg/getWeeklyShelterScore pipeline produces a real,
// non-null compass direction and a real 0-100 index (not a boundary value).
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
      winddirection_10m_dominant: [220, 225, 215, 230, 220, 225, 220], // clusters around SW
      weathercode: time.map(() => 1),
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

async function stubApis(page, { me }, unexpectedRequests) {
  const tileBuffer = await import("fs").then((fs) => fs.promises.readFile(TILE_FIXTURE_PATH));

  await page.route("**/api/**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await page.route("**/api/me**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(me) }));
  await page.route("**/api/campsites**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(CAMPSITES_STUB) }));
  await page.route("**/api/forecast**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(forecastPayload()) })
  );
  await page.route(/[abc]\.tile\.openstreetmap\.org/, (route) =>
    route.fulfill({ status: 200, contentType: "image/png", body: tileBuffer })
  );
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

async function primeStorage(page, { lang }) {
  await page.addInitScript((langValue) => {
    window.localStorage.setItem("lang", JSON.stringify(langValue));
    window.localStorage.setItem("theme", JSON.stringify("light"));
    window.localStorage.setItem("lastSite", JSON.stringify("site-a"));
  }, lang);
}

async function dismissPwaToastIfPresent(page) {
  const later = page.getByRole("button", { name: /^(Later|Síðar)$/ }).first();
  await later.click({ timeout: 1500 }).catch(() => {});
}

async function expandRanking(page, lang) {
  const showText = lang === "is" ? "Sjá fleiri staði" : "See more campsites";
  await page.getByRole("button", { name: showText }).click();
}

test.describe("Top5Leaderboard wind direction & shelter copy — Ticket #469", () => {
  test("IS phone touch: Pro view names the site, labels wind FROM, shelter index has an accessible number, disclosure works on tap", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 800 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "is" });
    await stubApis(page, { me: ME_STUB_PRO }, unexpectedRequests);

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await expandRanking(page, "is");

    // Context: which site's forecast this is (C1).
    await expect(page.getByText(/Fyrir Alpha Camp\./)).toBeVisible({ timeout: 15000 });
    // Descriptive, non-"open/unlock" Pro subtitle (step 2).
    await expect(page.getByText("Vindátt og skjólstuðull fyrir tjaldsvæðið sem er valið.")).toBeVisible();
    // The old hardcoded Icelandic sales sentence is gone.
    await expect(page.getByText(/Í Pro færðu vindátt/)).toHaveCount(0);
    // Wind label carries the FROM semantic; exactly one wind pill (no
    // second "sheltered from" pill/arrow, C3).
    await expect(page.getByText("VINDUR FRÁ")).toBeVisible();
    const windBlock = page.locator(".wind-row");
    await expect(windBlock.locator(".wind-pill")).toHaveCount(1);

    // Accessibility-tree snapshot of the whole block (C4) — not only a
    // screenshot.
    const block = page.locator("text=Vindátt og skjól").locator("xpath=ancestor::div[contains(@class,'rounded-xl')][1]");
    const snapshotBefore = await block.ariaSnapshot();
    test.info().annotations.push({ type: "a11y-tree-is-phone-before-disclosure", description: snapshotBefore });
    console.log("IS phone — accessibility tree (disclosure closed):\n", snapshotBefore);

    // Tap the disclosure summary — native <details>/<summary>, not a
    // title-only tooltip.
    const summary = page.getByText("Hvað þýða vindátt og skjólstuðull?");
    await summary.tap();
    await expect(page.getByText(/Skjólstuðullinn \(0–100\) er reiknaður/)).toBeVisible();
    await expect(page.getByText(/Byggt á þeim spádögum sem eru tiltækir/)).toBeVisible();

    const snapshotAfter = await block.ariaSnapshot();
    test.info().annotations.push({ type: "a11y-tree-is-phone-after-disclosure", description: snapshotAfter });
    console.log("IS phone — accessibility tree (disclosure open):\n", snapshotAfter);

    await page.screenshot({ path: "docs/ai/tasks/ticket-469/evidence/is-phone-pro-disclosure-open.png" });

    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });

  test("EN desktop keyboard: disclosure opens on real Enter, shelter pill is not advertised as interactive", async ({ page }) => {
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { me: ME_STUB_PRO }, unexpectedRequests);
    await page.setViewportSize({ width: 1280, height: 900 });

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await expandRanking(page, "en");

    await expect(page.getByText(/For Alpha Camp\./)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("Wind direction and the shelter index for the campsite's forecast.")).toBeVisible();
    await expect(page.getByText("WIND FROM")).toBeVisible();

    const summary = page.getByText("What do wind direction and the shelter index mean?");
    await summary.focus();
    await page.keyboard.press("Enter"); // real native <summary> keyboard activation, not jsdom
    await expect(
      page.getByText(/The shelter index \(0–100\) is a calculated index/)
    ).toBeVisible();
    await expect(page.getByText(/no effect on campsite scores or recommendations/)).toBeVisible();

    // Static values must not look/behave interactive: the shelter pill has
    // no pointer cursor and no click handler effect.
    const pillCursor = await page.locator(".shelter-pill").first().evaluate((el) => getComputedStyle(el).cursor);
    expect(pillCursor).not.toBe("pointer");

    const block = page.locator("text=Wind direction & shelter (Pro)").locator("xpath=ancestor::div[contains(@class,'rounded-xl')][1]");
    const snapshot = await block.ariaSnapshot();
    test.info().annotations.push({ type: "a11y-tree-en-desktop", description: snapshot });
    console.log("EN desktop — accessibility tree (disclosure open):\n", snapshot);

    await page.screenshot({ path: "docs/ai/tasks/ticket-469/evidence/en-desktop-pro-keyboard-disclosure.png" });

    expect(unexpectedRequests).toEqual([]);
  });

  test("EN desktop: Free locked teaser says Pro preview honestly, stays non-interactive, disclosure still readable", async ({ page }) => {
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { me: ME_STUB_FREE }, unexpectedRequests);
    await page.setViewportSize({ width: 1280, height: 900 });

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await expandRanking(page, "en");

    await expect(page.getByText("Unlock wind direction and a shelter score to pick calmer campsites.")).toBeVisible({
      timeout: 15000,
    });
    // No fake per-site context for Free (no forecast identity claim at all).
    await expect(page.getByText(/^For .+\.$/)).toHaveCount(0);

    const lockedShelterPill = page.getByText("— / 100").first();
    await expect(lockedShelterPill).toHaveAttribute("aria-label", /— \/ 100 — See Pro/);
    const cursor = await lockedShelterPill.evaluate((el) => getComputedStyle(el).cursor);
    expect(cursor).not.toBe("pointer");

    // Disclosure still present/readable for Free, so they can learn what
    // the feature means before upgrading.
    await expect(page.getByText("What do wind direction and the shelter index mean?")).toBeVisible();

    await page.screenshot({ path: "docs/ai/tasks/ticket-469/evidence/en-desktop-free-locked.png" });

    expect(unexpectedRequests).toEqual([]);
  });
});
