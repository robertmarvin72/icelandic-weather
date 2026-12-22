import { test, expect } from "@playwright/test";

// Ticket #526 — real-browser verification for the new map endpoint picker
// (approved-prompt-v1.md C5). Unlike tickets #502/#503's own specs, this
// one stubs /api/winter-route-geometry, /api/winter-route-data AND the
// OSM tile requests (the OSMF Tile Usage Policy this prompt's own Ripley
// review read forbids automated tile-scanning sweeps) — this is a check
// of the NEW picker UI itself, not of the real backend/weather/road data,
// and it must never generate real tile traffic.

async function primePageState(page, { lang = "is", theme = "light" } = {}) {
  await page.addInitScript(
    ([langValue, themeValue]) => {
      window.localStorage.setItem("lang", JSON.stringify(langValue));
      window.localStorage.setItem("theme", JSON.stringify(themeValue));
    },
    [lang, theme],
  );
}

async function stubSameOriginAndTiles(page) {
  // Same-origin APIs: never a real geometry/data response for this round.
  // The real handler validates payload.from/to against the actual
  // requested pair (classifyWinterRouteGeometryResponse), so this echoes
  // the real query params back rather than a fixed pair.
  await page.route("**/api/winter-route-geometry**", (route) => {
    const url = new URL(route.request().url());
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        schemaVersion: 1,
        tier: 0,
        status: "unsupported",
        from: url.searchParams.get("from"),
        to: url.searchParams.get("to"),
        reason: "stubbed_for_e2e",
      }),
    });
  });
  await page.route("**/api/winter-route-data**", (route) => route.fulfill({ status: 404, body: "{}" }));
  // Map tiles: never a real request to the OSM tile service.
  await page.route("**/tile.openstreetmap.org/**", (route) =>
    route.fulfill({ status: 200, contentType: "image/png", body: Buffer.from("") }),
  );
  // Analytics: no real GA4 collector traffic from this check.
  await page.route("**/google-analytics.com/**", (route) => route.abort());
  await page.route("**/googletagmanager.com/**", (route) => route.abort());
}

async function gotoPage(page) {
  await page.goto("/route-weather");
  await expect(page.locator("h1")).toBeVisible();
}

