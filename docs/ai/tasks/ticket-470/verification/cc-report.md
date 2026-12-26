# #470 — screen-reader + automatic-scanner verification: CC report

Approved prompt: `docs/ai/tasks/ticket-470/verification/approved-prompt-v1.md` (Jonesy APPROVED C1–C5).

This lot verifies the already-corrected shared homepage controls (first lot + focus-ring lot, both complete/immutable/retained). No product code change was planned by default; one was made because the read-only, reader/scanner-independent tree check (C4) demonstrated a real, reproducible barrier.

## Tool availability gate (done first, per C1/C2, before anything else)

| Tool | Check performed | Result |
| --- | --- | --- |
| NVDA | `nvda` on PATH; `C:\Program Files\NVDA\nvda.exe`; `C:\Program Files (x86)\NVDA\nvda.exe`; 64-bit uninstall registry for an `*NVDA*` entry | **Absent** on all four checks. |
| Windows Narrator | `%WINDIR%\System32\Narrator.exe` | **Present** (built into Windows), but see verdict below. |
| Local `axe-core` | `node_modules/axe-core/package.json`; a recursive search for an `axe-core` directory anywhere under `node_modules` (depth 3); `package-lock.json` for any `"axe-core"` entry (direct or transitive) | **Not found** anywhere on disk. |
| Global scanner | `npm ls -g --depth=0` | Only `@anthropic-ai/claude-code` and `vercel` — no `@axe-core/cli`, `pa11y`, `lighthouse`, or similar. |
| `eslint-plugin-jsx-a11y` | `package.json`/`eslint.config.*` for the plugin name; `node_modules` for the package | **Not configured, not installed** — not applicable as a separate category this lot. |

### Reader branch verdict: **NOT_TESTED**

Per C1: CC must not launch Narrator, NVDA, or use computer-use/OS control unless there is a concrete way to capture the actual spoken text (e.g. NVDA's own speech viewer/log). NVDA is absent. Narrator is present but offers no file/log-based speech capture CC can read back — launching it would only produce audio no automated step here could record as text, which the prompt explicitly forbids treating as a pass ("Launching a process or inspecting accessibility tree alone is NOT a screen-reader pass"). **Narrator was not launched; no computer-use/OS control was used.** The reader branch is `NOT_TESTED`, with the owner manual script below (C1: reusing and extending the first lot's own script, not asking the owner to re-derive it).

### Scanner branch verdict: **NOT_RUN**

Per C2: (a) local `axe-core` — absent; (b) global scanner — absent; (c) smallest owner decision, stated concretely below. No install, no remote script, no `package.json`/lockfile change was made to work around this.

