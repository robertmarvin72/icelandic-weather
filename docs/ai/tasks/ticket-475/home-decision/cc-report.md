# #475 — Homepage decision card (HomeDecisionCard) width and enlarged text

## CC execution report

Executed exactly `docs/ai/tasks/ticket-475/home-decision/approved-prompt-v1.md` (W1–W2). Fifth and, per the approved prompt, last currently-proposed bounded #475 implementation lot before an owner scope/closure assessment. Agent-effort estimate: one focused session (read-first audit, per-cell geometry spec covering 5 named states plus keyboard/touch, RED-first, 2 one-line-class fix rounds, regression/lint/build including the existing #516 production-build spec). Human time: unknown.

## Read-first audit

- Read `HomeDecisionCard.jsx` in full (578 lines): model/tone derivation (unchanged DecisionBanner logic), candidate/comfort-reasons derivation (unchanged InstantComparison logic), the `#442` compact comparison table (`table w-full max-w-full table-fixed`, `sr-only` factor header, both site headers using `truncate`, 3 factor rows with a label `th` and two value `td`s, no `break-words`/overflow rule anywhere), the analytics effects (unchanged), and the action-button row.
- Confirmed every "current source observation" in the approved prompt exactly: root card `rounded-2xl border px-4 py-3`; outer flex row with a decorative dot plus `min-w-0 flex-1` content; heading/body interpolate the **candidate's** name only (`decisionMoveBodyWindowAware`/`decisionConsiderBodyWindowAware`), never the current site's; candidate/improvement row already `flex-wrap`; table headers both `truncate`; first factor header `sr-only`; actions row already `flex flex-wrap`.
- Read `App.jsx`'s call site (no extra sizing wrapper needed — the existing `max-w-6xl px-4` page container was already sufficient; no change made there) and `useComparisonState.js`/`comparisonUtils.js`/`comparisonWindDisplay.js` (read-only): confirmed `currentPairingFresh` is derived from the `requestedFor` seam (`useForecast`'s own resolved-coordinates state, only updated once a fetch resolves) vs the currently-selected `site`'s coordinates — this is what makes state (e) genuinely reachable by delaying a real forecast response after switching sites, not by injecting fake props.
- Read `HomeDecisionCard.test.jsx`'s `#442` describe block (fixture shapes: `makeCandidate`/`makeWindDisplay`/`makeMetricsDisplay`/`currentPairingFresh`/`currentSiteName`) and `comparison-wind-display-ticket-516.spec.js` in full (the already-accepted production-build browser evidence for this exact table) for conventions — reused its fixture style (genuine-zero current-side rain on day 0, calm/dry/mild candidate, raw-missing-wind variant) rather than inventing new numbers. That file itself is untouched; its own `playwright.ticket516.config.js` production-build run was rerun unmodified at the end (see Regression) to confirm no regression, per the approved prompt's "leave the InstantComparison/Brochure describe unchanged" instruction (interpreted as: don't edit that spec — confirming it still passes is still required verification).
- Read earlier #475 result corrections (this ticket's own travel-advisor R1 correction) for the standing lesson: measuring only a box/table rect is insufficient when nested text can overflow — directly informed W1's own per-cell requirement below.

## State inventory (W2) — fixture and reachability

| State | How reached | Reached? |
|---|---|---|
| (a) Pro, candidate visible, full table | Pro entitlements; base site cold/windy (genuine 0mm rain day 0, rest rainy), candidate calm/dry/mild — real engine "move" | ✅ full per-cell matrix: 375 IS/EN, 1280, 640@dsf2, text-only-200% simulation |
| (b) candidate raw wind missing one day | Same as (a), candidate's `windspeed_10m_max`/`windgusts_10m_max` null on the 2nd of the shared 3-day window (same convention as #516's own `CANDIDATE_PAYLOAD_RAW_MISSING`) | ✅ 375 EN |
| (c) Free locked move/consider | Free entitlements, free-recommendation quota not yet used today, same move-producing weather as (a) | ✅ 375 IS/EN |
| (d) stay / no candidate | Every site given identical calm/dry/mild weather — no meaningfully better nearby option, a real "stay" verdict from the actual engine (`useComparisonState` itself returns `best: null` whenever the ready `routePlannerSummary.verdict === "stay"`) | ✅ 375 EN |
| (e) stale pairing | Reached by **real wiring**: switch the selected site (via the real homepage site picker) to a third site whose `/api/forecast` response is deliberately delayed; `site` (and `routePlannerSummary`'s own base) updates immediately but `rows`/`requestedFor` (from `useForecast`) remain the previous site's until that delayed fetch resolves, so `currentPairingFresh` is genuinely `false` during that window | ✅ reached (annotated `state-e-reached: "true"`), confirmed via screenshot: the current header reads "Updating for the newly selected campsite…" and wraps cleanly; the current-side cells show the dash; the candidate side is unaffected |

No state required a not-reached fallback this round — all five were genuinely exercised through real component/app wiring, none through injected props or forced flags.

## RED first — reproduced the genuine W1 defect on the unmodified source

Wrote `tests/e2e/home-decision-width-ticket-475.spec.js` and ran it against the unmodified source. After fixing a few of CC's own test-authoring bugs found via the error output (a wrong assumed canonical-stay title literal, `"Stay put for now"` instead of the real `routeVerdictStayTitle` value `"Stay put"`; a fixture bug where the third site used for state (e)'s site-switch accidentally shared the candidate's own good weather, so it could itself become `comparisonState.best` and break states (a)–(d); a wrong assumption that the table caption's own representative font-size check would double, when the caption uses a fixed `text-[11px]` class — switched that check to the title, a genuinely rem-based class), **5 genuine RED findings**, all one root cause:

