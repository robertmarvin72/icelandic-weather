# Ticket #506 — real-browser evidence (ServiceNav / shared Header)

## What this proves that jsdom can't

The jsdom unit suites (`ServiceNav.test.jsx`, `NorthernLightsLanding.test.jsx`,
`WinterRoute.test.jsx`, `App.logoutWiring.test.jsx`) already cover the
click-handler decisions, active-state resolution, and D1–D3/D2 persistence
logic in isolation. This script (`browser-check.mjs`) proves the things a
jsdom test cannot:

- real same-page `scrollIntoView` past a real sticky header (the
  `scroll-mt-*` fix and the `location.hash` dependency-array fix in
  `App.jsx`)
- real CSS responsive hide/show (Tailwind's `hidden`/`md:flex` is a no-op
  in jsdom — there is no layout — but is real here)
- real keyboard/focus behavior (Escape, focus return) and Tab order
- a genuine cross-page SPA transition (Campsites ↔ Route Weather ↔ the
  forced-English Aurora landing)
- visual review (screenshots), including dark mode and the mobile
  disclosure panel

## How it was run

- `npm run dev -- --port 5190 --strictPort` (Vite only, no Vercel dev
  server).
- `/api/campsites`, `/api/me`, `/api/forecast`, `/api/aurora-decision`,
  `/api/winter-route-geometry`, `/api/winter-route-data` are all stubbed
  via Playwright `context.route()` — upstream is never called live, per
  the approved prompt ("Upstream má stubba; ekki kalla það lifandi
  veitur"). `/api/aurora-decision` is deliberately stubbed as a 503
  (graceful error state) — the Aurora module's own data pipeline is
  untouched by #506 and isn't this round's concern; what matters here is
  that the header/nav render correctly around it.
- `node docs/ai/tasks/ticket-506/evidence/browser/browser-check.mjs`

## Result

**29/29 checks passed.** Full output is reproducible by re-running the
script above against a freshly started dev server on port 5190.

Scenarios covered:

1. **`1280-is-homepage-and-flow`** — desktop homepage: nav visible,
   Campsites active by default; a signed-in user's existing Toolbar
   settings panel (Log out) still works unchanged alongside the new nav;
   same-page hash transition to Aurora (no remount) correctly flips
   `aria-current` and scrolls the anchor clear of the sticky header;
   Campsites link clears the hash and scrolls back to top; cross-page
   transition to Route Weather; the compact language button there
   switches the page in place (same URL) and persists to localStorage.
2. **`375-mobile-disclosure`** — the desktop `<nav>` is genuinely
   CSS-hidden at 375px (real browser only); the hamburger toggle's
   `aria-expanded`/`aria-controls` contract; Escape closes the panel and
   returns focus to the toggle; selecting a link inside the panel
   navigates and closes it; no horizontal scroll.
3. **`en-aurora-landing`** — Northern Lights marked active on the forced-
   English landing; the EN canonical link is unchanged; D2 — clicking
   Campsites from here persists `"en"` to localStorage *before* navigating
   away (overriding a stale saved `"is"`), and the destination homepage
   genuinely renders in English (not just the storage key, the real
   rendered page).
4. **`en-aurora-language-button`** — the compact language button from the
   EN landing lands on the IS homepage's Aurora anchor and persists
   `"is"`.

## Screenshots (reviewed, not asserted)

- `screenshot-1280-is-light.png` / `screenshot-1280-is-dark.png` —
  homepage header/nav, light and dark (dark mode is this app's own
  `.dark`-class-on-`<html>` contract via saved `theme`, not
  `prefers-color-scheme` — see CLAUDE.md's gotcha; the script sets
  `localStorage.theme` directly, not the browser context's `colorScheme`).
- `screenshot-375-is-menu-open.png` — the mobile disclosure panel open.
- `screenshot-1280-route-weather.png` / `screenshot-1280-en-aurora-landing.png`
  — both service pages now use the shared, wider (6xl) Header instead of
  their own narrower (3xl/4xl) inline header, as the approved prompt
  directs ("reuse current Header/Brand ... replace own inline header").
  Reviewed: the wider header does not look broken next to the narrower
  page body — it just leaves empty space to the right at this viewport,
  which is an accepted, minor visual consequence of the reuse, not a
  defect.

All five screenshots were visually reviewed before writing this report.

## Not tested here (known limits, consistent with prior rounds)

- No real mobile device / no WebKit or Firefox — Chromium only.
- No production or real upstream network calls.
- No real login/checkout flow — the signed-in check stubs `/api/me`
  directly rather than driving the actual email-link login UI (per the
  approved prompt: "me/veður má stubba fyrir endurgeranlegt UI-próf").
