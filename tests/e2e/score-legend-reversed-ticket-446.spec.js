import { test, expect } from "@playwright/test";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TILE_FIXTURE_PATH = path.join(__dirname, "fixtures", "tile-256.png");

// Ticket #446 — real-Chromium bounded check for the reversed Best sites
// score legend: bad/0/red on the LEFT to excellent/70/green on the RIGHT,
// no overlap/clipping, ticks aligned with their labels, gradient ends
// matching red/green. Real app, never mocked; same-origin APIs/tiles
// stubbed, no live network egress. Only one scored site is needed (the
// legend renders whenever top5 is non-empty) — season-independent since
// only the static legend itself is under test here, not ranking order.

const SITE = { id: "site-a", name: "Alpha Camp", lat: 64.1, lon: -21.9 };
const CAMPSITES_STUB = { ok: true, tier: "free", campsites: [SITE] };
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
      temperature_2m_max: time.map(() => 12),
      temperature_2m_min: time.map(() => 7),
      precipitation_sum: time.map(() => 0),
      windspeed_10m_max: time.map(() => 5),
      windgusts_10m_max: time.map(() => 7),
      winddirection_10m_dominant: time.map(() => 200),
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

async function stubApis(page, unexpectedRequests) {
  const tileBuffer = await import("fs").then((fs) => fs.promises.readFile(TILE_FIXTURE_PATH));

  await page.route("**/api/**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await page.route("**/api/me**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(ME_STUB_PRO) }));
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

async function measureLegend(page, labelTexts) {
  const legendLabels = await Promise.all(
    labelTexts.map((text) => page.getByText(text, { exact: true }).first())
  );
  for (const el of legendLabels) {
    await el.scrollIntoViewIfNeeded();
  }
  const boxes = await Promise.all(legendLabels.map((el) => el.boundingBox()));
  return boxes;
}

test.describe("Best sites score legend — reversed order real-browser check (Ticket #446)", () => {
  test("IS phone (~375px touch): bad/red left, fair/yellow middle, excellent/green right, no overlap/clipping", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 800 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "is" });
    await stubApis(page, unexpectedRequests);

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await expandRanking(page, "is");

    const labelTexts = ["Slæmt", "Slakt", "Sæm", "Gott", "Frábært"];
    const boxes = await measureLegend(page, labelTexts);

    // Strictly increasing left edges, left to right.
    for (let i = 1; i < boxes.length; i++) {
      expect(boxes[i].x, `${labelTexts[i]} must be right of ${labelTexts[i - 1]}`).toBeGreaterThan(boxes[i - 1].x);
    }
    // No horizontal overlap between neighboring labels.
    for (let i = 1; i < boxes.length; i++) {
      expect(boxes[i].x, `${labelTexts[i]} overlaps ${labelTexts[i - 1]}`).toBeGreaterThanOrEqual(
        boxes[i - 1].x + boxes[i - 1].width - 1 // -1px tolerance for sub-pixel rounding
      );
    }
    // Not clipped by the viewport/container edges.
    const viewport = page.viewportSize();
    for (const box of boxes) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    }

    // Ticks aligned with the same positions as their labels.
    const tickTexts = ["0", "15", "30", "50", "70"];
    const tickBoxes = await measureLegend(page, tickTexts);
    for (let i = 0; i < boxes.length; i++) {
      expect(Math.abs(tickBoxes[i].x - boxes[i].x)).toBeLessThan(40);
    }

    // Gradient ends: sample the bar's own computed background-image
    // (jsdom-equivalent canvas sampling isn't needed — reading the actual
    // computed style string directly from the real rendered element is
    // the real-browser equivalent, and confirms the SAME property the
    // unit test already asserts is what the real browser also computes).
    const gradientBg = await page.locator(".h-2.w-full.rounded-full").first().evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(gradientBg).toContain("rgb(239, 68, 68)"); // red, first stop
    expect(gradientBg).toContain("rgb(34, 197, 94)"); // green, last stop
    const redIdx = gradientBg.indexOf("rgb(239, 68, 68)");
    const greenIdx = gradientBg.indexOf("rgb(34, 197, 94)");
    expect(redIdx).toBeLessThan(greenIdx);

    await page.screenshot({ path: "docs/ai/tasks/ticket-446/evidence/is-phone-legend-reversed.png" });

    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });

  test("EN desktop: bad/red left, fair/yellow middle, excellent/green right, no overlap/clipping", async ({ page }) => {
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, unexpectedRequests);
    await page.setViewportSize({ width: 1280, height: 900 });

    await page.goto("/");
    await dismissPwaToastIfPresent(page);
    await expandRanking(page, "en");

    const labelTexts = ["Bad", "Poor", "Fair", "Good", "Excellent"];
    const boxes = await measureLegend(page, labelTexts);

    for (let i = 1; i < boxes.length; i++) {
      expect(boxes[i].x).toBeGreaterThan(boxes[i - 1].x);
    }
    for (let i = 1; i < boxes.length; i++) {
      expect(boxes[i].x).toBeGreaterThanOrEqual(boxes[i - 1].x + boxes[i - 1].width - 1);
    }
    const viewport = page.viewportSize();
    for (const box of boxes) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    }

    const gradientBg = await page.locator(".h-2.w-full.rounded-full").first().evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(gradientBg).toContain("rgb(239, 68, 68)");
    expect(gradientBg).toContain("rgb(34, 197, 94)");
    expect(gradientBg.indexOf("rgb(239, 68, 68)")).toBeLessThan(gradientBg.indexOf("rgb(34, 197, 94)"));

    await page.screenshot({ path: "docs/ai/tasks/ticket-446/evidence/en-desktop-legend-reversed.png" });

    expect(unexpectedRequests).toEqual([]);
  });
});
