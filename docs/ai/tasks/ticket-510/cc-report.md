# #510 — CC execution report

2026-12-12. Executed against `ticket-510/approved-prompt-v1.md` (v1, the
only version). Scope: rename the user-visible service to **Ferðaveður**
(IS) / **Route Weather** (EN) and move the page from `/winter-route` to
`/route-weather`. No redirect/alias, no new i18n-prefix, no internal
`WinterRoute`/`api/winter-route*` renaming, no routing/data/scoring/
Free-Pro change.

## Change

- **`src/AppRoutes.jsx`**: the registered path changed from
  `/winter-route` to `/route-weather` (same `WinterRoute` component,
  same import). A comment notes the rename and the accepted no-redirect
  consequence.
- **`src/components/Footer.jsx`**: the footer `<Link>`'s `to` prop
  changed to `/route-weather`. The translation key (`footerWinterRoute`)
  and its position in the footer are unchanged.
- **`src/i18n/translations.winterRoute.js`**: two existing values
  changed (keys unchanged, per the approved prompt's own instruction not
  to do a key rename):
  - `footerWinterRoute`: "Rauðavatn–Vík road status" → "Route Weather"
    (EN), "Færð Rauðavatn–Vík" → "Ferðaveður" (IS).
  - `winterRouteDefaultHeading`: "Winter road weather" → "Route Weather"
    (EN), "Veður á vetrarvegum" → "Ferðaveður" (IS) — this value now
    doubles as the renamed service's own name, reused in `<title>`.
  - One doc comment in the same file (`/winter-route` → `/route-weather`)
    and one in `AppRoutes.test.jsx`'s new describe block updated for
    accuracy; no functional effect.
