import { defineConfig, devices } from "@playwright/test";

// Ticket #461 (weather-voice slice) — browser acceptance runs against the
// actual PRODUCTION build (`vite preview`, serving dist/), same pattern as
// playwright.ticket461.config.js (table lot) and playwright.ticket460.config.js:
// a production build has no /api at all, so every /api/* response in this
// spec is fully mocked via page.route() before navigation. No live weather
// call. Own port/own file — the prior committed table-lot's config/spec are
// not modified.
export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: ["weather-voice-ticket-461.spec.js"],
  fullyParallel: false,
  reporter: "list",
  outputDir: "outputs/ticket-461-voice-browser-evidence/test-results",
  use: {
    baseURL: "http://localhost:4463",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run preview -- --port 4463 --strictPort",
    url: "http://localhost:4463",
    reuseExistingServer: false,
    timeout: 30000,
  },
});
