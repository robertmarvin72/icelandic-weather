import { defineConfig, devices } from "@playwright/test";

// Ticket #439 (assessment-explanation/approved-prompt-v1.md, C7) — browser
// acceptance for the "What does the assessment mean?" disclosure, against
// the actual PRODUCTION build (`vite preview`, serving dist/): every
// /api/* response is fully mocked via page.route() before navigation, no
// live weather call. Deliberately a NEW spec/fixture, not a reuse of the
// old weather-voice-ticket-461 spec (C7 — that spec is red because of the
// unrelated #518A neutral state on its old single-day fixture; this one
// uses a complete multi-day fixture instead). Own port (4472).
export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: ["assessment-explanation-ticket-439.spec.js"],
  fullyParallel: false,
  reporter: "list",
  outputDir: "outputs/ticket-439-assessment-browser-evidence/test-results",
  use: {
    baseURL: "http://localhost:4472",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run preview -- --port 4472 --strictPort",
    url: "http://localhost:4472",
    reuseExistingServer: false,
    timeout: 30000,
  },
});
