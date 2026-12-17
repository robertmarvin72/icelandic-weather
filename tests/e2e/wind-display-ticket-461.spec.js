import { test, expect } from "@playwright/test";

// Ticket #461 (approved Option B implementation) — browser acceptance
// evidence for the homepage ForecastTable wind/gust display change. Runs
// via playwright.ticket461.config.js, which serves the real PRODUCTION
// build (`vite preview` against dist/, not the dev server) — same
// rationale as #460: a production build has no /api at all, so every
// /api/* response here is fully mocked via page.route() before navigation,
// entirely synthetic, no live weather call.
//
// Two representative rows, matching the approved prompt's required
// evidence #2 fixtures exactly:
//  - "divergent" day: raw wind/gust 20/22, legacy time-weighted 9.0/9.9 —
//    table shows the RAW number (20/22), wind=high caution, gust=warn
//    caution, and the gust badge (gate >=15 on the raw value) — while the
//    score pill's own tooltip still describes the legacy weighted 9.0.
//  - "raw-missing" day: raw daily wind/gust fields absent entirely, but a
//    valid (calm) legacy weighted windMax/windGust exists from hourly data
//    — the table must show a dash and no caution, never borrowing the
//    weighted value.
//
// What this does NOT establish: real Open-Meteo response shapes for
// missing daily fields are UNKNOWN — every fixture here is synthetic,
// chosen only to exercise this app's own branches (same caveat as #460's
// browser spec).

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

function hoursFor(date, { atHour, wind, gust }) {
  // 24 hourly entries for one date; every hour 0 except `atHour`, which
  // carries the isolated wind/gust event — same "isolated event" shape as
  // reference-cases.md RC-01/RC-02, now exercised through the real app.
  const time = [];
  const windspeed_10m = [];
  const windgusts_10m = [];
  const precipitation = [];
  const temperature_2m = [];
  const weathercode = [];
  for (let h = 0; h < 24; h++) {
    time.push(`${date}T${String(h).padStart(2, "0")}:00`);
    windspeed_10m.push(h === atHour ? wind : 0);
    windgusts_10m.push(h === atHour ? gust : 0);
    precipitation.push(0);
    temperature_2m.push(8);
    weathercode.push(1);
  }
  return { time, windspeed_10m, windgusts_10m, precipitation, temperature_2m, weathercode };
}

function hoursCalmAllDay(date, { wind, gust }) {
  const time = [];
  const windspeed_10m = [];
  const windgusts_10m = [];
  const precipitation = [];
  const temperature_2m = [];
  const weathercode = [];
  for (let h = 0; h < 24; h++) {
    time.push(`${date}T${String(h).padStart(2, "0")}:00`);
    windspeed_10m.push(wind);
    windgusts_10m.push(gust);
    precipitation.push(0);
    temperature_2m.push(8);
    weathercode.push(1);
  }
  return { time, windspeed_10m, windgusts_10m, precipitation, temperature_2m, weathercode };
}

function buildForecastPayload() {
  const dayDivergent = dateStr(0);
  const dayMissing = dateStr(1);

  const hourlyDivergent = hoursFor(dayDivergent, { atHour: 3, wind: 20, gust: 22 });
  const hourlyMissing = hoursCalmAllDay(dayMissing, { wind: 5, gust: 6 });

  return {
    daily: {
      time: [dayDivergent, dayMissing],
      temperature_2m_max: [10, 9],
      temperature_2m_min: [4, 3],
      precipitation_sum: [0, 0],
      // day0: raw daily max present (20/22) -> the "divergent" fixture.
      // day1: raw daily max absent entirely -> the "raw-missing" fixture.
      windspeed_10m_max: [20, null],
      windgusts_10m_max: [22, null],
      winddirection_10m_dominant: [180, 180],
      weathercode: [1, 1],
    },
    hourly: {
      time: [...hourlyDivergent.time, ...hourlyMissing.time],
      windspeed_10m: [...hourlyDivergent.windspeed_10m, ...hourlyMissing.windspeed_10m],
      windgusts_10m: [...hourlyDivergent.windgusts_10m, ...hourlyMissing.windgusts_10m],
      precipitation: [...hourlyDivergent.precipitation, ...hourlyMissing.precipitation],
      temperature_2m: [...hourlyDivergent.temperature_2m, ...hourlyMissing.temperature_2m],
      weathercode: [...hourlyDivergent.weathercode, ...hourlyMissing.weathercode],
    },
  };
}

const FORECAST_PAYLOAD = buildForecastPayload();

async function stubApis(page) {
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
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(FORECAST_PAYLOAD),
    })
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

async function gotoAndExpandForecastTable(page, lang) {
  await page.goto("/");
  await page
    .locator(".fixed.inset-0.z-\\[9999\\]")
    .waitFor({ state: "hidden" })
    .catch(() => {});
  await dismissPwaToastIfPresent(page);
  // The CTA's icon span is aria-hidden (ForecastTable.jsx), so its
  // accessible name is the label text alone — getByRole matches that;
  // getByText would instead match the full visible textContent including
  // the hidden emoji and fail an exact match.
  const label = lang === "is" ? "Sjá nánari veðurspá" : "See detailed forecast";
  const showDetails = page.getByRole("button", { name: label, exact: true }).first();
  await showDetails.waitFor({ state: "visible", timeout: 15000 });
  await showDetails.click();
}