test.describe("WinterRoute (/route-weather) — Ticket #526 map endpoint picker real-browser verification", () => {
  test("IS desktop: initial A-first status, A/B selection via real markers, submit, results, then 'Breyta leið' reopens on the same pair", async ({ page }) => {
    await primePageState(page, { lang: "is", theme: "light" });
    await stubSameOriginAndTiles(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await gotoPage(page);

    await expect(page.getByText("Veldu upphafsstað (A)")).toBeVisible();
    await expect(page.getByTestId("winter-route-endpoint-picker-map-container").locator(".leaflet-container")).toBeVisible();
    await page.screenshot({ path: "docs/ai/tasks/ticket-526/evidence/desktop-is-initial.png", fullPage: true });

    const egilsstadirMarker = page.locator('[title*="Egilsstaðir"]').first();
    await egilsstadirMarker.click();
    await expect(page.getByText("Veldu áfangastað (B)")).toBeVisible();
    const selfossMarker = page.locator('[title*="Selfoss"]').first();
    await selfossMarker.click();

    await expect(page.getByLabel("Frá", { exact: true })).toHaveValue("Egilsstaðir");
    await expect(page.getByLabel("Til", { exact: true })).toHaveValue("Selfoss");
    await page.screenshot({ path: "docs/ai/tasks/ticket-526/evidence/desktop-is-selected-pair.png", fullPage: true });

    await page.getByRole("button", { name: "Sýna ferðaveður" }).click();
    await expect(page.getByText("Engin leið er í leiðargrunninum fyrir þessa tvo staði ennþá.")).toBeVisible();
    await expect(page.getByTestId("winter-route-endpoint-picker-map-container")).toHaveCount(0);

    const changeRouteBtn = page.getByRole("button", { name: "Breyta leið" });
    await expect(changeRouteBtn).toBeVisible();
    await changeRouteBtn.click();
    await expect(page.getByTestId("winter-route-endpoint-picker-map-container")).toBeVisible();
    await expect(page.getByLabel("Frá", { exact: true })).toHaveValue("Egilsstaðir");
    await expect(page.getByLabel("Til", { exact: true })).toHaveValue("Selfoss");
  });

  test("EN phone: dialog select/confirm, then reopen/Escape/cancel restores the prior pair, with focus returned and scroll unlocked", async ({ page }) => {
    await primePageState(page, { lang: "en", theme: "light" });
    await stubSameOriginAndTiles(page);
    await page.setViewportSize({ width: 375, height: 800 });
    await gotoPage(page);

    await expect(page.getByTestId("winter-route-endpoint-picker-map-container")).toHaveCount(0);
    const openBtn = page.getByRole("button", { name: "Choose on map" });
    await openBtn.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByTestId("winter-route-endpoint-picker-map-container")).toBeVisible();

    const egilsstadirMarker = page.locator('[title*="Egilsstaðir"]').first();
    await egilsstadirMarker.click();
    const selfossMarker = page.locator('[title*="Selfoss"]').first();
    await selfossMarker.click();
    await page.screenshot({ path: "docs/ai/tasks/ticket-526/evidence/phone-en-dialog-selected.png", fullPage: true });

    await page.getByRole("button", { name: "Use selection" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByLabel("From", { exact: true })).toHaveValue("Egilsstaðir");
    await expect(page.getByLabel("To", { exact: true })).toHaveValue("Selfoss");

    // Reopen: a second opening starts from the current (confirmed) form
    // state, never the earlier cancelled leftovers. The toggle still reads
    // "Choose on map" here (not "Change route") -- no page submit has
    // happened yet in this test, only a confirmed map selection.
    const reopenBtn = page.getByRole("button", { name: "Choose on map" });
    await reopenBtn.click();
    await expect(page.getByRole("dialog")).toBeVisible();

    const bodyOverflowDuring = await page.evaluate(() => document.body.style.overflow);
    expect(bodyOverflowDuring).toBe("hidden");

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    const bodyOverflowAfter = await page.evaluate(() => document.body.style.overflow);
    expect(bodyOverflowAfter).not.toBe("hidden");
    await expect(reopenBtn).toBeFocused();

    // Escape discarded nothing committed (no selection was made this time) --
    // the earlier confirmed pair is still exactly as it was.
    await expect(page.getByLabel("From", { exact: true })).toHaveValue("Egilsstaðir");
    await expect(page.getByLabel("To", { exact: true })).toHaveValue("Selfoss");
  });

  test("a blocked endpoint-picker map chunk never disables text search/submit — the existing flow stays fully usable", async ({ page }) => {
    await primePageState(page, { lang: "is", theme: "light" });
    await stubSameOriginAndTiles(page);
    // Block only the new picker's own lazy chunk — the result map's chunk
    // (WinterRouteMapInner) and every other asset load normally.
    await page.route("**/WinterRouteEndpointPickerInner*", (route) => route.abort());
    await page.setViewportSize({ width: 1280, height: 900 });
    await gotoPage(page);

    await expect(page.getByText("Ekki tókst að hlaða kortinu núna. Þú getur samt leitað og valið staði með því að skrifa hér fyrir ofan.")).toBeVisible();

    const fromInput = page.getByLabel("Frá", { exact: true });
    await fromInput.focus();
    await page.getByRole("option", { name: "Egilsstaðir" }).click();
    const toInput = page.getByLabel("Til", { exact: true });
    await toInput.focus();
    await page.getByRole("option", { name: "Selfoss" }).click();
    await page.getByRole("button", { name: "Sýna ferðaveður" }).click();

    await expect(page.getByText("Engin leið er í leiðargrunninum fyrir þessa tvo staði ennþá.")).toBeVisible();
    await page.screenshot({ path: "docs/ai/tasks/ticket-526/evidence/desktop-is-blocked-chunk-fallback.png", fullPage: true });
  });
});
