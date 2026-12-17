import { test, expect } from "@playwright/test";

const SITE = { id: "base-camp", name: "Base Camp", lat: 64.0, lon: -21.5 };
const CAMPSITE_STUB = { ok: true, tier: "pro", campsites: [SITE] };
const ME_STUB = { ok: true, user: { email: "x@example.com" }, subscription: null, entitlements: { pro: true, proUntil: null } };

function todayISO() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}
function dateStr(offsetDays) {
  const d = new Date(todayISO());
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

const FORECAST_PAYLOAD = {
  daily: {
    time: [dateStr(0), dateStr(1)],
    temperature_2m_max: [10, 9],
    temperature_2m_min: [4, 3],
    precipitation_sum: [0, 0],
    windspeed_10m_max: [20, 5],
    windgusts_10m_max: [22, 6],
    winddirection_10m_dominant: [180, 180],
    weathercode: [1, 1],
  },
  hourly: { time: [], windspeed_10m: [], windgusts_10m: [], precipitation: [], temperature_2m: [], weathercode: [] },
};

test("baseline (pre-#461) IS phone 375 overflow check", async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem("lang", JSON.stringify("is"));
    window.localStorage.setItem("theme", JSON.stringify("light"));
    window.localStorage.setItem("lastSite", JSON.stringify("base-camp"));
    window.localStorage.setItem("campcast_route_disclaimer_seen", "true");
  });
  await page.route("**/api/**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await page.route("**/api/me**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(ME_STUB) }));
  await page.route("**/api/campsites**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(CAMPSITE_STUB) }));
  await page.route("**/api/forecast**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(FORECAST_PAYLOAD) }));
  await page.route("**/tile.openstreetmap.org/**", (route) => route.abort());

  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  await page.locator(".fixed.inset-0.z-\\[9999\\]").waitFor({ state: "hidden" }).catch(() => {});
  const later = page.getByRole("button", { name: /^(Later|Síðar)$/ }).first();
  await later.click({ timeout: 1500 }).catch(() => {});

  const showDetails = page.getByRole("button", { name: "Sjá nánari veðurspá", exact: true }).first();
  await showDetails.waitFor({ state: "visible", timeout: 15000 });
  await showDetails.click();

  await page.waitForTimeout(500);
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  console.log("BASELINE scrollWidth:", scrollWidth);

  const dayButton = page.getByRole("button", { name: /^Dagur/ }).first();
  const cardWidth = await dayButton.evaluate((tr) => tr.closest(".card").scrollWidth);
  console.log("BASELINE forecast-table .card scrollWidth:", cardWidth);
  expect(true).toBe(true);
});
