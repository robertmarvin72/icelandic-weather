# #439 — Approved correction prompt v2 — R1/R2 only

Jonesy correction prompt review v2 APPROVED. Original approved-prompt-v1.md and earlier report/review remain immutable history. This file authorizes only the two copy corrections, focused test/content pins and correction reporting below; do not reimplement or expand the original deliverable. Execute on owner's Prompt approved instruction with CURRENT READY_FOR_CC referencing this file. No numeric/scoring/decision change.

### Exact corrections only

1. **R1 — distance exception:** In both languages qualify the distance paragraph with the current hazard-improved bypass. Keep existing context, add immediately after the distance-bar sentence:
   - EN: “When your current site has weather cautions the other site avoids, a smaller gain can be enough, even farther away.”
   - IS: “Ef aðgátarmerkingar vegna veðurs eru á núverandi stað en ekki hinum getur minni stigamunur dugað, jafnvel þótt hinn staðurinn sé fjær.”
   Use “aðgátarmerkingar” rather than “veðurviðvaranir” so this cannot be mistaken for an official warning. Match the EN last-resort fallback in ScoreExplanation.jsx to the revised EN translation. Do not change requiredDelta/distance/hazard-improved logic or add a numeric threshold to product prose.
2. **R2 — forecast, not measurement:** In scoreExplanationClassesBody replace EN “today's measured maximum” with “today's forecast maximum”; replace IS “mældur hámarksvindur dagsins” with “spáður hámarksvindur dagsins”. Match the component's EN fallback. Keep the raw-vs-weighted explanation otherwise intact.
3. Add one focused real `decideCandidate` regression test in relocationEngine.distanceMinDelta.test.js: base carries warn-level weather cautions on both days, candidate avoids them, two better days, distance200km, deltaVsBase0.1 (< requiredDelta5) yields hazardImproved and move. Use current real warning shape/config, no stubbed engine or invented policy. Pair with the same fixture without the avoided cautions yielding stay to demonstrate the exact conditional. Document that these are direct pure-decision inputs, not proof that arbitrary aggregate/daily values coexist in a real forecast. Retain existing valid tests and no exported private helper.
4. Update only affected content pins if necessary, and the report's claim/evidence table so distance is explicitly conditional. No other paragraph rewrite, new UI, optional terminology sweep or numerical code change. Existing roughly-300-word limit remains soft as Jonesy accepted; do not restructure to compensate for this necessary short clarification.

### Checks and handoff

Read CURRENT/README and result-review.md R1/R2 before work. Run focused ScoreExplanation, distanceMinDelta, shelter distinction and relevant table/planner disclosure tests; lint touched files. Existing browser/keyboard/layout/build evidence remains attributed to the original CC report; for this small text+pure-test correction no repeated build/browser/full suite is required unless a focused check reveals a concrete new concern. No network/provider, secrets, new dependency, Git mutations or external writes.

Append correction outcome/commands and before-after text to cc-report.md (do not overwrite history). CC uses the approved v2 pointer, sets CC_IN_PROGRESS then CC_COMPLETE after reporting. Jonesy appends a short second result review to result-review.md, preserving original REVISE; Ripley final assessment follows. Do not claim current PASS until both conditions are checked. Full-suite red/network-baseline claims from the original report are not green evidence; no unfiltered rerun. Scope is R1/R2 only, optional N1–N5 not blockers.

### Accepted clarifications

Keep the originally proposed IS R1 sentence (aðgátarmerkingar vegna veðurs) exactly as specified above: Jonesy's V2-1 alternate wording was explicitly optional, not a condition, and no extra terminology edit is needed. Pin the hazard-improved conditional in both actual EN/IS translations in ScoreExplanation.test.jsx, plus forecast maximum / spáður and absence of measured / mældur in the relevant paragraph; ensure EN fallback matches. Use TWO_BETTER_DAYS with real baseSiteWarnings:[{level:"warn"}] and candidate warnings:[] for the far0.1 move probe, then the no-base-warnings stay control. These are direct exported decideCandidate inputs, not a real-forecast consistency claim. Original checks/evidence remain attributed.

### Workflow

Verify CURRENT task ticket-439-assessment-explanation, READY_FOR_CC and approved-prompt-v2.md. Set CC_IN_PROGRESS before edits, append correction outcome to cc-report.md, and set CC_COMPLETE after reporting. Jonesy appends a short second result check to result-review.md; Ripley final follows. No commit/stage/push/deploy or external/Git state mutation, provider calls or scope expansion. If this corrected deliverable receives another REVISE, stop the automatic loop and give the owner the concrete blocker and simplest completion path before any third round, as README requires.