- **`src/pages/WinterRoute.jsx`**: per the approved prompt's own Jonesy
  note #1, the `<title>` construction changed from an unconditional
  `{geometryTitle} · {brand}` to:
  - before a route is applied: `{service} · {brand}` (e.g. "Ferðaveður ·
    Eltum Veðrið") — unchanged from before, since `geometryTitle` already
    equals the service name in that state.
  - after a route is applied: `{route} · {service} · {brand}` (e.g.
    "Reykjavík (Rauðavatn) → Selfoss · Ferðaveður · Eltum Veðrið") — new;
    previously this read just `{route} · {brand}` with no service name at
    all. This avoids the doubled "Ferðaveður · Ferðaveður · Eltum Veðrið"
    the prompt warned against.
  - `h1` is unchanged (`geometryTitle` itself: the service name before, the
    route after).

No other line of `WinterRoute.jsx` changed. `#508`'s compact
road-condition grouping and `#509`'s select-on-focus behavior are
untouched — confirmed both by diff and by the real-browser check below.
No `api/winter-route*` file touched. No new dependency.

## Tests added/changed

- **`src/AppRoutes.test.jsx`**: added `vi.mock("./pages/WinterRoute", ...)`
  (per Jonesy note #4 — this file didn't mock it before) and a new
  describe block asserting `/route-weather` renders the `WinterRoute`
  page. Deliberately does **not** assert what `/winter-route` now does
  (NotFound) — per the same note, that would lock in behavior the owner
  might later change (e.g. a redirect).
- **`src/components/Footer.test.jsx`**: updated the existing href
  assertion to `/route-weather`; added a new test that renders `Footer`
  with the real translation function (not the `t = (k) => k` stub) for
  both languages, asserting the real displayed text is "Ferðaveður" /
  "Route Weather" (per Jonesy note #3 — the stub-based test alone only
  ever proved the href).
- **`src/pages/WinterRoute.test.jsx`**: added one test asserting the
  `<title>` DOM element's `textContent` before and after a route is
  applied, in both IS and EN (per Jonesy note #5). Read via
  `document.querySelector("title")`, not `container.querySelector` —
  found during writing that jsdom relocates a Helmet-rendered `<title>`
  element to `document.head` even though Helmet is mocked as a plain
  fragment here; confirmed via instrumentation before fixing the
  selector, not guessed.
- **`tests/e2e/winter-route-ticket-{486,491,502,503}.spec.js`**: per the
  approved prompt and Jonesy note #2, only the single anchored
  `page.goto("/winter-route")` line and the `test.describe("WinterRoute
  (/winter-route) — ...")` title string were changed in each file to
  `/route-weather`. The `**/api/winter-route**`/`**/api/winter-route-geometry**`/
  `**/api/winter-route-data**` route matchers (which also contain the
  substring `/winter-route`) were left untouched, confirmed line-by-line
  after the edit.

## Validation run

- `./node_modules/.bin/vitest.cmd run src/pages/WinterRoute.test.jsx src/pages/WinterRouteFixed.test.jsx src/AppRoutes.test.jsx src/components/Footer.test.jsx`
  — 169/169 passed.
- `npm run lint` — clean, 0 errors.
- `npm run build` — succeeded (pre-existing >500kB main-chunk warning,
  unrelated).
- Did **not** run the full routing suite or coverage, per the approved
  prompt ("ekki keyra alla routing-matrixu eða coverage vegna heitis og
  URL").

## Real-browser verification

### The four existing Playwright specs (tried first, as instructed) do not run — pre-existing, unrelated to #510

Per the approved prompt's note #8, I tried
`tests/e2e/winter-route-ticket-{486,491,502,503}.spec.js` after the
anchored `goto` update before writing anything new. All 31 tests across
the four files fail. Confirmed via `git stash` (re-running the
*unmodified* HEAD versions of these files) that the same failures occur
regardless of this round's change:

- 486/491: `gotoPage()` clicks a `"Fastar veðurleiðir"` button that
  ticket #492's own direct-flow round removed from the app entirely —
  every test times out on that click.
- 502/503: their own `selectPlace()` helper calls `.selectOption()`,
  which only works on a native `<select>` — the Frá/Til fields have been
  a text/combobox input since ticket #502's own later rework, so this
  throws `Element is not a <select> element`.

Full run log: `docs/ai/tasks/ticket-510/evidence/legacy-e2e-specs-run.log`.
Logged honestly per the prompt's own instruction ("Ef specs keyra ekki í
umhverfi CC: skrá það, ekki ætla niðurstöðu") — not fixed, since reworking
these specs beyond the anchored `goto` update is out of this round's
scope ("ekki endurvinna gömul próf að öðru leyti").

### A fresh, bounded ad-hoc script instead (same convention as ticket-493/509's own evidence scripts)

`docs/ai/tasks/ticket-510/evidence/browser/browser-check.mjs` — drives
the real current "Velja staði" combobox UI against a real dev server,
stubbing `/api/winter-route-geometry`/`/api/winter-route-data`. See its
own `README.md` for the two fixture-related false starts found and
corrected while writing it (a degenerate single-coordinate geometry
fixture producing an honest-but-unhelpful "map not available" state, and
an incorrect assumption that the desktop map needs a click to open — it
doesn't; the toggle button is CSS-hidden at that width by design).

**19/19 checks passed**, Chromium, headless:

- Desktop (1280px, Icelandic) and mobile (375px, English): footer link
  text is the renamed service name and points to `/route-weather`;
  clicking it navigates there; default `<title>`/h1 read the service
  name; selecting Búðardalur→Hólmavík and clicking Sýna leið/Show route
  updates `<title>`/h1 to `{route} · {service} · {brand}`/`{route}`; the
  forecast-time picker renders; the map renders (auto on desktop, behind
  the mobile toggle on narrow viewports); ticket #508's compact
  road-condition grouping still renders (closed section shown by
  default, "Sjá alla vegkafla"/show-all disclosure for the rest); no
  horizontal scroll at 375px.
- The old `/winter-route` path no longer renders the WinterRoute page —
  checked directly (NotFound), not assumed, per the approved, accepted
  consequence (note #6: no redirect).

### Not tested

No real mobile device. No Playwright WebKit. No production/real
upstream data (stubbed geometry/data fixtures throughout, disclosed in
every script/README). No `#api/winter-route*` behavior change to test —
none was made.

## Known, accepted consequence (recorded, not newly decided here)

Per the approved prompt's own note #6: there is no redirect from
`/winter-route` to `/route-weather`. Any existing bookmark, external
link, or printed URL to the old path now gets the generic `NotFound`
page. This was the owner's decision at the prompt-review stage, not a
decision made during this execution — recorded here as the prompt asked.

## STOP conditions / scope

No redirect/alias chain, no new SEO/sitemap system (none existed to
update), no internal `WinterRoute`/file/API renaming, no new dependency,
no language-prefix route. No stage/commit/push/deploy/GitHub action
taken; `#510` not closed. Next step is Jonesy's result-review.
