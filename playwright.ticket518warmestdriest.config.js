import { defineConfig, devices } from "@playwright/test";

// Ticket #518 (warmest-driest/approved-prompt-v1.md) — browser acceptance
// runs against the actual PRODUCTION build (`vite preview`, serving
// dist/), same rationale as every other #461/#516/#517/#518-adjacent
// spec: a production build has no /api at all, so every /api/* response
// here is fully mocked via page.route() before navigation. No live
// weather call. Own port (4471), does not touch any other ticket's own
// config/spec.
export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: ["weather-finder-warmest-driest-ticket-518.spec.js"],
  fullyParallel: false,
  reporter: "list",
  outputDir: "outputs/ticket-518-warmestdriest-browser-evidence/test-results",
  use: {
    baseURL: "http://localhost:4471",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run preview -- --port 4471 --strictPort",
    url: "http://localhost:4471",
    reuseExistingServer: false,
    timeout: 30000,
  },
});
