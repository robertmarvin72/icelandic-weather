# #475 — main homepage decision card width/text enlargement

## Ripley prompt v1 — PROMPT_REVIEW

Discussion only, no implementation. Owner authorizes a bounded HomeDecisionCard responsive lot, IS/EN and phone, fixing confirmed width/text-resize defects only; calculations/recommendations/access unchanged. Jonesy reviews APPROVED/REVISE, CC executes only a subsequently approved contract referenced by CURRENT READY_FOR_CC. Prior #475 lots (Best sites, Finder, A/B, shared picker, advisor) are accepted by owner on production/phone/ISEN, preserve them. This is the last currently proposed implementation lot before an explicit #475 scope/closure assessment, not authorization to audit/rebuild the entire website. #505 and unrelated test debt separate.

### Identify and read current surface

HomeDecisionCard.jsx at the homepage App call site: primary recommendation heading/body/caution, optional candidate/distance/improvement labels, three-row comparison table from #442 (wind/temperature/precipitation with current/candidate names and three-day caption), qualifier and existing action buttons. NOT RoutePlannerCard, A/B CampsiteComparisonSection, Brochure/InstantComparison or research pages. Read actual HomeDecisionCard, App wiring/handlers, useComparisonState, comparison display helpers, current tests and real merged translations to understand invariants. Hook/helpers/engine/access are read-only. Read previous #475 review corrections to avoid measuring only boxes while nested text overflows or swallowing assertions.

Current source observations, verify before action: root card px-4 py-3; outer flex row includes decorative dot and min-w-0 flex-1 content; heading/body include interpolated site names; candidate/improvement row already flex-wrap; table w-full max-w-full table-fixed, both site header cells truncate; first factor header sr-only; each factor row has label and two formatted numeric/unit cells; actions flex-wrap. Name truncation in a comparison header can make site/value association unclear; measure actual visible identity and record it rather than presuppose every intentional ellipsis is a defect. Preserve semantic column headers/caption and full accessible site identity. Differentiate table header truncation from shared picker's accepted selected-name design.

### Reproduce first and fix only confirmed failures

Use real homepage with small deterministic forecast/site fixtures and long realistic names (including one unbroken word), real IS/EN copy, raw metrics, a genuine zero and missing value. Reuse/extend comparison-wind-display-ticket-516.spec.js conventions: its homepage compact table is the relevant #442 surface; leave the InstantComparison/Brochure describe unchanged. Fixtures from current code must actually render the intended candidate-visible table, no-candidate/neutral or missing-data state, and Free locked vs Pro behavior without exposing gated data. Don't manufacture verdict literals: same-day/time/stubs, record rendered heading/body/cautions, candidate identity/order, date caption, cell numbers/units/dashes and CTA labels BEFORE edits and compare after.

Before production edits, write meaningful normal-containment assertions and run on CURRENT source. Save RED measurements and screenshots BEFORE throwing assertions. All-clean result is valid: report no change; already-clean state isn't a reason to redesign. At baseline375 IS and EN, desktop1280,640@dsf2 and375 root-font200% simulation, measure:
- card vs intended parent and FIXED design viewport;
- every present required text/control vs card and real clipping ancestors, text ranges/self-overflow for heading/body/caution/candidate/distance/improvement labels;
- table caption, current/candidate header identity, each factor label and BOTH numeric/unit/dash cells, qualifier and each CTA/button, not just table rect;
- overlap of same-row siblings and visible focus, no label/value/candidate association lost by clipping.
Check sr-only semantics appropriately: don't geometrically require deliberately screen-reader-only labels to paint. Visible essential data/site identity must remain accessible without relying solely on hover. When names intentionally abbreviate, document where the visible full identity is available for BOTH sites and whether association is understandable; no unsupported claim from accessible name alone.

### Minimal authorized production surface