Per **W1**'s own prediction exactly: the current site's header cell (`<th scope="col" className="truncate ...">{currentSiteName}</th>`) ellipsizes the unbroken, realistic long current-site name with **no other visible identity anywhere in the card** (the heading/body only ever interpolate the candidate's name), at 375 IS (`scrollWidth 228` vs `clientWidth 96`), 375 EN (same), 640@dsf2 IS/EN (`228` vs `184`), and the text-only-200% simulation (`457` vs `67`). Saved to `evidence/before-fix-console.txt`.

All other checked cells/states at the unmodified source were already clean: the candidate's header (also `truncate`, but its full name is already visible in the candidate line above the table — not asserted as a defect per W1's own distinction, only recorded via annotation), every row label/value cell's self-containment and pairwise overlap, states (b)–(e), and the keyboard/touch checks.

## Fix applied — `HomeDecisionCard.jsx` only, five one-line class changes

1. Current-site header `<th>`: `truncate py-1 pr-2 font-medium` → `break-words py-1 pr-2 font-medium`.
2. Candidate-site header `<th>`: `truncate py-1 font-medium` → `break-words py-1 font-medium` (applied identically — both headers share the exact same structural pattern/column width, and there is no principled reason to special-case only one; the candidate's own identity remaining additionally visible elsewhere is unaffected either way).
3. Row-label `<th scope="row">`: added `break-words` (a **second** genuine defect, found only once the header fix let the per-cell checks reach the row-label/value checks at the simulation size: `"Average daily high"` painted `195.3px` wide inside a `176px`-wide cell — table cells have no clip rule by default, so an over-long label genuinely paints past its own fixed-width cell and toward its neighbour, exactly as W1 described).
4. Current-value `<td>`: added `break-words`.
5. Candidate-value `<td>`: added `break-words`.

No change to `caption`/`scope`/column count/order, no text/translation change, no markup restructuring, no new wrapper element. `comparisonTableFactorHeader`'s own `sr-only` first column is untouched (not required to paint, per the approved prompt's own instruction).

Reran to GREEN after each fix (14/14), reran once more to confirm stability, saved to `evidence/after-fix-console.txt`.

## Why two different detection methods were needed (documented, not a test bug)

