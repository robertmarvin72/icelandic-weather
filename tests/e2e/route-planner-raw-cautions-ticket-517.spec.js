import { test, expect } from "@playwright/test";

// Ticket #517 (raw-cautions/approved-prompt-v1.md) — browser acceptance
// evidence for Route Planner's new raw wind/gust CAUTION basis (separate
// from unchanged weighted scoring). Runs via
// playwright.ticket517rawcautions.config.js, serving the real PRODUCTION
// build (`vite preview` against dist/, not the dev server) — same
// rationale as every other #461/#516/#518-adjacent spec: fully mocked
// /api/*, 0 live calls, real app wiring (HomeDecisionCard,
// RoutePlannerCard, RoutePlannerDetailsModal all real, nothing mocked).
//
// Two scenarios, each with its own base/candidate pair, reusing the same
// shape of fixtures as the #517 audit's own case matrix:
//  - "Blocker" scenario: candidate has a real, COMPLETE high raw wind/gust
//    event (25/27 m/s, spanning two of the requested window's days) —
//    complete raw caution data throughout. The real app lands on STAY with
//    a real reason shown (its own score-weighted path, not a crash or an
//    empty state), and critically shows NO windCautionIncomplete text
//    anywhere, confirming the new data-gap path never fires when the raw
//    data is actually complete.
//  - "Data gap" scenario: candidate's raw daily wind is MISSING for one
//    requested day (otherwise calm) while still scoring far better than
//    the base — the result is capped from move to CONSIDER with the new
//    honest data-gap reason line, and HomeDecisionCard's consider body
//    swaps to the shared data-gap copy instead of the generic
//    "not enough benefit" wording.
//
// What this does NOT establish: real Open-Meteo response shapes for
// missing daily fields are UNKNOWN — every fixture here is synthetic,
// chosen only to exercise this app's own branches (same caveat as every
// other #461/#516/#518 browser spec).

const SITE_BASE = { id: "base-camp", name: "Base Camp", lat: 64.0, lon: -21.5 };
const SITE_BLOCKED = { id: "blocked-camp", name: "Blocked Camp", lat: 64.05, lon: -21.45 };
const SITE_DATAGAP = { id: "datagap-camp", name: "Datagap Camp", lat: 64.05, lon: -21.45 };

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
      precipitation.push(rain ?? 0);
      temperature_2m.push(temp ?? 5);
      weathercode.push(code ?? 1);
    }
  }
  return { time, windspeed_10m, windgusts_10m, precipitation, temperature_2m, weathercode };
}

const BASE_PAYLOAD = {
  daily: {
    time: DAYS,
    temperature_2m_max: DAYS.map(() => 2),
    temperature_2m_min: DAYS.map(() => -3),
    precipitation_sum: DAYS.map(() => 6),
    windspeed_10m_max: DAYS.map(() => 5),
    windgusts_10m_max: DAYS.map(() => 6),
    winddirection_10m_dominant: DAYS.map(() => 180),
    weathercode: DAYS.map(() => 61),
  },
  hourly: hourlyAllDays(DAYS, () => ({ wind: 5, gust: 6, rain: 6, temp: 2, code: 61 })),
};

// Blocker scenario candidate: days1-2 have a real, complete 25/27 m/s
// event (days 1-2 rather than day0, since the real app's own requested
// window starts from the first FULL forecast day, not "today" — confirmed
// empirically against the real running app, not assumed); day0 and
// days3-6 calm. Warmer/drier than base every day (would otherwise easily
// score a "move").
const BLOCKED_PAYLOAD = {
  daily: {
    time: DAYS,
    temperature_2m_max: DAYS.map(() => 15),
    temperature_2m_min: DAYS.map(() => 9),
    precipitation_sum: DAYS.map(() => 0),
    windspeed_10m_max: DAYS.map((_, i) => (i === 1 || i === 2 ? 25 : 5)),
    windgusts_10m_max: DAYS.map((_, i) => (i === 1 || i === 2 ? 27 : 6)),
    winddirection_10m_dominant: DAYS.map(() => 180),
    weathercode: DAYS.map(() => 1),
  },
  hourly: hourlyAllDays(DAYS, (d) => (d === 1 || d === 2 ? { wind: 25, gust: 27, rain: 0, temp: 15, code: 1 } : { wind: 5, gust: 6, rain: 0, temp: 15, code: 1 })),
};

// Data-gap scenario candidate: day1's raw daily wind/gust is missing
// entirely (null); every other day calm and valid. Warmer/drier than base
// every day, same as the blocker scenario, so the ONLY reason a "move"
// isn't recommended is the incomplete raw caution window, not a weak
// score advantage.
const DATAGAP_PAYLOAD = {
  daily: {
    time: DAYS,
    temperature_2m_max: DAYS.map(() => 15),
    temperature_2m_min: DAYS.map(() => 9),
    precipitation_sum: DAYS.map(() => 0),
    windspeed_10m_max: DAYS.map((_, i) => (i === 1 ? null : 5)),
    windgusts_10m_max: DAYS.map((_, i) => (i === 1 ? null : 6)),
    winddirection_10m_dominant: DAYS.map(() => 180),
    weathercode: DAYS.map(() => 1),
  },
  hourly: hourlyAllDays(DAYS, () => ({ wind: 5, gust: 6, rain: 0, temp: 15, code: 1 })),
};

