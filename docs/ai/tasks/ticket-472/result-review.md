# #472 accessible weather source info - Jonesy result review

## Jonesy result review - round 1

**Verdict: PASS.** No MVP blockers. The old title-only span is replaced by a native `type="button"` with a localized accessible name, `aria-expanded`, `aria-controls` (only while the panel exists) and an in-flow inline panel that is removed from the DOM when closed. The control is year-round, the winter badge keeps its own gate, and the panel copy is traceable to code. Review only: I changed nothing in the repo, made no weather/analytics call, and did not open any `.env`.

### What I verified independently

1. **Source read.** `WeatherSourceInfo.jsx` (new, no dependency), the `Toolbar.jsx` wiring (hint and control now the first child of the unchanged `mt-3 space-y-1` wrapper; the badge block is the same div, `title` and classes, still under `season === "winter"`), the 4 new key pairs in both dictionaries (`weatherSourceInfo{Label,Heading,Body,Link}`, no duplicate definitions anywhere in `src/`), and the borrowed `hazardSourceNoteNewTab` key, which lives in `translations.routePlanner.js` and reaches the app through the merged `translations`.
2. **Copy vs provenance.** EN/IS body says: Open-Meteo, the selected campsite's location, a modeled forecast and not an on-site measurement, terrain/elevation/shelter can differ, forecasts change and are briefly cached rather than always live, not an official warning. Every statement matches what I verified at prompt review (`App.jsx` L277 selected site; `forecastCache.js` 30-minute TTL; `api/forecast.js` rounding; footer attribution). The old unsupported "slightly/örlítið" is gone; no station, model, grid or "your location" claim appears.
3. **Component tests rerun in my own sandbox** (real `translations.common.js` plus `routePlanner` for the merged key): 16/16 pass. **Mutation testing** on `WeatherSourceInfo.jsx`: `aria-expanded` constant (killed, 4 tests), `aria-controls` always set (killed), panel always rendered instead of removed (killed), `type="button"` removed (killed), link `rel` removed (killed), wrong `href` (killed). One mutant survived: removing `aria-label` is not caught, because `title` (same string) still supplies the accessible name and the glyph is `aria-hidden`. This is equivalent behaviour in the testing library, both attributes are present in the real code, so it is a note, not a defect.
4. **Real keyboard behaviour, which CC's Chromium spec only partly shows.** The prompt asked for "Enter/Space toggles exactly once"; the spec presses Enter only (L244-247), while the report says native Enter/Space is demonstrated there. I bundled the real component and ran it in real Chromium with a preceding button: one real Tab reached the trigger, then `Enter, Enter, Space, Space, Enter, Space` produced `true, false, true, false, true, false` (exactly one toggle per press) and focus stayed on the trigger. So the requirement holds; the evidence is mine, in isolation (no Tailwind, not inside the full app).
5. **Screenshots viewed at full resolution.** IS 375 winter open: hint row, panel and "Vetrarhamur" badge stack in order, panel inside the viewport, Settings and picker pushed down, no overlap. EN 375 summer open: no badge, panel readable, link visible. EN 1280 summer focus: the focus ring around the trigger is clearly visible and not clipped. IS 375 root-font 200% simulation (cropped hint+panel region): hint wraps, trigger still visible, every panel line inside its box, link and badge below. The page in that simulation is wider than 375 because of other, pre-existing content (same as the #475 simulations); the new panel is not what overflows.
6. **Scope.** The report's file list matches what I found: `Toolbar.jsx`, new `WeatherSourceInfo.jsx`, `translations.common.js`, two new test files and one new e2e spec plus evidence. Analytics is not touched (the Toolbar test asserts no `trackEvent` on toggle). I cannot read Git, so "byte-identical via `git diff`" for the badge is CC's claim; my side-by-side read of the badge block against my earlier read of the original shows the same markup.

### Not run by me

Toolbar jsdom suites, the Chromium spec itself, lint and build were not run by me (the Toolbar module graph is too heavy for my harness). Their results rest on CC's report, the screenshots and the code read. The `after-fix-console.txt` shows 5/5 e2e passing, consistent with the screenshots.

### Notes (none block PASS; no extra work)

- **N1 - evidence gap on Space.** See item 4. Behaviour is correct; if Ripley wants the report to be exact, say that Space was not exercised in the delivered spec.
- **N2 - surviving mutant.** The unit test "has a real accessible name (not title-only)" cannot distinguish `aria-label` from `title`. Harmless here (both are set).
- **N3 - spec title mismatch.** The winter spacing test is titled "margin-top" but measures the first child's margin-bottom (`space-y-1`), as its own comment explains. The measured 4px is the right quantity.
- **N4 - visual size.** The hit area is 32x32 (above the 24px line I stated at prompt review), but the `ⓘ` glyph itself paints at roughly 10px and is faint. It is the same glyph as before; real-device legibility is the owner's acceptance.
- **N5 - hint row is taller.** The 32px button makes the winter hint row taller than the old text-only line. The screenshots show no collision.
- **N6 - leftovers.** `weatherNearbyTooltip` keys remain, unused; acceptable per the report's own scope note.
- **N7 - emulation labels.** 375 touch emulation and the root-font 200% simulation are agent emulation, not real zoom or a real phone. Owner real-device and production acceptance stay open, as CC states.
- **N8 - loop checkpoint.** First result round, PASS; the README owner checkpoint is not triggered.

Review complete. Segðu Ripley: „Jonesy búinn að reviewa CC".

## Ripley final assessment — PASS

Jonesy's first-round PASS accepted after independent source review and focused regression rerun. Read WeatherSourceInfo.jsx, Toolbar wiring, the CC report and Jonesy review. The native button, localized name, conditional panel/ARIA relationship, year-round source information and preserved winter badge satisfy the bounded approved contract. No engine/access changes are required.

Independent command: npx vitest run src/components/WeatherSourceInfo.test.jsx src/components/Toolbar.weatherSourceInfo.test.jsx src/components/Toolbar.test.jsx src/components/Toolbar.a11yControls.test.jsx src/components/Toolbar.logout.test.jsx src/components/CampsitePicker.test.jsx src/components/CampsitePicker.focusReturn.test.jsx src/components/CampsitePicker.closedStatusName.test.jsx

Result: 8 files, 100 tests passed, exit 0. This is 100 total, including the 28 new component/Toolbar tests, not 100 plus 28. Read-only diff inspection shows the tracked application changes are limited to Toolbar and the dictionary; the new component/tests/evidence are additional untracked task files until the owner stages them.

Evidence attribution: full-app Chromium flow, screenshots, lint and build remain CC's evidence, not rerun by Ripley. The delivered Chromium spec exercises Enter but does not exercise Space. Jonesy independently exercised Enter and Space on the real component in isolated Chromium and verified exactly one toggle per press with retained trigger focus. This resolves the behavior requirement while correcting the report/test-comment implication that the full-app spec itself demonstrates Space. No code correction is necessary for this evidence wording gap.

Limits: real phone, production, actual browser zoom and screen-reader acceptance are not established by agent emulation. The existing whole-page overflow under root-font simulation remains outside this bounded panel task. The 32px hit area meets the approved minimum; the small icon's practical phone legibility remains an owner check. The winter badge's existing title-only explanation is deliberately unchanged. No full-site provenance or WCAG compliance claim.

Workflow CLOSED for this implementation lot; GitHub #472 is not closed by this assessment. Owner should test the information button beside the nearby-forecast hint on the homepage: open/close, readable IS/EN explanation, phone tap and desktop Tab then Enter/Space. Owner controls commit/push and production acceptance. No stage/commit/push/deploy or external writes performed by Ripley.
