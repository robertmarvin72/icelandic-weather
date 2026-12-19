import { test, expect } from "@playwright/test";

// Ticket #518A (normalizer/approved-prompt-v1.md) — browser acceptance
// evidence for the normalizer-origin wind/gust availability behavior's
// visible consumer-facing consequence: an unavailable BASE scoring window
// produces the distinct neutral state (no candidate identity, no stay/
// move/consider claim) on both HomeDecisionCard and RoutePlannerCard.
// Runs via playwright.ticket518anormalizer.config.js, serving the real
// PRODUCTION build (`vite preview` against dist/, not the dev server) —
// same rationale as every other #461/#516/#517/#518-adjacent spec: fully
// mocked /api/*, 0 live calls, real app wiring (HomeDecisionCard,
// RoutePlannerCard, useRoutePlanner, relocationService/relocationEngine,
// all real, nothing mocked).
//
// Two scenarios:
//  - "Unavailable" scenario: the BASE site's requested window has one day
//    with an invalid (null) raw daily wind field and NO hourly coverage at
//    all for that day -- genuinely unavailable under #518A, not merely
//    #517's own separate raw-caution-completeness signal. Candidate data
//    is otherwise attractive and complete, to prove the neutral state is
//    not merely "no candidate found" but a distinct, honest unavailable
//    state that does not fabricate a baseline.
//  - "Valid control" scenario: both sites fully valid -- a real verdict
//    (not neutral) renders normally, confirming #518A introduces no
//    regression to the ordinary path.
//
// What this does NOT establish: real Open-Meteo response shapes for
// missing daily fields are UNKNOWN -- both fixtures are synthetic, chosen
// only to exercise this app's own branches (same caveat as every other
// #461/#516/#517/#518 browser spec in this repo).

const SITE_BASE = { id: "base-camp", name: "Base Camp", lat: 64.0, lon: -21.5 };
const SITE_CANDIDATE = { id: "candidate-camp", name: "Candidate Camp", lat: 64.05, lon: -21.45 };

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

// BASE: days 1-2 have an invalid (null) raw daily wind field and NO
// matching hourly samples at all for those two days -- genuinely
// scoring-unavailable under #518A (days 1-2, not day 0, matching the
// real app's own requested-window start confirmed empirically in the
// #517 browser spec in this same repo).
const BASE_UNAVAILABLE_PAYLOAD = {
  daily: {
    time: DAYS,
    temperature_2m_max: DAYS.map(() => 6),
    temperature_2m_min: DAYS.map(() => 1),
    precipitation_sum: DAYS.map(() => 2),
    windspeed_10m_max: DAYS.map((_, i) => (i === 1 || i === 2 ? null : 5)),
    windgusts_10m_max: DAYS.map(() => 6),
    winddirection_10m_dominant: DAYS.map(() => 180),
    weathercode: DAYS.map(() => 2),
  },
};

const BASE_VALID_PAYLOAD = {
  daily: {
    time: DAYS,
    temperature_2m_max: DAYS.map(() => 6),
    temperature_2m_min: DAYS.map(() => 1),
    precipitation_sum: DAYS.map(() => 2),
    windspeed_10m_max: DAYS.map(() => 5),
    windgusts_10m_max: DAYS.map(() => 6),
    winddirection_10m_dominant: DAYS.map(() => 180),
    weathercode: DAYS.map(() => 2),
  },
};

// Candidate: warm, dry, calm -- an otherwise attractive, fully complete
// forecast, so the neutral scenario proves it's a genuine "comparison
// unavailable" state, not merely "no good candidate found."
const CANDIDATE_PAYLOAD = {
  daily: {
    time: DAYS,
    temperature_2m_max: DAYS.map(() => 18),
    temperature_2m_min: DAYS.map(() => 10),
    precipitation_sum: DAYS.map(() => 0),
    windspeed_10m_max: DAYS.map(() => 3),
    windgusts_10m_max: DAYS.map(() => 4),
    winddirection_10m_dominant: DAYS.map(() => 180),
    weathercode: DAYS.map(() => 1),
  },
};

const ME_STUB_PRO = {
  ok: true,
  user: { email: "evidence@example.com" },
  subscription: null,
  entitlements: { pro: true, proUntil: null },
};

async function stubApis(page, { basePayload }) {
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
      body: JSON.stringify({ ok: true, tier: "pro", campsites: [SITE_BASE, SITE_CANDIDATE] }),
    })
  );
  await page.route("**/api/forecast**", (route) => {
    const url = new URL(route.request().url());
    const lat = Number(url.searchParams.get("latitude"));
    const isCandidate = Math.abs(lat - SITE_CANDIDATE.lat) < 0.01;
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(isCandidate ? CANDIDATE_PAYLOAD : basePayload),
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

test.describe("Ticket #518A — normalizer-origin wind/gust availability, real app wiring, production build", () => {
  test("EN desktop: unavailable base scoring window renders the neutral state, no candidate identity, no verdict", async ({
    page,
  }) => {
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { basePayload: BASE_UNAVAILABLE_PAYLOAD });
    await page.setViewportSize({ width: 1280, height: 900 });
    await gotoHome(page);

    await expect(page.getByText("Not enough data to compare right now")).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("Candidate Camp")).toHaveCount(0);
    await expect(page.getByText(/^(Stay put|Move camp|Consider moving)$/)).toHaveCount(0);

    await expandRoutePlannerDetails(page, "en");
    await expect(
      page.getByText(
        "We don't have enough valid wind/gust data for your campsite to compare it with nearby options for the selected days."
      )
    ).toBeVisible();
    await expect(page.getByText("Candidate Camp")).toHaveCount(0);

    await page.screenshot({
      path: "outputs/ticket-518a-normalizer-browser-evidence/unavailable-en-desktop.png",
      fullPage: true,
    });
  });

  test("IS phone 375: valid control -- a real verdict renders normally, no neutral copy, no overflow", async ({
    page,
  }) => {
    await primeStorage(page, { lang: "is" });
    await stubApis(page, { basePayload: BASE_VALID_PAYLOAD });
    await page.setViewportSize({ width: 375, height: 800 });
    await gotoHome(page);

    const verdictTitle = page.getByText(/^(Best að vera kyrr í bili|Færðu þig|Íhugaðu að færa þig)$/);
    await expect(verdictTitle).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("Ekki nægar upplýsingar til samanburðar núna")).toHaveCount(0);

    const card = verdictTitle.locator("xpath=ancestor::div[contains(@class,'rounded-2xl')][1]");
    const cardScrollWidth = await card.evaluate((el) => el.scrollWidth);
    expect(cardScrollWidth).toBeLessThanOrEqual(375 + 2);

    await page.screenshot({
      path: "outputs/ticket-518a-normalizer-browser-evidence/valid-control-is-phone375.png",
      fullPage: true,
    });
  });
});
