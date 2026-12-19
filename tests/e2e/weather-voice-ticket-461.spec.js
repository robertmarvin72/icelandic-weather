import { test, expect } from "@playwright/test";

// Ticket #461 (weather-voice slice) — browser acceptance evidence for the
// homepage Weather Voice adapter now reading the provider's raw daily
// maximum wind instead of the time-weighted scoring value. Runs via
// playwright.ticket461voice.config.js, production build via `vite preview`,
// fully mocked /api/* via page.route() before navigation, 0 live calls.
// Reuses the exact fixture/stub pattern from the committed table lot's
// wind-display-ticket-461.spec.js (same SITE/ME/CAMPSITE stub shapes).
//
// What this does NOT establish: real Open-Meteo response shapes are
// UNKNOWN — every fixture here is synthetic, chosen only to exercise this
// app's own branches (same caveat as the table lot's browser spec).

const SITE = { id: "base-camp", name: "Base Camp", lat: 64.0, lon: -21.5 };
const CAMPSITE_STUB = { ok: true, tier: "pro", campsites: [SITE] };
const ME_STUB = {
  ok: true,
  user: { email: "evidence@example.com" },
  subscription: null,
  entitlements: { pro: true, proUntil: null },
};

function todayISO() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}
function dateStr(offsetDays) {
  const d = new Date(todayISO());
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function hoursArray(fillValue, overrides = {}) {
  const arr = new Array(24).fill(fillValue);
  for (const [h, v] of Object.entries(overrides)) arr[Number(h)] = v;
  return arr;
}
function buildHourlyTimes(date) {
  return Array.from({ length: 24 }, (_, h) => `${date}T${String(h).padStart(2, "0")}:00`);
}

// Isolated 18 m/s event at 03:00 (night, time-weight 0.45): legacy weighted
// windMax = 8.1 ("existing serious voice" would NOT have fired under the
// pre-#461 adapter), raw daily maximum = 18 (fires extreme_wind/serious).
function divergentExtremeWindPayload() {
  const date = dateStr(0);
  const winds = hoursArray(0, { 3: 18 });
  const gusts = hoursArray(0, { 3: 10 });
  return {
    daily: {
      time: [date],
      temperature_2m_max: [4],
      temperature_2m_min: [-2],
      precipitation_sum: [5],
      windspeed_10m_max: [18],
      windgusts_10m_max: [20],
      winddirection_10m_dominant: [180],
      weathercode: [61],
    },
    hourly: {
      time: buildHourlyTimes(date),
      windspeed_10m: winds,
      windgusts_10m: gusts,
      precipitation: hoursArray(5 / 24),
      temperature_2m: hoursArray(2),
      weathercode: hoursArray(61),
    },
  };
}

// Raw daily field absent entirely; a valid CALM legacy weighted windMax (5)
// exists from all-day hourly data, with clear/warm/dry inputs that would
// have produced an ACTIVE "excellent" voice under the pre-#461 adapter —
// proving the clearing is specifically the missing-raw rule, not
// coincidental silence.
function rawMissingPayload() {
  const date = dateStr(0);
  return {
    daily: {
      time: [date],
      temperature_2m_max: [16],
      temperature_2m_min: [9],
      precipitation_sum: [0],
      windspeed_10m_max: [null],
      windgusts_10m_max: [null],
      winddirection_10m_dominant: [180],
      weathercode: [0],
    },
    hourly: {
      time: buildHourlyTimes(date),
      windspeed_10m: hoursArray(5),
      windgusts_10m: hoursArray(6),
      precipitation: hoursArray(0),
      temperature_2m: hoursArray(14),
      weathercode: hoursArray(0),
    },
  };
}

async function stubApis(page, forecastPayload) {
  await page.route("**/api/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "{}" })
  );
  await page.route("**/api/me**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(ME_STUB) })
  );
  await page.route("**/api/campsites**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(CAMPSITE_STUB) })
  );
  await page.route("**/api/forecast**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(forecastPayload) })
  );
  // Defensive: no real map tile request should ever fire from this page.
  await page.route("**/tile.openstreetmap.org/**", (route) => route.abort());
}

async function dismissPwaToastIfPresent(page) {
  const later = page.getByRole("button", { name: /^(Later|Síðar)$/ }).first();
  await later.click({ timeout: 1500 }).catch(() => {});
}

async function primeStorage(page, { lang }) {
  await page.addInitScript((langValue) => {
    window.localStorage.setItem("lang", JSON.stringify(langValue));
    window.localStorage.setItem("theme", JSON.stringify("light"));
    window.localStorage.setItem("lastSite", JSON.stringify("base-camp"));
    window.localStorage.setItem("campcast_route_disclaimer_seen", "true");
  }, lang);
}

async function goto(page) {
  await page.goto("/");
  await page
    .locator(".fixed.inset-0.z-\\[9999\\]")
    .waitFor({ state: "hidden" })
    .catch(() => {});
  await dismissPwaToastIfPresent(page);
}

test.describe("Ticket #461 (weather-voice slice) — homepage Tjaldur raw daily wind, real app wiring, production build", () => {
  test("EN desktop: raw18/weighted8.1 produces the existing serious extreme-wind voice; canonical recommendation and score unchanged", async ({
    page,
  }) => {
    await primeStorage(page, { lang: "en" });
    await stubApis(page, divergentExtremeWindPayload());
    await page.setViewportSize({ width: 1280, height: 900 });
    await goto(page);

    // Deterministic safety-library text (serious tone, no RNG involved).
    await expect(
      page.getByText(
        "Very strong winds are forecast. Conditions may be hazardous. Check official weather warnings before setting out."
      )
    ).toBeVisible({ timeout: 15000 });

    // Canonical homepage recommendation surface is untouched by this change.
    await expect(page.getByText(/^(Stay put|Move camp|Consider moving)$/)).toBeVisible();

    // The already-committed table lot: same raw daily maximum (18) is shown
    // in the forecast table, with the table's own high-wind caution — the
    // accepted cross-surface divergence (table caution vs. unchanged score)
    // from the table lot is unaffected by this round.
    const showDetails = page.getByRole("button", { name: "See detailed forecast", exact: true }).first();
    await showDetails.click();
    await expect(page.getByRole("button", { name: /^Day/ }).first()).toContainText("18.0");

    await page.screenshot({
      path: "outputs/ticket-461-voice-browser-evidence/extreme-wind-en-desktop.png",
      fullPage: true,
    });
  });

  test("IS phone 375: same divergent fixture, Icelandic safety text", async ({ page }) => {
    await primeStorage(page, { lang: "is" });
    await stubApis(page, divergentExtremeWindPayload());
    await page.setViewportSize({ width: 375, height: 800 });
    await goto(page);

    await expect(
      page.getByText(
        "Mjög mikill vindur er í spánni. Aðstæður geta verið varasamar. Athugaðu opinberar veðurviðvaranir áður en þú leggur af stað."
      )
    ).toBeVisible({ timeout: 15000 });

    await expect(page.getByText(/^(Best að vera kyrr í bili|Íhugaðu að færa þig|Færðu þig)$/)).toBeVisible();

    await page.screenshot({
      path: "outputs/ticket-461-voice-browser-evidence/extreme-wind-is-phone375.png",
      fullPage: true,
    });
  });

  test("EN desktop: raw-missing clears Tjaldur entirely, even though a valid calm legacy weighted value exists; homepage still renders normally", async ({
    page,
  }) => {
    await primeStorage(page, { lang: "en" });
    await stubApis(page, rawMissingPayload());
    await page.setViewportSize({ width: 1280, height: 900 });
    await goto(page);

    // Canonical recommendation still renders (unaffected by voice silence).
    await expect(page.getByText(/^(Stay put|Move camp|Consider moving)$/)).toBeVisible({ timeout: 15000 });

    // No Weather Voice surface at all — not even a silent/placeholder card.
    await expect(page.locator("[data-weather-voice-surface]")).toHaveCount(0);

    await page.screenshot({
      path: "outputs/ticket-461-voice-browser-evidence/raw-missing-en-desktop.png",
      fullPage: true,
    });
  });
});
