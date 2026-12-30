import { test, expect } from "@playwright/test";

// Ticket #433, Step A + Step B — bounded real-Chromium check: the password
// challenge gate, then (once verified) the Users list search/grant/revoke
// flow inside the existing admin dashboard. Real app, route-stubbed
// /api/* responses only — no live DB/auth, no real secret.

const SAMPLE_USER = {
  id: "11111111-1111-1111-1111-111111111111",
  email: "reviewer@example.com",
  createdAt: "2026-01-01T00:00:00.000Z",
  pro: false,
  paid: false,
  manual: false,
  accessSource: "free",
  manualGrant: null,
};

const SUMMARY = {
  ok: true,
  users: { total: 1, new7d: 0, new30d: 0 },
  pro: { active: 0, expired: 0, conversionRate: 0 },
  revenue: { month: 0, last30d: 0, lifetime: 0 },
};

async function setupAdminRoutes(page, { state }) {
  await page.route("**/api/admin-verify", async (route) => {
    const body = route.request().postDataJSON();
    if (body.action === "verify") {
      if (body.password === "correct-password") {
        state.verified = true;
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
      }
      return route.fulfill({
        status: 403,
        contentType: "application/json",
        body: JSON.stringify({ ok: false, error: "verification_failed" }),
      });
    }
    if (body.action === "lock") {
      state.verified = false;
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
    }
    return route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ ok: false }) });
  });

  // Precise regex (not a trailing "**" glob) so this never also matches
  // /api/admin-verify — Playwright tries the most-recently-added matching
  // route first, and "**/api/admin**" would otherwise swallow it too.
  await page.route(/\/api\/admin(\?.*)?$/, async (route) => {
    const req = route.request();
    const url = new URL(req.url());

    if (!state.verified) {
      return route.fulfill({
        status: 403,
        contentType: "application/json",
        body: JSON.stringify({ ok: false, error: "admin_verification_required" }),
      });
    }

    if (req.method() === "GET") {
      if (url.searchParams.get("action") === "listBlogPosts") {
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, posts: [] }) });
      }
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SUMMARY) });
    }

    const body = req.postDataJSON();

    if (body.action === "listUsers") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, users: [state.user] }),
      });
    }

    if (body.action === "grantUserPro") {
      state.user = {
        ...state.user,
        pro: true,
        manual: true,
        accessSource: "manual",
        manualGrant: { expiresAt: body.expiresAt, revokedAt: null },
      };
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, grant: { userId: body.userId, expiresAt: body.expiresAt, revokedAt: null } }),
      });
    }

    if (body.action === "revokeUserPro") {
      state.user = {
        ...state.user,
        pro: false,
        manual: false,
        accessSource: "free",
        manualGrant: { ...state.user.manualGrant, revokedAt: "2026-06-01T00:00:00.000Z" },
      };
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, revokedAt: "2026-06-01T00:00:00.000Z" }),
      });
    }

    return route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ ok: false }) });
  });
}

test.describe("Admin dashboard — verification gate + Users (Ticket #433)", () => {
  test("password challenge blocks the dashboard until verified, then Users search/grant/revoke works", async ({ page }) => {
    const state = { verified: false, user: { ...SAMPLE_USER } };
    await setupAdminRoutes(page, { state });

    await page.goto("/admin");

    await expect(page.getByText("Admin verification required")).toBeVisible();
    await expect(page.getByText("CampCast Admin")).not.toBeVisible();

    // Wrong password first.
    await page.locator('input[type="password"]').fill("wrong");
    await page.getByRole("button", { name: "Verify" }).click();
    await expect(page.getByText("Incorrect password.")).toBeVisible();

    // Correct password reveals the real dashboard.
    await page.locator('input[type="password"]').fill("correct-password");
    await page.getByRole("button", { name: "Verify" }).click();
    await expect(page.getByText("CampCast Admin")).toBeVisible();

    // Users section: hidden by default until filtered (owner UX feedback) —
    // type the email to reveal the stubbed user, free, with a Grant button.
    await page.getByPlaceholder("Filter by email or user id").fill(SAMPLE_USER.email);
    await expect(page.getByText(SAMPLE_USER.email)).toBeVisible();
    await page.getByRole("button", { name: "Grant temporary Pro" }).click();

    await page.locator('input[type="datetime-local"]').fill("2030-01-01T00:00");
    await page.getByPlaceholder("e.g. SVEF reviewer access").fill("E2E test grant");
    await page.getByRole("button", { name: "Confirm grant" }).click();

    // Grant succeeded — the row now shows Revoke instead of Grant.
    await expect(page.getByRole("button", { name: "Revoke" })).toBeVisible();

    await page.getByRole("button", { name: "Revoke" }).click();
    await expect(page.getByRole("button", { name: "Grant temporary Pro" })).toBeVisible();

    // Lock admin returns to the password challenge.
    await page.getByRole("button", { name: "Lock admin" }).click();
    await expect(page.getByText("Admin verification required")).toBeVisible();
  });

  test("phone viewport: password challenge and post-verification dashboard are both usable", async ({ page }) => {
    const state = { verified: false, user: { ...SAMPLE_USER } };
    await setupAdminRoutes(page, { state });
    await page.setViewportSize({ width: 375, height: 812 });

    await page.goto("/admin");
    await expect(page.getByText("Admin verification required")).toBeVisible();

    await page.locator('input[type="password"]').fill("correct-password");
    await page.getByRole("button", { name: "Verify" }).click();

    await expect(page.getByText("CampCast Admin")).toBeVisible();
    await page.getByPlaceholder("Filter by email or user id").fill(SAMPLE_USER.email);
    await expect(page.getByText(SAMPLE_USER.email)).toBeVisible();
  });
});
