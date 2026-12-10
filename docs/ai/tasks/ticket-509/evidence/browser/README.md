# #509 — real-browser proof (select-all on new focus session)

jsdom (`src/pages/WinterRoute.test.jsx`, "Ticket #509" describe block)
proves the `setSelectionRange`/`preventDefault` wiring deterministically,
but cannot prove a real click repositions the caret at the clicked
coordinate, or that a real mousedown→focus→mouseup / touchend sequence is
actually defended. This script drives the real dev server instead (no
network stubbing needed — the From/To fields are interactive before any
fetch happens).

```bash
npm run dev -- --port 5183 --strictPort   # separate terminal, left running
node docs/ai/tasks/ticket-509/evidence/browser/browser-check.mjs
```

## Result (last run, 2026-12-10)

**9/9 checks passed.** Chromium 147.0.7727.15 (bundled with
`@playwright/test`), headless, real pointer/keyboard/touch-emulated
events — not WebKit, not a real device.

- `1280-is-mouse-click` (desktop, Icelandic): a real `page.mouse` click
  (mousedown → focus → mouseup) on the From field selects the entire
  confirmed name (`selectionStart`/`End` = 0/21); typing immediately
  after the click overwrites the whole name; Escape reverts the text and
  keeps focus; a **second** click within the same session (no blur in
  between) moves the caret instead of re-selecting; blurring to the To
  field and clicking back into From starts a new session and re-selects
  the whole name again.
- `1280-is-tab-focus`: DOM/tab order is From → swap button → To (see the
  `F4` comment above the swap button in `WinterRoute.jsx`), so
  Shift+Tab from the swap button lands on From — confirmed — and selects
  the entire name, matching the approved prompt's note that Tab already
  selects-all in desktop browsers and this must be preserved, not
  newly invented.
- `360-en-touch-tap` (mobile viewport, English, `hasTouch: true`
  context): a real `locator.tap()` on the From field selects the entire
  name; typing immediately after the tap overwrites it.

### Not covered here — real device hand-test still needed

Chromium touch emulation is **not** iOS Safari or Android Chrome on a
real phone. Per the approved prompt, this was not claimed as a real-device
verification. See `cc-report.md` for the short hand-test left for the
owner (tap From/To, type immediately, tap again to move the caret,
Escape/pick-from-list, Show route) on actual iPhone Safari and Android
Chrome.
