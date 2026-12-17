import { defineConfig, devices } from "@playwright/test";

// Ticket #461 (approved Option B implementation) — browser acceptance runs
// against the actual PRODUCTION build (`vite preview`, serving dist/), same
// as playwright.ticket460.config.js: a production build has no /api at
// all, so every /api/* response in this spec is fully mocked via
// page.route() before navigation. No live weather call.
export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: ["wind-display-ticket-461.spec.js"],
  fullyParallel: false,
  reporter: "list",
  outputDir: "outputs/ticket-461-browser-evidence/test-results",
  use: {
    baseURL: "http://localhost:4461",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run preview -- --port 4461 --strictPort",
    url: "http://localhost:4461",
    reuseExistingServer: false,
    timeout: 30000,
  },
});