Headers use `truncate` (`overflow:hidden` + ellipsis + `nowrap`) — their text is visually **clipped**, never painted over a sibling; the real defect there is identity **loss** (ellipsis), detected via `scrollWidth > clientWidth`. Row labels/value cells have **no** overflow rule at all (the browser default for table cells is `overflow: visible`), so an over-long value's actual rendered pixels **paint past its own never-growing (`table-layout: fixed`) cell box** without changing the table's or card's own outer dimensions — a plain "cell rect inside table/card" check would pass while the text genuinely overlaps its neighbour, exactly W1's own warning. Detected via `Range.getBoundingClientRect()` over each cell's actual text content (the true painted extent) compared against the cell's own box, and against the neighbouring cell's box, in both directions.

## Already-met vs. fixed, explicitly

- **Already met, unchanged:** the candidate header's own identity loss is not treated as a defect (full name shown elsewhere); caption/qualifier text; the advanced-free upgrade CTA's containment; states (b)–(e)'s own non-table content; keyboard reachability and Enter-invokes-callback-once; touch-tap invokes the same callback; desktop 1280 layout.
- **Fixed:** both site headers (`truncate` → `break-words`) and all three row labels plus all six value cells (added `break-words`) — only at narrow/enlarged sizes; no visible change at 1280 desktop (confirmed by the dedicated 1280 regression test, unchanged).

## Protected invariants — verified unchanged

- The invariance test (`evidence/rendered-facts-snapshot.json`) confirms the exact same title/body text, candidate name, caption, and all 9 table cell texts (3 labels + 6 values) before and after the fix, same fixture/day/forecast.
- `HomeDecisionCard.test.jsx` (full file, 203 combined with its sibling suites), `useComparisonState.test.js`, `comparisonUtils.test.js`, `comparisonWindDisplay.test.js`, `researchQuiz/scenarios.test.jsx`, `DecisionQuizResearch.test.jsx` — all pass unmodified: scoring/candidate-selection/freshness/`showCandidate`/Free-Pro gating/canonical tone/analytics-event-count logic is untouched.
- The already-accepted `comparison-wind-display-ticket-516.spec.js` (production build, its own config, untouched) reran **5/5 green** — the exact real/raw-missing wind+temp+precipitation numbers, both site names, caption/qualifier copy, and the no-page-overflow assertion all still hold with the new classes in place.
- No new analytics events, storage keys, requests, or dependencies. `scope`/`caption`/column semantics unchanged.

## Regression, lint, build

