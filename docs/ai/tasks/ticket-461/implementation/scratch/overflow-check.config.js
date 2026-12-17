import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  testMatch: ["overflow-check-baseline.spec.js"],
  fullyParallel: false,
  reporter: "list",
  outputDir: "outputs/ticket-461-overflow-scratch/test-results",
  use: { baseURL: "http://localhost:4462" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run preview -- --port 4462 --strictPort",
    url: "http://localhost:4462",
    reuseExistingServer: false,
    timeout: 30000,
  },
});
