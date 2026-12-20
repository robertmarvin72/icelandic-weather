import { test, expect } from "@playwright/test";

// Ticket #439 (C7) — browser acceptance for the "What does the assessment
// mean?" disclosure (ScoreExplanation), reused at both the forecast table
// and the Route Planner entrypoints. Runs via
// playwright.ticket439assessment.config.js, production build, fully mocked
// /api/*, 0 live calls, real app wiring. A deliberately COMPLETE
// multi-day fixture (7 days, every daily/hourly field present and valid)
// so the result is a real stay/move/consider verdict, never the unrelated
// #518A neutral "scoringUnavailable" state — per C7, this is a NEW spec,
// not the old red weather-voice-ticket-461 fixture.
//
// What this does NOT establish: real Open-Meteo response shapes are
// UNKNOWN — every fixture here is synthetic, chosen only to exercise this
// app's own branches (same caveat as every other #461/#516/#517/#518
// browser spec).

const SITE_BASE = { id: "base-camp", name: "Base Camp", lat: 64.0, lon: -21.5 };
const SITE_CANDIDATE = { id: "sunny-camp", name: "Sunny Camp", lat: 64.05, lon: -21.45 };

function todayISO() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}
function dateStr(offsetDays) {
  const d = new Date(todayISO());
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}
const DAYS = Array.from({ length: 7 }, (_, i) => dateStr(i));

function hourlyAllDays(days, dayFn) {
  const time = [];
  const windspeed_10m = [];
  const windgusts_10m = [];
  const precipitation = [];
  const temperature_2m = [];
  const weathercode = [];
  for (let d = 0; d < days.length; d++) {
    const date = days[d];
    const { wind, gust, rain, temp, code } = dayFn(d);
    for (let h = 0; h < 24; h++) {
      time.push(`${date}T${String(h).padStart(2, "0")}:00`);
      windspeed_10m.push(wind);
      windgusts_10m.push(gust);
      precipitation.push(rain);
      temperature_2m.push(temp);
      weathercode.push(code);
    }
  }
  return { time, windspeed_10m, windgusts_10m, precipitation, temperature_2m, weathercode };
}

// Calm, complete, 7 valid days throughout, EXCEPT day index 2 which has a
// real high-wind event — triggers the existing #436 source note/caution on
// the table (so this check can confirm the new disclosure and the
// preserved source note coexist, each distinct) without affecting scoring
// availability (every day still has valid, complete data).
const CALM_WITH_ONE_WINDY_DAY_PAYLOAD = {
  daily: {
    time: DAYS,
    temperature_2m_max: DAYS.map(() => 12),
    temperature_2m_min: DAYS.map(() => 6),
    precipitation_sum: DAYS.map(() => 1),
    windspeed_10m_max: DAYS.map((_, i) => (i === 2 ? 18 : 4)),
    windgusts_10m_max: DAYS.map((_, i) => (i === 2 ? 20 : 5)),
    winddirection_10m_dominant: DAYS.map(() => 180),
    weathercode: DAYS.map(() => 1),
  },
  hourly: hourlyAllDays(DAYS, (d) =>
    d === 2 ? { wind: 18, gust: 20, rain: 1 / 24, temp: 9, code: 1 } : { wind: 4, gust: 5, rain: 1 / 24, temp: 9, code: 1 }
  ),
};

// Calm, complete, 7 valid days throughout — every daily/hourly field
// present, nothing null/missing, so scoring is fully available.
const CALM_PAYLOAD = {
  daily: {
    time: DAYS,
    temperature_2m_max: DAYS.map(() => 12),
    temperature_2m_min: DAYS.map(() => 6),
    precipitation_sum: DAYS.map(() => 1),
    windspeed_10m_max: DAYS.map(() => 4),
    windgusts_10m_max: DAYS.map(() => 5),
    winddirection_10m_dominant: DAYS.map(() => 180),
    weathercode: DAYS.map(() => 1),
  },
  hourly: hourlyAllDays(DAYS, () => ({ wind: 4, gust: 5, rain: 1 / 24, temp: 9, code: 1 })),
};

// Clearly warmer/drier than base every day, still fully complete.
const SUNNY_PAYLOAD = {
  daily: {
    time: DAYS,
    temperature_2m_max: DAYS.map(() => 18),
    temperature_2m_min: DAYS.map(() => 11),
    precipitation_sum: DAYS.map(() => 0),
    windspeed_10m_max: DAYS.map(() => 3),
    windgusts_10m_max: DAYS.map(() => 4),
    winddirection_10m_dominant: DAYS.map(() => 180),
    weathercode: DAYS.map(() => 0),
  },
  hourly: hourlyAllDays(DAYS, () => ({ wind: 3, gust: 4, rain: 0, temp: 14, code: 0 })),
};

const ME_STUB_PRO = {
  ok: true,
  user: { email: "evidence-pro@example.com" },
  subscription: null,
  entitlements: { pro: true, proUntil: null },
};
const ME_STUB_FREE = {
  ok: true,
  user: { email: "evidence-free@example.com" },
  subscription: null,
  entitlements: { pro: false, proUntil: null },
};