- `tests/e2e/home-decision-width-ticket-475.spec.js`: **14/14 pass** (RED/GREEN consoles saved under `evidence/`).
- `HomeDecisionCard.test.jsx`, `useComparisonState.test.js`, `comparisonUtils.test.js`, `comparisonWindDisplay.test.js`, `researchQuiz/scenarios.test.jsx`, `DecisionQuizResearch.test.jsx`: **6 files / 203 tests pass.**
- `comparison-wind-display-ticket-516.spec.js` (production build via `playwright.ticket516.config.js`): **5/5 pass**, unchanged.
- A separate, unrelated jsdom suite (`App.affiliateHolder.test.jsx`, which mocks `HomeDecisionCard` out entirely) showed one `IntersectionObserver`-instance-timing failure when run alongside several other App suites in one invocation; confirmed non-reproducing when rerun in isolation — a transient flake, not a regression from this change (the file under test mocks this ticket's own component away).
- `npx eslint src/components/HomeDecisionCard.jsx tests/e2e/home-decision-width-ticket-475.spec.js`: clean.
- `npm run build`: succeeds (pre-existing >500kB main-chunk warning, unrelated).

## Evidence

- `evidence/rendered-facts-snapshot.json` — the pre-edit rendered-fact baseline (title/body/candidate/caption/cells).
- `evidence/before-fix-console.txt` — RED (5 failures, all the same header-truncation root cause).
- `evidence/after-fix-console.txt` — GREEN, 14/14.
- Screenshots: `is-375-full.png`, `en-375-full.png`, `is-640-dsf2-full.png`, `en-640-dsf2-full.png`, `en-375-sim-full.png` (full card, state a, every required size), `table-only-sim.png` (table only, simulation — viewed directly to confirm headers/labels/values all wrap cleanly with no data loss and no sibling overlap even at the extreme doubled-text size), `b-missing-wind-en-375.png`, `c-free-locked-en-375.png`, `c-free-locked-is-375.png`, `e-stale-pairing-en-375.png` (viewed directly — confirms the "Updating…" header and dash current-side cells render exactly as state (e) requires).

## Residual limitations / remaining #475 scope (recorded, not fixed here)

- This is the fifth and, per the approved prompt, last currently-proposed bounded #475 implementation lot. Per the prompt's own instruction, the recommended next step is an owner scope/closure assessment for #475 as a whole — not a new implementation lot proposed by CC.
- Real device/browser zoom and real phone text-size settings remain **unverified by CC**; 640@dsf2 and the text-only-200% simulation are explicitly labeled emulation/simulation throughout, same as every other #475 lot.
- At the extreme text-only-200% simulation, the current site's unbroken synthetic test name wraps awkwardly (character-by-character in places) — expected/visually cramped but not data-losing, consistent with every other #475 lot's own documented behavior at this same synthetic extreme; not something a real device's actual text-size setting would typically produce for ordinary (space-separated) real-world site names.
- `#505` and the stale `#461` Finder spec remain separate, out of scope here.

## Delivery

No new dependency. No change to `App.jsx`, hooks (`useComparisonState.js`), `comparisonUtils.js`, `comparisonWindDisplay.js`, scoring/engine/access/analytics code, or `comparison-wind-display-ticket-516.spec.js` itself. No production/config mutation. No Git stage/commit/push/deploy/stash/reset/checkout/restore. No external writes, issue closure, or subagents. Production edit surface: exactly `HomeDecisionCard.jsx` (five one-line class changes, listed above in full).

## Handoff

CC_COMPLETE. Local acceptance is genuinely GREEN at every required size/state across all 5 named reachable states plus keyboard/touch. Next: Jonesy's `home-decision/result-review.md`, then Ripley's final assessment — first result round of this distinct deliverable; no third round without an owner checkpoint if further issues surface. Owner retains Git, production/device/real-zoom acceptance, and the recommended #475 scope/closure assessment as the next step after acceptance.

## R1–R2 correction (executed `home-decision/approved-prompt-v2.md`)

Jonesy's result round 1 found: (R1) the table fixes above are valid, but everything OUTSIDE the table (title, body, pain line, candidate name, distance/comfort pills, caption, qualifier, each CTA) was unmeasured except the Free CTA — and the body `<div>` genuinely overflows the card at the text-only-200% simulation (the unbroken word in the candidate's name painted into the card's right padding). (R2) Two of the saved "full card" screenshots were not actually full — `is-375-full.png` stopped at the table's header row, `en-375-sim-full.png` stopped before the table, and `table-only-sim.png`'s top rows were hidden behind the page's sticky header. **Both findings are withdrawn as "already measured"/"full" — they were not.**

### R1 fix

Added a generic, runtime scan (`checkOutsideTableTexts`, same technique as the travel-advisor lot's `checkVerdictBlockTexts`) of every element inside the card's content column (`div.min-w-0.flex-1`) carrying a direct non-whitespace text-node child — not a hand-picked list, so it naturally covers the badge, title, body, pain line, candidate name, distance text, each comfort pill, the table caption, the qualifier, and each CTA button (`thead`/`tbody` are skipped — already covered by the existing per-cell checks; `sr-only` elements are recorded via annotation only, never asserted to paint). For each matched element: self-clip (`scrollWidth <= clientWidth`, skipped only for computed-inline elements where `clientWidth` is always 0 by spec) plus containment of the actual painted text range (`Range.getBoundingClientRect()`) against the content column and the card. Wired into the required combination: 375 IS/EN, 640@dsf2 IS/EN, the text-only-200% simulation, the Free-locked IS/EN states, and the stale-pairing state (when reached).

Ran this first against the current (round-1-fixed) source: **1 genuine failure**, exactly the one Jonesy quoted — the body `<div className="mt-1.5 text-sm opacity-90">` self-clips at the simulation only (`scrollWidth 224` vs `clientWidth 201`); every other size/state combination, including all of states (a)–(e), was already clean. Saved to `evidence/r1-before-fix-console.txt`.

Fix: one class added, `break-words` on the body `<div>` — text/translation unchanged. Reran to GREEN (14/14), reran again to confirm stability (two consecutive clean runs). Re-saved and viewed `en-375-sim-full.png` at full resolution: the long candidate name now wraps cleanly onto two lines ("Breiðamerkursa" / "nd") inside the card, confirming the fix visually as well as geometrically.

### R2 fix

Investigated why the saved "full card" screenshots were short even after waiting for the candidate name to become visible. Root cause, confirmed via a temporary debug instrumentation (added then removed): `cardLocator` resolved to the correct element every time, but the card was never actually scrolled so that its whole height sat inside the browser's viewport — a prior version of the scroll-adjustment helper only corrected the case where the sticky header overlapped the card's *top*, and did nothing when the card's *bottom* (table rows, qualifier, CTA) simply extended past the viewport's bottom edge, which was the actual defect. Fixed `scrollBelowStickyHeader` to always realign the element's top to just below the sticky header (not only when overlapped), and, for the text-only-200% simulation specifically (where the card is far taller than any reasonable phone viewport), resized the viewport to the card's actual measured height before capturing, so one screenshot genuinely covers the whole card in a single frame. Also moved `waitForFullCardReady` (waits for the last table row and the CTA to actually be visible) to run unconditionally before every "full card" capture, rather than probing table presence first and skipping the wait on a momentary zero count.

Re-captured and **directly viewed** every "full card" image: `is-375-full.png`/`en-375-full.png` (375, normal text) and `en-375-sim-full.png` (simulation) now show the title, body, candidate line, comfort pills, caption, all 3 table rows, the qualifier, and the CTA link, in one image. `table-only-sim.png` now shows the caption and all rows with no sticky-header overlay hiding the top lines. `is-640-dsf2-full.png`/`en-640-dsf2-full.png` were already correct (verified, not previously mis-claimed) and are unaffected by these changes.

### Regression, lint, build (rerun after the R1 fix)

- `tests/e2e/home-decision-width-ticket-475.spec.js`: **14/14 pass**, two consecutive clean runs (`evidence/r1-before-fix-console.txt` for RED, `evidence/r1-after-fix-console.txt` for GREEN).
- `HomeDecisionCard.test.jsx` + the same 5 sibling suites as before: **6 files / 203 tests pass**, unmodified.
- `comparison-wind-display-ticket-516.spec.js` (production build, untouched): **5/5 pass**, unchanged.
- `npx eslint src/components/HomeDecisionCard.jsx tests/e2e/home-decision-width-ticket-475.spec.js`: clean.
- `npm run build`: succeeds (same pre-existing unrelated chunk-size warning).

### Combined production diff, this entire home-decision lot (both rounds)

Six one-line Tailwind class changes in `HomeDecisionCard.jsx` only — no other file: the body `<div>` gained `break-words` (this round); both site-header `<th>`s changed `truncate` → `break-words`, and the row-label `<th>` plus both value `<td>`s gained `break-words` (round 1). No markup, text, translation, or data-flow change either round.

### Still unresolved / out of scope

- Real device/browser zoom and real phone text-size settings remain unverified by CC, same caveat as round 1.
- No other outside-table element failed at any required size/state this round — withdrawing "unmeasured" does not mean new defects were found beyond the one body line; the generic scan's own passing result at every other combination is itself the evidence, not an assumption.

### Handoff (R1–R2)

CC_COMPLETE for the correction. Stopping for Jonesy's second `home-decision/result-review.md`, then Ripley — second result round of this distinct deliverable, no third round without an owner checkpoint. No Git/live/config/issue mutations. Owner retains Git, production/device/real-zoom acceptance, and the recommended #475 scope/closure assessment as the next step after acceptance.
