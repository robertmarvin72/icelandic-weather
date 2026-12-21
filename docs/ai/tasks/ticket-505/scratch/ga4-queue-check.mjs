// Ticket #505 (C3) — offline synthetic proof of what the REAL, installed
// react-ga4@3.0.1 library actually queues internally when this app's own
// src/lib/analytics.js `trackEvent(name, data)` forwards unchanged to
// `ReactGA.event(name, data)`.
//
// Deliberately NOT run through Vite/Vitest (no ambient .env.local
// dotenv auto-load), a plain `node` invocation of this file only. Uses a
// fake measurement ID ("G-TEST000000") and `testMode: true`, which this
// library's own `initialize()` uses to skip `_loadGA()` entirely (no
// <script> tag appended, no window.gtag defined, no network request) and
// to push every `_gtag(...)` call into its own internal `_queueGtag`
// array instead of calling the real `gtag()` function. No `.env*` file is
// read, no Google script loads, no collect/Measurement Protocol request
// is sent, no browser/window object is touched beyond react-ga4's own
// internal state (there is no `window` in plain Node at all, which is
// itself part of the proof that nothing network-capable executes).
import ReactGA from "react-ga4";

ReactGA.initialize("G-TEST000000", { testMode: true });

// Exactly mirrors src/lib/analytics.js's trackEvent(name, data) call shape
// for three REAL, source-confirmed callsites (see research-report.md for
// the exact file/line references), using synthetic/fake values only.
ReactGA.event("recommendation_viewed", {
  recommendation_type: "move",
  better_location_found: true,
  current_campsite_id: "fake-site-id",
  source: "decision_recommendation",
  userTier: "pro",
});

ReactGA.event("subscription_cta_clicked", {
  plan: "monthly",
  billingCycle: "monthly",
  source: "decision_recommendation",
  lang: "is",
});

ReactGA.event("comparison_feature_viewed", {
  lang: "is",
  isPro: false,
  source: "homepage",
});

console.log(JSON.stringify({ queuedCommands: ReactGA._queueGtag }, null, 2));