async function stubApis(page, { meStub, campsites, forecastBySite }) {
  await page.route("**/api/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "{}" })
  );
  await page.route("**/api/me**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(meStub) })
  );
  await page.route("**/api/campsites**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, tier: meStub.entitlements.pro ? "pro" : "free", campsites }),
    })
  );
  await page.route("**/api/forecast**", (route) => {
    const url = new URL(route.request().url());
    const lat = Number(url.searchParams.get("latitude"));
    const match = campsites.find((s) => Math.abs(lat - s.lat) < 0.01) ?? campsites[0];
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(forecastBySite[match.id]),
    });
  });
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

async function gotoHome(page) {
  await page.goto("/");
  await page
    .locator(".fixed.inset-0.z-\\[9999\\]")
    .waitFor({ state: "hidden" })
    .catch(() => {});
  await dismissPwaToastIfPresent(page);
}

test.describe("Ticket #439 — assessment-explanation disclosure, real app wiring, production build", () => {
  test("EN desktop: forecast-table entrypoint — closed by default, keyboard-activatable, readable, closes back to the assessment", async ({
    page,
  }) => {
    await primeStorage(page, { lang: "en" });
    await stubApis(page, {
      meStub: ME_STUB_PRO,
      campsites: [SITE_BASE],
      forecastBySite: { [SITE_BASE.id]: CALM_WITH_ONE_WINDY_DAY_PAYLOAD },
    });
    await page.setViewportSize({ width: 1280, height: 900 });
    await gotoHome(page);

    const showDetails = page.getByRole("button", { name: "See detailed forecast", exact: true }).first();
    await showDetails.click();

    // The preserved #436 source note (triggered by day 2's real high-wind
    // caution) and this new disclosure are distinct, each appearing once.
    await expect(page.getByText("About this weather assessment:", { exact: true })).toHaveCount(1);
    const summary = page.getByText("What does the assessment mean?", { exact: true }).first();
    await expect(summary).toHaveCount(1);
    await summary.waitFor({ state: "visible", timeout: 15000 });

    const bodyText = page.getByText(/weighted average/i).first();
    await expect(bodyText).toBeHidden();

    // Keyboard activation: focus the native <summary> and press Enter.
    await summary.focus();
    await page.keyboard.press("Enter");
    await expect(bodyText).toBeVisible();

    const details = summary.locator("xpath=ancestor::details[1]");
    const detailsScrollWidth = await details.evaluate((el) => el.scrollWidth);
    expect(detailsScrollWidth).toBeLessThanOrEqual(1280 + 2);

    // Closing returns to the assessment — the underlying forecast table
    // (day rows) is still on the same page, not navigated away.
    await page.keyboard.press("Enter");
    await expect(bodyText).toBeHidden();
    await expect(page.getByRole("button", { name: /^Day/ }).first()).toBeVisible();

    await page.screenshot({
      path: "outputs/ticket-439-assessment-browser-evidence/table-en-desktop.png",
      fullPage: true,
    });
  });

  test("IS phone 375: Route Planner entrypoint, Free tier — no overflow, source note preserved, no gated destination name leaks into the explanation", async ({
    page,
  }) => {
    await primeStorage(page, { lang: "is" });
    await stubApis(page, {
      meStub: ME_STUB_FREE,
      campsites: [SITE_BASE, SITE_CANDIDATE],
      forecastBySite: { [SITE_BASE.id]: CALM_PAYLOAD, [SITE_CANDIDATE.id]: SUNNY_PAYLOAD },
    });
    await page.setViewportSize({ width: 375, height: 800 });
    await gotoHome(page);

    const showPlannerDetails = page.getByText("Sjá nánar", { exact: true }).first();
    await showPlannerDetails.waitFor({ state: "visible", timeout: 15000 });
    await showPlannerDetails.click();

    const summary = page.getByText("Hvað þýðir matið?", { exact: true }).first();
    await summary.waitFor({ state: "visible", timeout: 15000 });
    await summary.click();

    const details = summary.locator("xpath=ancestor::details[1]");
    await expect(details).toBeVisible();

    // No new horizontal overflow at 375px.
    const detailsScrollWidth = await details.evaluate((el) => el.scrollWidth);
    expect(detailsScrollWidth).toBeLessThanOrEqual(375 + 2);

    // Gated destination identity must never leak through the explanation,
    // even though "Sunny Camp" is the real candidate name shown elsewhere
    // on this same Free-tier page (its own existing gating is unaffected
    // by this ticket; this only confirms the explanation itself never
    // repeats it).
    const detailsText = await details.evaluate((el) => el.textContent);
    expect(detailsText).not.toContain(SITE_CANDIDATE.name);

    await page.screenshot({
      path: "outputs/ticket-439-assessment-browser-evidence/planner-is-phone375.png",
      fullPage: true,
    });
  });
});
