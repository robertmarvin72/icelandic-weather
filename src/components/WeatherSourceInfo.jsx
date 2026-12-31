// src/components/WeatherSourceInfo.jsx
//
// Ticket #472 — accessible homepage weather-source/limitations disclosure.
// Replaces Toolbar.jsx's old decorative title-only "ⓘ" (a non-focusable
// span whose only explanation lived in a hover-only `title` attribute) with
// one native button + an inline toggled panel, available year-round (the
// old control only rendered inside Toolbar's own season==='winter' block).
//
// Mouse click, touch tap and native Enter/Space on a real <button> all open
// and close the panel the same way; focus stays on the trigger (no focus
// move into the panel, no dialog/modal semantics); the closed panel is
// removed from the DOM entirely (not merely hidden), so it is never in the
// accessibility tree or tab order while closed. aria-controls only ever
// points at the panel's id while the panel actually exists in the DOM.
import { useId, useState } from "react";

const OPEN_METEO_URL = "https://open-meteo.com/";

export default function WeatherSourceInfo({ t }) {
  const panelId = useId();
  const [open, setOpen] = useState(false);

  const label = t?.("weatherSourceInfoLabel") || "About the weather forecast source";

  return (
    <div>
      <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
        <span>{t?.("weatherNearbyHint")}</span>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          aria-label={label}
          title={label}
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 focus-ring cursor-pointer transition-colors"
        >
          <span aria-hidden="true">ⓘ</span>
        </button>
      </div>

      {open && (
        // Normal document flow (not position:absolute) — matches Toolbar's
        // own existing settings-panel pattern, so opening this never
        // visually overlaps/hides a neighboring control; it only reflows
        // the page, same as every other toggled panel in this header.
        <div
          id={panelId}
          // max-w-xs is rem-based, so it would double right alongside the
          // text at an enlarged root font-size and could exceed a narrow
          // phone viewport; capping with min(20rem,90vw) keeps the panel
          // itself within the viewport at any root font-size, matching
          // ticket #475's own established vw-based overflow fix pattern.
          className="mt-1.5 max-w-[min(20rem,90vw)] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs leading-relaxed text-slate-600 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
        >
          <p className="m-0 font-semibold text-slate-700 dark:text-slate-200">
            {t?.("weatherSourceInfoHeading")}
          </p>
          <p className="m-0 mt-1">{t?.("weatherSourceInfoBody")}</p>
          <a
            href={OPEN_METEO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-block font-medium underline decoration-dotted underline-offset-2 text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-sky-100"
          >
            {t?.("weatherSourceInfoLink")}
            <span className="sr-only"> {t?.("hazardSourceNoteNewTab")}</span>
          </a>
        </div>
      )}
    </div>
  );
}