**Smallest next owner decision (pick one):**
1. **No install, built into Chrome/Edge already:** open DevTools → **Lighthouse** tab → check only "Accessibility" → mode **"Snapshot"** (not "Navigation", so it scans the current state, not a fresh load) → run it once with the campsite picker closed, once with it open, once with Settings open. Takes under 2 minutes, no technical setup.
2. **Authorize one named dev dependency** if an actual axe-core-based scan (not Lighthouse's own, different rule engine) is wanted: `@axe-core/playwright` (dev dependency only, runs locally in the existing Playwright suite, no network calls at scan time). CC will not install this without that explicit go-ahead.

## C4 — tree-level verification (no reader, no scanner — reproducible, done regardless)

This check does not depend on either gated branch: it reads the real accessibility tree (`ariaSnapshot()`) of the real running app, no speech, no scanner.

**Reproduction:** the campsite picker's "closed" status (every non-`allYear` seasonal campsite today, confirmed via `src/config/availability.js`'s own winter-season gate — not inferred from the date alone, per the binding clarification's own instruction) is conveyed *only* by an `aria-hidden` 🔒 glyph plus a hover-only `title`, on both the trigger button and every closed row in the picker list. Confirmed via real `ariaSnapshot()` (full before/after transcript in `evidence/c4-tree-check.md`):

- **Before:** trigger accessible name `"Þórsmörk ▾"`, row accessible name `"Þórsmörk"` — the closed status is **absent** from both.
- This is a demonstrated **WCAG 1.3.1** (info and relationships) barrier: a screen-reader user gets no indication a site is closed, with no speech capture needed to prove it (the information simply isn't in the accessible name/description at all).

**Fix (minimal, authorized by C4):** `src/components/CampsitePicker.jsx` — added one `sr-only` `<span>` per occurrence (trigger + each closed row), using the existing, previously-unused `availabilityClosedBadge` translation key ("Closed (winter)" / "Lokað (vetur)"). No change to availability logic/data/handlers, no change to the visible lock glyph, tooltip, or layout.

- **After:** trigger `"Closed (winter) Þórsmörk ▾"`, row `"Closed (winter) Þórsmörk"` (IS: `"Lokað (vetur) Þórsmörk ▾"` / `"Lokað (vetur) Þórsmörk"`).

**Also recorded (observation only, per C4 — not a demonstrated barrier without reader/scanner evidence, so not changed):**
- The settings language button's accessible name is just `"EN"`/`"IS"` (the visible text); its switch purpose ("Switch language"/"Breyta tungumáli") exists only in `title`, not in the accessible name or a description.
- The winter-season hint's `ⓘ` is a plain, non-focusable `<span>` with a hover-only `title`; it merges into the surrounding text node in the accessibility tree (`"Weather based on nearby forecast data ⓘ"`) rather than existing as a separate element at all.

Full raw before/after transcripts: `docs/ai/tasks/ticket-470/verification/evidence/c4-tree-check.md`.

### Regression evidence

- **New unit test** `src/components/CampsitePicker.closedStatusName.test.jsx` (6/6 pass): real merged `translations` for both `is`/`en`, asserting the closed trigger/row accessible name includes the status text, the open trigger's does **not**, via `getByRole("button", { name: <predicate> })` (accname-aware, not a raw `textContent` check — `textContent` would have wrongly "passed" even on the real pre-fix component, since it ignores `aria-hidden`; confirmed this distinction directly while building the test).
- **Mutation proof** (read-only `git show HEAD:...` scratch copy of the real pre-fix `CampsitePicker.jsx`, exercised by a temporary verify-only test file, then both deleted — never a worktree reversal): the real pre-fix component genuinely lacks the closed-status text; 1/1 pass confirming the new test's core assertion would have failed before this fix.
- **Existing regression:** `CampsitePicker.test.jsx`, `CampsitePicker.focusReturn.test.jsx` (2 files/8 tests), `Toolbar.test.jsx`/`Toolbar.logout.test.jsx`/`Toolbar.a11yControls.test.jsx` (3 files/68 tests) — **6 files / 76 tests, all pass**.
- **Collateral fix, both e2e specs that exercise the real picker with a real (now-closed-labeled) fixture site:** `tests/e2e/shared-controls-accessibility-ticket-470.spec.js`'s `{ name: "Close" }` / `{ name: "Loka" }` button-name matchers needed `exact: true` — the new sr-only text ("Closed (winter) …" / "Lokað (vetur) …") now substring-collides with the bare word "Close"/"Loka" on winter dates, which it never did before this fix. Fixed both call sites; **17/17 pass** (`shared-controls-accessibility-ticket-470.spec.js` + `focus-ring-contrast-ticket-470.spec.js` run together).
- `tests/e2e/map-best-sites-selection-ticket-467.spec.js` (**8/8 pass**, one re-run alone after an unrelated pre-existing Sentry-telemetry flake — same recurring gap noted in both prior #470 lots, in this unmodified file, unrelated to this change) and `tests/e2e/score-legend-reversed-ticket-446.spec.js` (**2/2 pass**) — no scoring/ranking/selection/legend regression.
- `npx eslint` on every changed file — clean. `npm run build` — succeeds (same pre-existing chunk-size warning, unrelated).

## Status

| Branch | Verdict |
| --- | --- |
| Real screen-reader pass (NVDA/Narrator) | **NOT_TESTED** — no installed reader with capturable output; owner script below. |
| Automatic WCAG scanner | **NOT_RUN** — no local/global tool; smallest owner decision stated above. |
| Tree-level closed-status check (C4) | **PASS** — barrier demonstrated and fixed, regression-verified. |

**Lot status: PARTIAL.** This is not "BLOCKED" in the sense of zero verification occurring — the C4 tree-level path is explicitly reader/scanner-independent and produced a real, demonstrated, fixed barrier. But the two headline verification methods the prompt asks for (an actual screen-reader pass, an automatic scanner pass) did not run, for the concrete reasons above.

**#470 closure recommendation: do not close.** Remaining scope, explicit and unchanged from both prior lots: a real NVDA/VoiceOver (or Narrator, explicitly labeled as such) pass with actual observed speech; an automatic WCAG scanner pass (Lighthouse Snapshot or an authorized `axe-core`-based scan); and everything already out of scope for all three #470 lots — map keyboard interaction, Route Weather, Fjallabak, #473/#475/#476/#478, #505. A clean scoped scan, if one is later run, would still not by itself certify the whole issue — this report does not make that claim about this lot's own (not-yet-run) scan either.

## Owner manual test script (reader — reusing/extending the first lot's script; a non-technical person can follow this without installing anything)

**Setup:** Open the homepage (production or local) in Edge or Chrome. Start Narrator with **Win+Ctrl+Enter** (same keys stop it when you're done). Note: this tests **Narrator**, not NVDA — NVDA was not available to test and remains genuinely untested; if you later install NVDA, the same steps below apply with it instead.

For each step, "you should hear" describes the *minimum required* content (exact wording may vary slightly by reader/locale) — jot what Narrator actually said in the blank.

| # | Action | You should hear (required name/role/state) | What Narrator actually said |
| - | --- | --- | --- |
| 1 | Press Tab repeatedly from the top of the page | Brand link; then "Campsites" / "Tjaldsvæði", "Northern Lights" / "Norðurljós", "Route Weather"-equivalent links; then the hero button (EN: "Explore the weather", IS: "Skoða veðrið" — wording depends on season); then the campsite picker button; then "Use my current location" / "Nota staðsetninguna mína"; then "Settings" / "Stillingar" | |
| 2 | With the picker button focused, press **Enter** | A dialog opens; focus lands in a search box named "Search campsites…" / "Leita að tjaldsvæðum…" | |
| 3 | Type part of a campsite name, press **Tab** to its row button, press **Enter** | The row's name, including "Closed (winter)" / "Lokað (vetur)" if that site is closed this season; selecting it closes the dialog and returns focus to the picker button, which now shows the picked name | |
| 4 | Reopen the picker (Enter on its button), press **Escape** | Dialog closes; focus returns to the picker button (not lost to the top of the page) | |
| 5 | Reopen the picker, Tab to the "Close" / "Loka" button, press **Enter** | Same focus-return behavior as Escape | |
| 6 | Tab to "Settings" / "Stillingar", press **Enter** | A row of controls appears: a units button whose name includes the current symbol ("°C" or "°F") and the switch action; a language button named "EN" or "IS"; a theme button named "Switch to dark mode" / "Switch to light mode" (or the Icelandic equivalent) | |
| 7 | Toggle the theme button once, then Tab back to it | Its name now says the opposite action (e.g. "Switch to light mode") | |
| 8 | Scroll to "Best sites" / the ranked list, Tab to the first site's own name button, press **Enter** | The site's name is announced; selecting it updates the homepage's chosen site, without a second unrelated announcement | |

No change to any stored setting beyond normal, reversible UI toggling during the test; do not complete a real checkout or log out of a real account.

## Effort (retrospective estimate only — not a timesheet/payroll entry)

Roughly 1.5–2 agent-hours: the tool-availability gate itself (NVDA/Narrator/registry checks, axe-core disk+global search), the real-Chromium tree-level before/after capture, the minimal fix plus a new 6-test unit file with a real mutation-proof check, fixing a collateral substring-collision in one existing e2e spec, full regression across 6 unit files (76 tests) and 4 e2e specs, and writing this report plus the owner manual checklist.


## Ripley final-review addendum

Jonesy N1 corrected in App.logoutWiring.test.jsx: negative Pro-site guard /Beta Camp/ matches with or without the closed-status prefix. Ripley independently8files95testsPASS including App/logout and picker/comparison/Toolbar. Scanner NOT_RUN and reader NOT_TESTED remain; no claim those methods were completed. Tool absence is limited to searched locations, not every disk path. Lighthouse uses axe-based checks with its own configuration; a DevTools mode must support current-state auditing before it can verify an open picker/settings panel. See result-review.md for final bounded PASS/whole470 PARTIAL and remaining owner actions.


## Owner scope decision — automatic scan omitted

Owner explicitly says to skip the automatic scan because the verification effort is too much. No scanner installation, Lighthouse run, scanner prompt/review loop or automatic revival is to follow. Status remains NOT_RUN by owner scope decision, not PASS. Completed code fixes and focused checks are retained. No additional owner testing is requested by this decision record. Real screen-reader evidence remains unverified; this does not authorize starting it or more verification work automatically. Any future verification requires a new explicit owner request. Prior broad closure recommendation is superseded insofar as it treated an automatic scan as mandatory despite the owner's revised scope; no GitHub issue was edited or closed.
