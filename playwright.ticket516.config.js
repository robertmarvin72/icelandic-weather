import { defineConfig, devices } from "@playwright/test";

// Ticket #516 — browser acceptance runs against the actual PRODUCTION
// build (`vite preview`, serving dist/), same rationale as the #461 table/
// voice/weather-finder slices' own separate configs/specs: a production
// build has no /api at all, so every /api/* response in this spec is
// fully mocked via page.route() before navigation. No live weather call.
// Own port (4466), does not touch any other ticket's own config/spec.
export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: ["comparison-wind-display-ticket-516.spec.js"],
  fullyParallel: false,
  reporter: "list",
  outputDir: "outputs/ticket-516-browser-evidence/test-results",
  use: {
    baseURL: "http://localhost:4466",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run preview -- --port 4466 --strictPort",
    url: "http://localhost:4466",
    reuseExistingServer: false,
    timeout: 30000,
  },
});
