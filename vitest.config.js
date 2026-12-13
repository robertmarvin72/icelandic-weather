import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Only exists via the real vite-plugin-pwa build pipeline, not this
      // plugin list — aliased so App.jsx (which imports it directly) can
      // be rendered in tests at all. See src/test/mocks/virtualPwaRegister.js.
      "virtual:pwa-register": "/src/test/mocks/virtualPwaRegister.js",
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setupTests.js"],

    // ✅ Make sure our utility tests are picked up
    include: [
      "src/**/*.test.js", "src/**/*.spec.js",
      "src/**/*.test.jsx", "src/**/*.spec.jsx",
      "api/**/*.test.js",
      // Ticket #507 -- dev-only Fjallabak research plugin/middleware tests.
      "dev/**/*.test.js",
      "google-apps-script/**/*.test.js",
      // Ticket 417 (#417) Round 2 — isolated, testable export-script
      // helpers (scripts/weatherVoiceShareExportLib.mjs). Importing this
      // test file must never launch Chromium or the export main routine.
      "scripts/**/*.test.mjs",
    ],

    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      reportsDirectory: "./coverage",

      // ✅ Only measure relevant source files
      include: [
        "src/utils/**/*.js",
      ],

      exclude: [
        "node_modules/",
        "src/test/",
        "**/*.config.*",
        "**/*.d.ts",
        "src/main.jsx",
      ],
    },
  },
});