const ME_STUB_PRO = {
  ok: true,
  user: { email: "evidence@example.com" },
  subscription: null,
  entitlements: { pro: true, proUntil: null },
};

async function stubApis(page, { candidateSite, candidatePayload }) {
  await page.route("**/api/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "{}" })
  );
  await page.route("**/api/me**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(ME_STUB_PRO) })
  );
  await page.route("**/api/campsites**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true, tier: "pro", campsites: [SITE_BASE, candidateSite] }),
    })
  );
  await page.route("**/api/forecast**", (route) => {
    const url = new URL(route.request().url());
    const lat = Number(url.searchParams.get("latitude"));
    const isCandidate = Math.abs(lat - candidateSite.lat) < 0.01;
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(isCandidate ? candidatePayload : BASE_PAYLOAD),
    });
  });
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

async function expandRoutePlannerDetails(page, lang) {
  const label = lang === "is" ? "Sjá nánar" : "See details";
  const showDetails = page.getByText(label, { exact: true }).first();
  await showDetails.waitFor({ state: "visible", timeout: 15000 });
  await showDetails.click();
}

test.describe("Ticket #517 — Route Planner raw wind/gust cautions, real app wiring, production build", () => {
  test("EN desktop: complete high raw wind/gust data renders a real STAY result with no spurious data-gap text", async ({
    page,
  }) => {
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { candidateSite: SITE_BLOCKED, candidatePayload: BLOCKED_PAYLOAD });
    await page.setViewportSize({ width: 1280, height: 900 });
    await gotoHome(page);

    // Canonical homepage card: raw verdict is "stay" (hazard-blocked), no
    // override condition applies, so the canonical title reads Stay too.
    await expect(page.getByText("Stay put")).toBeVisible({ timeout: 15000 });

    await expandRoutePlannerDetails(page, "en");
    await expect(page.getByText("Blocked Camp").first()).toBeVisible();
    // The real, complete 25/27 m/s event (weighted into the unchanged
    // scoring formula too, since it spans the full day) makes those days
    // net "worse" rather than better, so the engine lands on "stay" with a
    // real reason shown — not a crash, not an empty state.
    await expect(page.getByText("Weather risk elsewhere makes moving less advisable.")).toBeVisible();
    // No data-gap text anywhere: this scenario's raw caution data is
    // complete, so the new windCautionIncomplete path must never fire.
    await expect(
      page.getByText("We don't have complete daily wind/gust data for this comparison, so a move isn't recommended.")
    ).toHaveCount(0);

    await page.screenshot({
      path: "outputs/ticket-517-rawcautions-browser-evidence/blocker-en-desktop.png",
      fullPage: true,
    });
  });

  test("IS phone 375: incomplete raw wind data caps the result to CONSIDER with the honest data-gap body/reason, no overflow", async ({
    page,
  }) => {
    await primeStorage(page, { lang: "is" });
    await stubApis(page, { candidateSite: SITE_DATAGAP, candidatePayload: DATAGAP_PAYLOAD });
    await page.setViewportSize({ width: 375, height: 800 });
    await gotoHome(page);

    const considerTitle = page.getByText("Íhugaðu að færa þig");
    await expect(considerTitle).toBeVisible({ timeout: 15000 });
    const card = considerTitle.locator("xpath=ancestor::div[contains(@class,'rounded-2xl')][1]");
    // The shared data-gap body replaces the generic "not enough benefit" wording.
    await expect(card).toContainText(
      "Okkur vantar fullnægjandi vind-/hviðugögn fyrir þennan samanburð, svo við getum ekki staðfest að flutningur borgi sig."
    );

    await expandRoutePlannerDetails(page, "is");
    // RoutePlannerCard's own (additive) honest reason line for the same
    // incomplete raw caution window.
    await expect(
      page.getByText("Vantar fullnægjandi vind-/hviðugögn fyrir þennan samanburð, svo ekki er mælt með flutningi.")
    ).toBeVisible();

    // This card's own container must not introduce NEW horizontal overflow
    // at 375px (pre-existing homepage map overflow is out of scope, same
    // caveat as every other #461/#516/#518 browser spec).
    const cardScrollWidth = await card.evaluate((el) => el.scrollWidth);
    expect(cardScrollWidth).toBeLessThanOrEqual(375 + 2);

    await page.screenshot({
      path: "outputs/ticket-517-rawcautions-browser-evidence/datagap-is-phone375.png",
      fullPage: true,
    });
  });
});
