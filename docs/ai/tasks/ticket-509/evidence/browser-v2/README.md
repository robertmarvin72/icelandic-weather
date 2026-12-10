# #509 v2 — real-browser proof of the V1 fix

Separate from `../browser/` (v1's own evidence, left untouched). Proves,
in real Chromium, the fix for Jonesy's result-review V1 finding: the
one-shot mouseup/mousedown defense must arm only when a mousedown on the
input itself caused the focus — never for Tab, a `<label>` click, or a
programmatic `el.focus()` — because those have no matching mouseup to
consume the guard, so the user's next, unrelated click used to get
swallowed (first click moved nothing; a second click was needed).

```bash
npm run dev -- --port 5184 --strictPort   # separate terminal, left running
node docs/ai/tasks/ticket-509/evidence/browser-v2/browser-check.mjs
```

## Result (last run, 2026-12-10)

**17/17 checks passed.** Chromium 147.0.7727.15 (bundled with
`@playwright/test`), headless.

### Retained from v1 (still green on the fixed code)

The same 9 checks from `../browser/browser-check.mjs` (desktop mouse
click, Tab focus, 360px EN touch tap) — unchanged behavior, now running
against the v2 code.

### New — the four regression scenarios the result-review asked for

- `shift-tab-then-one-click`: Shift+Tab (from the swap button) still
  selects the whole name; the very next click moves the caret on the
  **first** try (previously required two clicks — the V1 bug).
- `label-click-then-one-click`: clicking the `<label>` text ("Frá")
  focuses the input and selects the whole name; the next click moves the
  caret on the first try.
- `programmatic-focus-then-one-click`: `el.focus()` (e.g. a restored
  focus) selects the whole name; the next click moves the caret on the
  first try.
- `touch-programmatic-focus-then-one-tap`: `el.focus()` in a touch
  (`hasTouch: true`) context selects the whole name. Caret-position
  movement from a synthetic tap could **not** be asserted reliably — see
  below — so this checks the underlying signal instead: the tap's own
  real synthetic `mouseup` (Playwright's `locator.tap()` genuinely
  dispatches `touchstart → touchend → mousedown → mouseup → click`,
  confirmed via instrumented listeners, `debug-touch.mjs`) is **not**
  `defaultPrevented`, proving the guard correctly did not arm.

### Why caret-position isn't asserted for the touch-tap scenario

`debug-plain-input.mjs` taps a bare native `<input>` with **no app code
at all** at a specific coordinate while it holds a full selection — the
selection does not change. This is a known limitation of headless
Chromium's synthetic touch-to-caret-position behavior, not something
this component controls, so asserting it here would test the test
harness, not `PlaceField`. The `defaultPrevented` check above is the
environment-independent signal that actually matters: it directly proves
whether the app's own guard fired, which is what the bug and the fix are
about.

### Still not proven anywhere — real device

Neither this round nor v1 used a real phone or Playwright WebKit. The
owner's iPhone Safari / Android Chrome hand-test (see `cc-report.md`)
remains required before closing #509, per the approved prompt.
