import { defineConfig, devices } from "@playwright/test";

// Ticket #461 (weather-finder/approved-prompt-v1.md) — browser acceptance
// runs against the actual PRODUCTION build (`vite preview`, serving
// dist/), same rationale as playwright.ticket461.config.js /
// playwright.ticket461voice.config.js: a production build has no /api at
// all, so every /api/* response in this spec is fully mocked via
// page.route() before navigation. No live weather call. Own port (4465),
// does not touch the table/voice slices' own configs/specs.
export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: ["weather-finder-ticket-461.spec.js"],
  fullyParallel: false,
  reporter: "list",
  outputDir: "outputs/ticket-461-finder-browser-evidence/test-results",
  use: {
    baseURL: "http://localhost:4465",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run preview -- --port 4465 --strictPort",
    url: "http://localhost:4465",
    reuseExistingServer: false,
    timeout: 30000,
  },
});
