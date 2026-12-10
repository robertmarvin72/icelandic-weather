# #509 — CC execution report

**See the "v2 round" section at the end of this file for the current,
corrected state** (Jonesy's result-review found a real bug, V1, in this
v1 round below; it is fixed in v2). This v1 section is kept unmodified as
the historical record.

2026-12-10. Executed against `ticket-509/approved-prompt-v1.md` (v1 round
of execution). Scope: PlaceField (`src/pages/WinterRoute.jsx`) selects the
whole displayed name on the first focus of a session (mouse/Tab/touch),
without re-selecting on later clicks/renders/typing within that same
session.

**Process note:** `CURRENT.md` was set to `CC_IN_PROGRESS` immediately
after the first code edit rather than strictly before it (the two edits
below were already made when the transition was applied). This is a
process deviation from the README's step order, recorded here per the
stale-pointer-recovery discipline; no step was skipped and no stage was
guessed — `CURRENT.md` reflects `CC_IN_PROGRESS` for the remainder of
this round.

## Change

`src/pages/WinterRoute.jsx`, inside `PlaceField`:

- Added `inputRef` (ref to the real `<input>` DOM node — React doesn't
  expose a selection API) and `selectArmedRef` (a ref, not state, so
  arming/disarming never triggers a re-render).
- `onFocus`: opens the list (unchanged) and additionally arms the guard
  and calls `el.setSelectionRange(0, el.value.length)` — selects the
  whole displayed name synchronously, no `rAF`/`setTimeout` deferral
  (the approved prompt only requires deferral-cleanup discipline *if*
  deferral is used; it isn't).
- `onMouseUp` / `onTouchEnd` (new): if armed, `preventDefault()` and
  disarm. This defends against the real mousedown→focus→mouseup (and
  touchstart→focus→touchend) sequence, where the browser's own default
  behavior would otherwise collapse the just-applied selection to the
  click/tap point — confirmed as the actual failure mode in real
  Chromium before this handler was added, not a theoretical risk.
  Disarming after the first such event (not on every mouseup/touchend)
  is what lets a **later** click/tap in the same session move the caret
  or select part of the text normally, per the prompt's requirement.
- `onChange` and `onBlur`: disarm the guard (typing or leaving the field
  cancels any pending defense; a stale armed flag could otherwise fight
  an unrelated later click).
- No change to `commit`/`revert`/`handleKeyDown`/rendering/options/ARIA/
  filtering — the existing query/placeId separation, Escape/blur-revert,
  and selection-from-list behavior are untouched.

No routing, data, caching, scoring, Free/Pro, backend/API, or dependency
changes. No new component framework or generic focus/gesture abstraction
— the fix is local to this one component.

## Tests added

`src/pages/WinterRoute.test.jsx`, new describe block "Ticket #509 —
PlaceField selects the whole name on a new focus session" (5 tests):

1. Programmatic/Tab-style focus (no competing mouse event) selects the
   entire name.
2. The real mousedown→focus→mouseup sequence: first `mouseup` is
   `defaultPrevented` (the guard firing); a later `mouseup` in the same
   session (simulating the user having moved the caret) is not — proven
   via the real `event.defaultPrevented` / `fireEvent` return value, not
   an assumption.
3. `touchend` is defended the same way, and only once per session.
4. Typing right after focus disarms the guard so a later `mouseup` never
   re-fights an unrelated click.
5. Blur + refocus starts a new session and re-arms the guard.

These are deliberately narrow — jsdom has no real layout, so it cannot
prove a click repositions the caret at a clicked coordinate; that part is
proven in real Chromium instead (below). `fireEvent.change` alone is
never treated as proof of overwrite in the jsdom tests — the actual
overwrite behavior (typing after a real click/tap) is checked in Chromium.

## Real-browser verification (Chromium, bundled with `@playwright/test`, headless)

Script: `docs/ai/tasks/ticket-509/evidence/browser/browser-check.mjs`
(see its own `README.md`). Drives the real dev server (no network
stubbing — the fields are interactive before any fetch). Chromium
147.0.7727.15.

**9/9 checks passed:**

- Desktop (1280px, Icelandic), real `page.mouse.click`: first click
  selects the whole name (`selectionStart`/`End` 0/21); typing
  immediately after overwrites it; Escape reverts the text and keeps
  focus; a second click in the same session (no intervening blur) moves
  the caret instead of re-selecting; blur + re-click starts a new
  session and re-selects the whole name.
- Desktop, Tab focus: confirmed real DOM/tab order is From → swap
  button → To (existing `F4` comment in the file); Shift+Tab from the
  swap button lands on From and selects the whole name — this preserves
  existing Tab-selects-all browser behavior, not a new invention (per
  the prompt's own caution not to claim Tab was "broken").
- Mobile viewport (360px, English, `hasTouch: true` context), real
  `locator.tap()`: tap selects the whole name; typing immediately after
  overwrites it.

One test-authoring mistake caught and fixed before it was reported as a
finding: the first version of the Tab-focus check assumed Shift+Tab from
the **To** field lands directly on **From** — it actually lands on the
swap button that sits between them in DOM/tab order (by design, ticket
#492 F4). Fixed to focus the swap button first; not a product bug.

### Explicitly NOT verified — real device hand-test still needed

Chromium touch emulation (`hasTouch: true`) is not iOS Safari or Android
Chrome on an actual phone, per the approved prompt's own caution. Neither
a real device nor Playwright WebKit was used. **Hand-test request for the
owner**, on actual iPhone Safari and actual Android Chrome:

1. Tap the From field, then the To field — each selects the whole name.
2. Type immediately after a tap — it overwrites the whole name (not
   inserts into it).
3. Tap again (same session) to move the caret, or select part of the
   text, or edit a single character — this must work without the field
   re-selecting everything.
4. Escape (hardware/IME) or tapping elsewhere (blur) reverts to the
   confirmed name as before; picking a place from the suggestion list
   still works; Show route still works.

Not claiming this hand-test was performed — it was not — and not closing
#509 until the owner has reviewed these results/limits, per the approved
prompt.

## Validation run

- `./node_modules/.bin/vitest.cmd run src/pages/WinterRoute.test.jsx` —
  102/102 passed (97 pre-existing + 5 new).
- `./node_modules/.bin/vitest.cmd run src/pages/WinterRouteFixed.test.jsx`
  — 40/40 passed, unaffected (no change in scope there).
- `npm run lint` — clean, 0 errors.
- `npm run build` — succeeded (pre-existing >500kB main-chunk warning,
  unrelated to this change).
- Did **not** run the full routing suite or coverage — out of scope per
  the approved prompt for this local UX change.

## STOP conditions / scope

No change required outside `PlaceField`/its own tests. No new
dependency, no `@testing-library/user-event`, no new e2e framework (reused
the existing ad-hoc `@playwright/test` + dev-server pattern already used
by prior ticket-493 rounds' own evidence scripts). No stage/commit/push/
deploy/GitHub action taken; no issue closed.

---

## v2 round — V1 fix (`approved-prompt-v2.md`)

2026-12-10. Jonesy's result-review (`result-review.md`) found one real
bug, V1, in the v1 round above, confirmed in real Chromium: `onFocus`
armed the one-shot mouseup/touchend defense on **every** focus, including
Tab/Shift+Tab, a `<label>` click, and a programmatic `el.focus()` — none
of which fire a matching mouseup/touchend afterward to consume it. The
user's **next, unrelated click** (intended to move the caret) then got
its mouseup wrongly `preventDefault()`-ed, so the first click after such
a focus did nothing and a second click was needed. Ripley's final
assessment on that review was `REVISE`; the owner authorized this one
narrow follow-up round, not a new Jonesy prompt-approval.

**Process note:** `CURRENT.md` was set to `CC_IN_PROGRESS` before any
code change this round (unlike the v1 round, where it was set
immediately after the first edit) — the approved prompt's own "staðfesta
READY_FOR_CC... færa í CC_IN_PROGRESS áður en appkóða er breytt" was
followed in order this time.

### Fix

`src/pages/WinterRoute.jsx`, `PlaceField`:

- Added `pointerDownRef`, set `true` only by a new `onMouseDown` handler
  on the input itself.
- `onFocus` still calls `setSelectionRange(0, length)` on **every**
  focus (Tab/label/programmatic focus must still select the whole name —
  that part of v1 was correct and is unchanged), but now arms
  `selectArmedRef` only by reading and immediately consuming
  `pointerDownRef` (`selectArmedRef.current = pointerDownRef.current;
  pointerDownRef.current = false;`) — so the one-shot mouseup defense
  only arms when a mousedown on this input is what caused this specific
  focus.
- `onMouseUp` now also clears `pointerDownRef` (in addition to its
  existing `selectArmedRef` disarm), so a mousedown on an
  **already-focused** input (no new focus event to consume it) can't
  leave a stale flag sitting around for some later, unrelated focus.
- `onBlur` also clears `pointerDownRef` (in addition to `selectArmedRef`),
  same reasoning.
- Removed the `onTouchEnd` handler entirely (**A1**, the result-review's
  optional simplification, taken): the real Chromium touch sequence is
  `touchstart → touchend → mousedown → focus → mouseup → click` — focus
  (and thus arming) only happens *after* touchend, so a touchend handler
  here could never have defended the first tap anyway; the synthesized
  mousedown/mouseup that follows touchend is what `onMouseDown`/
  `onMouseUp` already cover. Confirmed against real Chromium event
  instrumentation before removing it (see
  `evidence/browser-v2/debug-touch.mjs`), not merely inferred.

No other line changed. Everything v1 already got right (first click/tap
selects the whole name, immediate typing overwrites it, later same-session
clicks move the caret, blur+refocus re-arms, query/placeId separation,
Escape/revert, selection-from-list, swap, Show route, IS/EN, ARIA,
>=16px input) is unmodified and reconfirmed below, per the prompt's
"Varðveita" section.

### Tests added/changed

`src/pages/WinterRoute.test.jsx`, "Ticket #509" describe block (still 5
tests — one replaced, one added, net count unchanged):

1. **New — the V1 regression itself**: `fireEvent.focus` with **no**
   preceding `mouseDown` still selects the whole name, but the immediately
   following `mouseUp` is confirmed **not** `defaultPrevented` (previously
   this assertion did not exist; the old version of this test only
   checked the selection, which is why 102/102 green didn't catch V1).
2. The mousedown→focus→mouseup sequence: unchanged behavior, still
   defends the first mouseup and not a later one.
3. **New**: a mousedown on an already-focused input, followed by blur and
   a later unrelated focus, does not leave the guard armed — proves
   `pointerDownRef` doesn't leak across sessions.
4. Typing right after a mousedown-caused focus disarms the guard —
   updated to explicitly start from a mousedown-caused focus (previously
   implicit).
5. Blur + refocus (via mousedown) re-arms — updated the same way.

The old "touchend is defended" test was removed (A1 — there is no longer
an `onTouchEnd` handler to test, and that test's own `focus → touchend`
sequence never matches the real browser order anyway, which the
result-review flagged as a reason the old green test proved nothing
about real touch behavior).

### Real-browser verification (Chromium, bundled with `@playwright/test`, headless)

Separate evidence, not overwriting v1's: `docs/ai/tasks/ticket-509/evidence/browser-v2/`
(`browser-check.mjs`, plus two small instrumentation scripts,
`debug-touch.mjs` and `debug-plain-input.mjs`, kept as evidence for two
findings during this round — see below). Chromium 147.0.7727.15.

**17/17 checks passed:**

- The same 9 checks from v1's `evidence/browser/browser-check.mjs`,
  re-run against the fixed code — still green (mouse click, Tab focus,
  360px touch tap).
- **4 new regression checks**, matching the result-review's own measured
  table: Shift+Tab → one click now moves the caret (previously needed
  two); `<label>` click → one click moves the caret; programmatic
  `el.focus()` → one click moves the caret; a touch-context
  `el.focus()` → one tap's own real synthetic `mouseup` is confirmed not
  `defaultPrevented` (see below for why caret-position itself isn't
  asserted in that last case).

**Two findings made and documented during this round, not glossed
over:**

- A caret-position assertion for the touch-tap scenario initially
  failed. Root-caused with `debug-plain-input.mjs`: a **bare native
  `<input>` with no app code at all**, holding a full selection, does
  not have its caret repositioned by a `locator.tap()` at a specific
  coordinate in headless Chromium either — this is a limitation of
  headless touch-to-caret-position synthesis itself, not a `PlaceField`
  bug. Replaced that assertion with an environment-independent one: the
  tap's own real synthetic `mouseup` event's `defaultPrevented` value
  (confirmed via `debug-touch.mjs` that `locator.tap()` genuinely
  dispatches `touchstart → touchend → mousedown → mouseup → click`, not
  a partial/synthetic-free sequence).
- The Tab-focus check in v1's own evidence already correctly targeted
  the swap button (not a mistake repeated here).

### Not re-verified this round

jsdom-level WinterRoute/WinterRouteFixed tests, lint, and build were
re-run in full (below) — not merely assumed from v1.

### Explicitly still NOT verified — real device hand-test still needed

Unchanged from v1: no real iPhone Safari or Android Chrome, no Playwright
WebKit. The owner's hand-test request from v1 stands, unchanged:

1. Tap the From field, then the To field — each selects the whole name.
2. Type immediately after a tap — it overwrites the whole name.
3. Tap again (same session) to move the caret, select part of the text,
   or edit a single character — must work without re-selecting
   everything.
4. Escape/blur reverts to the confirmed name as before; picking a place
   from the suggestion list still works; Show route still works.

Not claiming this hand-test was performed — it was not — and not closing
#509 until the owner has reviewed these v2 results, per the approved
prompt.

### Validation run (v2)

- `./node_modules/.bin/vitest.cmd run src/pages/WinterRoute.test.jsx src/pages/WinterRouteFixed.test.jsx`
  — 142/142 passed (102 + 40, same totals as v1 — one v1 test replaced,
  one added, net zero change in `WinterRoute.test.jsx`'s own count).
- `npm run lint` — clean, 0 errors.
- `npm run build` — succeeded (same pre-existing >500kB chunk warning).
- Did not run the full routing suite/coverage, per the approved prompt.

### STOP conditions / scope (v2)

No change outside `PlaceField`/its own tests/evidence. No new dependency,
no new device-testing framework, no Jonesy-approved new scope beyond the
V1 fix and A1 (A1 taken as the optional simplification it was offered
as). No stage/commit/push/deploy/GitHub action taken; `#509` not closed.
Next step is Jonesy's result-review of **this** fix, with the prior
`REVISE` preserved in `result-review.md`.