HomeDecisionCard.jsx local markup/classes only; if empirically required, its immediate App hosting wrapper may receive a minimal sizing class without changed data/handlers or moving sections. Prefer wrap/word-break/min-width/responsive spacing, preserve desktop readability. No global CSS/font/breakpoint changes, text shrinking, abbreviated translations, hidden factor/value/header/CTA, whole-card horizontal panning or overflow-x:hidden to disguise a defect. This compact three-row/three-column comparison should reflow without data loss; preserve accessible caption/th/scope relationships if markup changes. Do not build a separate mobile renderer with divergent data or a new tooltip/modal/scroll framework. If correct reflow truly needs broader component/shared logic changes, STOP with exact failed measurement and smallest proposal.

No changes to model decisions/conditions, candidate selection/freshness, showCandidate/currentValuesVisible, stale-pair dashes, warning priority, hazard thresholds, score/order/ranking, comparison engine or improvement reason meanings. Preserve #442 source values: raw daily wind display, mean daily maxima temperature and accumulated precipitation, units/conversions/time window and qualifier, null as dash vs real0. Never substitute scoring-weighted values or infer missing measurements. Preserve Free/paid/manual Pro destination hiding/CTA behavior, canonical stay/move/consider tone, primary/secondary callback destinations and event counts/payloads. No new analytics/network/cache/storage/access behavior.

### Evidence and focused checks

375 CSS-px IS/EN and1280 desktop; optional320 spot check labeled narrow viewport, not zoom. 640@dsf2 is layout-equivalent emulation of1280-window200% browser zoom, NOT real zoom. At375 root-font200% is SIMULATION; assert representative computed sizes before/after and enumerate fixed-px exceptions (caption/badges may not double). Genuine browser zoom/phone text size remains owner acceptance unless actually checked. No new framework/scanner/device matrix.

Use fixed design width/documentElement.clientWidth consistently, not expanded mobile innerWidth alone. Compare page overflow with card hidden in scratch browser only to attribute unrelated overflow, quote actual values in report. No annotation-only blanket page-fit claim. At enlargement measure same full table/body/action inventory, not just heading. Capture full readable card evidence with table/CTAs present before assertions; inspect actual images and state capture artefacts honestly. Never catch and discard geometry assertions; absent conditional lines are explicitly recorded absent, not silently PASS.

Real Tab from known previous control to applicable CTA(s), Enter/Space invokes intended callback/event once, touch action remains usable. Test actual target/destination and value invariance using existing handlers/fixtures; no checkout/payment transactions or real external navigation required. Preserve selection/free-tier rules; no new tab stops on text.

Run HomeDecisionCard unit suite, relevant useComparisonState and comparison metric/raw-wind/display utilities/tests, and focused homepage part of #516/#442 browser spec plus new geometry cases. Existing compact-table numeric/access/analytics assertions stay intact. Don't change unrelated InstantComparison tests/production or stale #461 Finder spec. Targeted lint/build after production change; no full weather geometry coverage. Broader regressions only for demonstrated risk. No claimed WCAG/full-site compliance or revived #470 scanner/reader work.

### Delivery and handoff

Write home-decision/cc-report.md and small synthetic evidence: already-met vs fixed, RED/GREEN actual order, full descendant/state coverage, before/after numeric/text/CTA invariance, minimal files/why, truthful desktop changes and resize method/unverified limits. List unresolved concrete #475 findings separately from unreviewed pages; don't automatically add implementation lots. Recommend scope/closure assessment as NEXT step after owner acceptance, not new code. #475 is not automatically closed by CC.

Actual duration if tracked otherwise retrospective agent-effort estimate and human time unknown; no fabricated timesheet/payroll. No dependencies, Git stage/commit/push/deploy/stash/reset/checkout/restore, production/config/SQL/credential changes, external writes/issue closure/subagents. Preserve working changes; read-only Git/scratch allowed. STOP before protected logic/shared-scope expansion; optional polish not a blocker. Third review-round checkpoint applies to this distinct deliverable, no indefinite loop.

CC READY_FOR_CC→CC_IN_PROGRESS→home-decision/cc-report.md→CC_COMPLETE; Jonesy home-decision/result-review.md; Ripley final. Owner controls Git, actual device/zoom/production acceptance and subsequent #475 scope decision.

## Jonesy review

Pending. Append APPROVED/REVISE with demonstrated blockers separate from optional notes; review only, no implementation. Check realistic fixture/candidate/freshness/tier branches and table identity/semantic preservation.