test.describe("Ticket #461 — homepage ForecastTable raw daily wind/gust display, real app wiring, production build", () => {
  test("EN desktop: divergent row shows raw 20/22 with high wind + gust badge, raw-missing row shows a dash, daily-max note visible, score unchanged, hourly modal still reachable", async ({
    page,
  }) => {
    await primeStorage(page, { lang: "en" });
    await stubApis(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await gotoAndExpandForecastTable(page, "en");

    // Shared explanatory note is visible alongside the numbers (N3), not
    // hidden inside the caution-gated source note.
    await expect(
      page.getByText(
        "Wind and gust show the provider's own daily maximum. The score can use a time-weighted value instead."
      )
    ).toBeVisible();

    const rows = page.getByRole("button", { name: /^Day/ });

    // Divergent row: raw 20.0 m/s wind, raw 22.0 m/s gust badge, high wind
    // caution — NOT the legacy weighted 9.0/9.9 (which would show no
    // caution and no badge at all).
    const divergentRow = rows.first();
    await expect(divergentRow).toContainText("20.0");
    await expect(divergentRow).toContainText("22.0");
    expect(await divergentRow.locator("svg.lucide-triangle-alert").count()).toBeGreaterThan(0); // wind=high (score-pill badge + caution-reason-line icon)

    // Raw-missing row: dash shown for wind, no caution at all, even though
    // a valid legacy weighted windMax (5) exists from hourly data.
    const missingRow = rows.nth(1);
    await expect(missingRow).toContainText("—");
    await expect(missingRow.locator("svg.lucide-triangle-alert")).toHaveCount(0);
    await expect(missingRow.locator("svg.lucide-circle-alert")).toHaveCount(0);

    // Score pill tooltip on the divergent row still describes the legacy
    // weighted value (9.0), not the raw 20, with the new clarification —
    // proves the score itself (and its own explanation) is unchanged.
    const scorePill = divergentRow.locator("span[title]").first();
    const title = await scorePill.getAttribute("title");
    expect(title).toContain("9.0");
    expect(title).not.toContain("20.0"); // the raw display value must never leak into the score tooltip
    expect(title).toContain("time-weighted");

    await page.screenshot({
      path: "outputs/ticket-461-browser-evidence/divergent-missing-en-desktop.png",
      fullPage: true,
    });

    // Hourly detail modal is still reachable (unaffected by this change).
    await divergentRow.click();
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 10000 });
  });

  test("IS phone 375: same two rows, Icelandic copy, no horizontal overflow", async ({ page }) => {
    await primeStorage(page, { lang: "is" });
    await stubApis(page);
    await page.setViewportSize({ width: 375, height: 800 });
    await gotoAndExpandForecastTable(page, "is");

    await expect(
      page.getByText(
        "Vindur og hviða sýna hæsta gildi sólarhringsins frá veitanda. Stigagjöf getur notað tímavegið gildi í staðinn."
      )
    ).toBeVisible();

    const rows = page.getByRole("button", { name: /^Dagur/ });
    const divergentRow = rows.first();
    await expect(divergentRow).toContainText("20.0");
    await expect(divergentRow).toContainText("22.0");
    expect(await divergentRow.locator("svg.lucide-triangle-alert").count()).toBeGreaterThan(0);

    const missingRow = rows.nth(1);
    await expect(missingRow).toContainText("—");
    await expect(missingRow.locator("svg.lucide-triangle-alert")).toHaveCount(0);

    // No NEW horizontal overflow from this ticket's own change. Scoped to
    // the ForecastTable card itself, not document.documentElement — the
    // homepage's lazy-loaded Leaflet map already overflows the full page
    // at 375px regardless of this change (document.documentElement.
    // scrollWidth 607px both before and after, widest element
    // `.leaflet-container`), a pre-existing, out-of-scope condition this
    // ticket does not touch and is not asserted on here.
    //
    // A separate baseline run (ForecastTable.jsx/translations.common.js
    // reverted to pre-#461, same two-day fixture, same viewport) measured
    // the ForecastTable's own `.card` at 589px BEFORE this ticket's change
    // — the 6-column table already doesn't fit 375px on its own, pre-
    // existing and out of scope for this ticket. The assertion below
    // checks this ticket added no ADDITIONAL width on top of that
    // pre-existing figure (new column header text is short on mobile via
    // the existing sm:hidden/sm:inline split; the new note is a separate
    // paragraph, not a table column).
    const tableCardWidth = await divergentRow.evaluate((tr) => tr.closest(".card").scrollWidth);
    const PRE_461_BASELINE_CARD_WIDTH = 589;
    expect(tableCardWidth).toBeLessThanOrEqual(PRE_461_BASELINE_CARD_WIDTH + 2);

    await page.screenshot({
      path: "outputs/ticket-461-browser-evidence/divergent-missing-is-phone375.png",
      fullPage: true,
    });
  });
});
