# C4 tree-level check — raw evidence

Real Chromium, real app, same-origin stubs (campsite "Þórsmörk", `thorsmork`, deliberately not one of the four `allYear` IDs in `src/config/availability.js`, so it reads `status: "closed"` on today's real date without needing the clock pinned — confirmed via that file's own logic, not assumed from the date alone: Oct–Apr is a seasonal-closed winter gate for every non-`allYear` site).

## Before (pre-fix, matches the real `HEAD` component)

```
Trigger DOM textContent (includes aria-hidden content): 🔒Þórsmörk▾
Trigger ariaSnapshot (respects aria-hidden):             - button "Þórsmörk ▾"
Exact accessible-name match for "🔒 Þórsmörk":            0 elements
Exact accessible-name match for "Þórsmörk" alone:         2 elements (the real trigger + a second picker instance in the nearby-comparison section)

Row button DOM textContent (includes aria-hidden content): 🔒Þórsmörk
Row ariaSnapshot (respects aria-hidden):                   - button "Þórsmörk"
Row exact accessible-name match, name only:                1 element
```

The lock icon (`aria-hidden`) and its hover-only `title` are the *only* place the closed status appears. Neither the trigger's nor the row's accessible name includes it — a demonstrated WCAG 1.3.1 (info and relationships) gap, confirmed via the real accessibility tree (`ariaSnapshot()`), not inferred from source alone.

## After (fix applied: `src/components/CampsitePicker.jsx`, sr-only text using the existing `availabilityClosedBadge` key)

```
EN trigger ariaSnapshot: - button "Closed (winter) Þórsmörk ▾"
EN row ariaSnapshot:     - button "Closed (winter) Þórsmörk"
```

(IS: `"Lokað (vetur) Þórsmörk ▾"` / `"Lokað (vetur) Þórsmörk"` — confirmed by the unit-test suite's own `describe.each(["en","is"])`, not separately re-captured via Chromium since the unit tests already exercise real merged translations for both languages.)

## C4 observation-only items (reported, not changed)

```
Language button ariaSnapshot:    - button "IS"
Language button title attr:      "Switch language"
Language button aria-label attr: null   (purpose exists only in the title, not the accessible name)

Winter-hint tooltip span tag:     SPAN
Winter-hint tooltip tabindex:     null  (not focusable)
Winter-hint tooltip title:        "Forecast is based on the nearest available weather data and may vary slightly from exact campsite conditions."
Winter-hint ariaSnapshot:         - text: "Weather based on nearby forecast data ⓘ"  (merges into plain text, no separate interactive node)
```

Neither of these was shown to be an actual barrier by a reader or scanner pass (both unavailable this lot — see `cc-report.md`), so neither was changed, per C4's own instruction to fix only where real reader/scanner evidence shows a barrier.