## Jonesy review v1

**Verdict: APPROVED** with W1–W2 as conditions (measurement scope and fixture reachability, not a redesign) and notes N1–N4. No implementation by me. I read `HomeDecisionCard.jsx` (578 lines), its `App.jsx` call site (L469, no wrapper element: the card is rendered directly in the page column, so a hosting-wrapper edit is unlikely to be needed), and the #516 spec's fixture conventions. The prompt's source observations match the file (root `px-4 py-3`, `min-w-0 flex-1` content, `flex-wrap` candidate row and actions, `table-fixed` with `truncate` site headers, sr-only first header).

### Conditions

**W1 — The table is the real risk, and "table rect inside card" will not see it.** `table w-full max-w-full table-fixed` has no column widths, so the three columns share the width equally (I reproduced that with a plain-CSS copy of the markup in a 311px card: three 93px columns, with the sr-only header cell staying aligned to its data column, so header/column association is intact today). Consequences at 375 and especially at the root-font-200% simulation, where text doubles but padding and the card do not:
- Row labels (`<th scope="row">`) and value cells have no `break-words`/`overflow` rule. A fixed-layout cell does not clip, so an over-long label or value paints over the neighbouring column without enlarging the table. Contained-in-table and contained-in-card checks pass while the text overlaps its sibling. Measure each label, each of the six value cells and each site header against **its own cell rect** (text-range and self-clip) and check pairwise overlap along each row; include the genuine zero, a dash cell and a long unit string (for example the longest IS wind/precipitation value) in the fixture.
- Site headers use `truncate`. At 375 each header gets roughly a third of the table width, so both names are probably ellipsized at baseline already. The candidate's full name is also rendered in the candidate line above the table (L458, when the candidate is visible), but **the current site's name is rendered only in its truncated header cell** (L487; `currentSiteName` is not interpolated into the title or body). So for the current site the ellipsis hides the only visible identity in the card, unlike the accepted picker-trigger case where the full name stays visible elsewhere. Record the actual visible text of both headers at every size and, if the current site's name is cut, treat it as a candidate defect: prefer letting the header wrap (`break-words`, no `truncate`) over leaving it ellipsized, keeping `scope`/`caption` semantics, and report what the owner can read.

**W2 — Name every state and say how each is reached.** Visible states come from `comparisonState` and the canonical tone, not from the card alone. List in the report, with the fixture that reaches it: (a) Pro, candidate visible, full table (the #516 fixture is the base; its IS-375 case only asserts that the page does not overflow, so it is not geometry evidence); (b) candidate raw wind missing on one day (a dash cell with sr-only text); (c) Free locked move/consider (`model.locked`: no candidate, no table, only the upgrade CTA); (d) stay / unavailable / no candidate (no table); (e) stale pairing (`currentPairingFresh === false`: the current header reads the "updating" text and its cells are dashes). Where the card gets its verdict from the advisor's summary, the fixture must let the planner compute first, and the pre-edit snapshot must be taken the same way (rendered facts, no verdict literals). For (e), try to reach it by real wiring (for example by delaying the current site's forecast response); if it cannot be reached honestly, record "not reached" instead of faking it.

### Notes (not conditions)

- **N1 — Likely cheap fixes:** `break-words`/`min-w-0` on the row-label and value cells and the headers, and possibly a wider label column; these are hypotheses to measure first. If the only workable reflow is a different table structure, keep `caption`, `th scope` and the data; do not build a separate mobile renderer (the prompt already says so).
- **N2 — Fixed-px text does not double:** the `text-[10px]` badge and `text-[11px]` caption. List them as simulation exceptions; do not count them as defects.
- **N3 — Candidate row and actions already use `flex-wrap`,** so those may be clean; "already met" is a valid result. The CTA button is `inline-flex ... px-4` with arrow; measure its text range at the simulation.
- **N4 — Review loop and limits:** first result review is round 1; real zoom/phone acceptance stays with the owner; #475 closure assessment is a separate later step.

### Limits respected
No edits, no Git, no real API/analytics/tile calls, no `.env*` opened, `docs/ai/CURRENT.md` read only.
