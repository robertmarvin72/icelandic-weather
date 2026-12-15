// src/pages/FjallabakResearch.jsx
//
// Ticket #507 -- Fjallabak research weather comparison. Ticket #511 made
// this a PUBLIC, unlisted route (direct URL only, no nav/sitemap entry;
// owner-approved: docs/ai/tasks/ticket-511/coordinate-publication-approval.md).
// In a DEV build this still talks to the dev-only `/__research/fjallabak/*`
// middleware (dev/fjallabakResearch/plugin.js); in production it talks to
// the single fixed, same-origin `/api/fjallabak-research` endpoint instead
// -- see src/hooks/useFjallabakResearch.js for the DEV/production branch.
// No login/paywall -- this is still a minimal demo shell -- but J1 (ux-ui
// round) requires the SAME shared Header/ServiceNav wrapper every other
// standalone service page (Route Weather) uses, so the page still has
// site navigation and a single language control instead of its own.
//
// Scope reminder (approved-prompt-v1.md / ux-ui/approved-prompt-v1.md):
// two weather-sampling research points (FB-07/FB-08), shared forecast
// time, a side-by-side A/B comparison, a 96h modeled-history temperature
// curve + hourly snow/rain table. No fixed route, no snow-condition
// index, no ranking, no safety assessment, no new scoring/gating logic.
import React, { useState } from "react";
import { usePageRouteProps } from "../hooks/usePageRouteProps";
import { useThemeClass } from "../hooks/useThemeClass";
import { useFjallabakResearch } from "../hooks/useFjallabakResearch";
import Header from "../components/Header";
import ServiceNav from "../components/ServiceNav";
import FjallabakMap from "./FjallabakMap";
import { buildExpectedUtcHours } from "../lib/fjallabakUtcTime";
import {
  historyWindowIndices,
  indexOfTime,
  formatReykjavikHour,
  valueAtIndex,
  formatValueOrDash,
  svgPathFromSeries,
  seriesExtent,
} from "../lib/fjallabakResearchPresentation";
import {
  SNOWFALL_WINDOW_HOURS,
  buildPointSnowfallSummary,
  classifySnowfallSumForDisplay,
} from "../lib/fjallabakSnowfall";
import {
  TEMPERATURE_WINDOW_HOURS,
  buildPointTemperatureSummary,
  formatTemperatureForDisplay,
} from "../lib/fjallabakTemperature";

// #511: when the whole weather fetch itself failed (bad endpoint response,
// network error, missing result) there is no per-point `status` object at
// all -- previously this fell into the generic "no status yet" branch
// below and rendered the LOADING message forever, never an error, since
// nothing else ever updates `weatherById` after that point. `weatherStatus`
// disambiguates the two: genuinely still loading vs. a real failure with
// nothing more to wait for.
function PointStatusNote({ status, weatherStatus, t }) {
  if (!status) {
    if (weatherStatus === "error") {
      return <p className="text-sm text-red-700 dark:text-red-400">{t("fjallabakResearchWeatherUnavailable")}</p>;
    }
    return <p className="text-sm text-slate-500 dark:text-slate-400">{t("fjallabakResearchLoadingWeather")}</p>;
  }
  if (status.status === "key_missing") return <p className="text-sm text-amber-700 dark:text-amber-400">{t("fjallabakResearchKeyMissing")}</p>;
  if (status.status === "verification_blocked") return <p className="text-sm text-amber-700 dark:text-amber-400">{t("fjallabakResearchVerificationBlocked")}</p>;
  if (status.status === "error" && status.errorClass === "invalid_time_axis") {
    return <p className="text-sm text-red-700 dark:text-red-400">{t("fjallabakResearchInvalidTimeAxis")}</p>;
  }
  if (status.status === "error") return <p className="text-sm text-red-700 dark:text-red-400">{t("fjallabakResearchErrorGeneric")}</p>;
  return null;
}

// J1: the comparison is a single aligned table (one row per variable,
// A/B value columns) instead of two disconnected per-point lists, so a
// reader never has to scan up and down twice to compare the same
// quantity. Primary quantities first (cloud cover, temperature, snowfall,
// wind, gust), then the remaining ones as plain additional rows -- J1
// explicitly allows either "readable additional rows" or a separate
// disclosure for these; plain rows is the simpler of the two options and
// deletes nothing.
function fieldRows(t) {
  return [
    { key: "cloud_cover", label: t("fjallabakResearchFieldCloud"), get: (h, i) => valueAtIndex(h.cloud_cover, i), unit: (u) => u.cloud_cover, decimals: 1 },
    { key: "temperature_2m", label: t("fjallabakResearchFieldTemp"), get: (h, i) => valueAtIndex(h.temperature_2m, i), unit: (u) => u.temperature_2m, decimals: 1 },
    { key: "snowfall", label: t("fjallabakResearchFieldSnowfall"), get: (h, i) => valueAtIndex(h.snowfall, i), unit: (u) => u.snowfall, decimals: 1 },
    { key: "wind_speed_10m", label: t("fjallabakResearchFieldWind"), get: (h, i) => valueAtIndex(h.wind_speed_10m, i), unit: (u) => u.wind_speed_10m, decimals: 1 },
    { key: "wind_gusts_10m", label: t("fjallabakResearchFieldGust"), get: (h, i) => valueAtIndex(h.wind_gusts_10m, i), unit: (u) => u.wind_gusts_10m, decimals: 1 },
    { key: "cloud_cover_low", label: t("fjallabakResearchFieldCloudLow"), get: (h, i) => valueAtIndex(h.cloud_cover_low, i), unit: (u) => u.cloud_cover_low, decimals: 1 },
    { key: "rain", label: t("fjallabakResearchFieldRain"), get: (h, i) => valueAtIndex(h.rain, i), unit: (u) => u.rain, decimals: 1 },
    { key: "visibility", label: t("fjallabakResearchFieldVisibility"), get: (h, i) => valueAtIndex(h.visibility, i), unit: () => "m", decimals: 0 },
    { key: "is_day", label: t("fjallabakResearchFieldDaylight"), isDaylight: true },
    { key: "snow_depth", label: t("fjallabakResearchFieldSnowDepth"), get: (h, i) => valueAtIndex(h.snow_depth, i), unit: () => "m", decimals: 2 },
  ];
}

function renderCell(row, status, idx, t) {
  if (row.isDaylight) {
    const v = valueAtIndex(status.hourly.is_day, idx);
    return v == null ? "—" : v === 1 ? t("fjallabakResearchDay") : t("fjallabakResearchNight");
  }
  return formatValueOrDash(row.get(status.hourly, idx), row.unit(status.hourlyUnits) ?? "", row.decimals);
}

// #512 (N5): the caveat comes from the server catalog's own per-point
// `areaUnverified` flag (derived from the #484 classification, see
// point-audit.md) -- never a hardcoded point-ID constant. This follows
// whichever point is rendered, so it survives an A/B swap or a switch to
// a different pair automatically (every check here is id/flag-based).
function columnHeader(point, labelForPoint, t) {
  return (
    <span>
      {labelForPoint(point.id)}
      {point.areaUnverified ? (
        <span className="mt-0.5 block text-[11px] font-normal normal-case text-amber-700 dark:text-amber-400">{t("fjallabakResearchAreaUnverified")}</span>
      ) : null}
    </span>
  );
}

// J3: a point that is not `ok`, or is `ok` but has no exact match for the
// shared selected time, shows exactly ONE status explanation for its
// whole column (via a single rowSpan cell) -- never the same note or a
// dash repeated down every row. The other point's own rows are completely
// unaffected either way.
function ComparisonTable({ pointA, pointB, statusA, statusB, weatherStatus, selectedTimeIso, labelForPoint, t, lang }) {
  const rows = fieldRows(t);
  const aOk = statusA?.status === "ok";
  const bOk = statusB?.status === "ok";
  // #511/L2: the snapshot cache can serve a whole last-known-good pair as a
  // fallback (flagged `stale: true` on both points together, never one
  // point alone) when a refresh attempt failed/partial but the old pair is
  // still within the server's max-stale window -- shown with its REAL,
  // original fetch time, never implied to be current.
  const staleFetchedAt = statusA?.stale ? statusA.fetchedAt : statusB?.stale ? statusB.fetchedAt : null;
  const aIdx = aOk ? indexOfTime(statusA.hourly.time, selectedTimeIso) : -1;
  const bIdx = bOk ? indexOfTime(statusB.hourly.time, selectedTimeIso) : -1;
  const aNeedsNote = !aOk || aIdx < 0;
  const bNeedsNote = !bOk || bIdx < 0;
  const aNote = !aOk ? (
    <PointStatusNote status={statusA} weatherStatus={weatherStatus} t={t} />
  ) : (
    <p className="text-sm text-slate-500 dark:text-slate-400">{t("fjallabakResearchDataMissing")}</p>
  );
  const bNote = !bOk ? (
    <PointStatusNote status={statusB} weatherStatus={weatherStatus} t={t} />
  ) : (
    <p className="text-sm text-slate-500 dark:text-slate-400">{t("fjallabakResearchDataMissing")}</p>
  );

  return (
    <div className="mt-4" data-testid="fjallabak-comparison-table">
      {staleFetchedAt ? (
        <p className="mb-2 text-xs font-medium text-amber-700 dark:text-amber-400" data-testid="fjallabak-stale-note">
          {t("fjallabakResearchOlderData")} — {t("fjallabakResearchFetchedAt")} {formatReykjavikHour(staleFetchedAt, lang)}
        </p>
      ) : null}
      <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs sm:text-sm">
        <thead>
          <tr className="text-left">
            <th className="w-0 pb-2 pr-2" />
            <th className="pb-2 pr-2 font-medium text-slate-700 dark:text-slate-200">{columnHeader(pointA, labelForPoint, t)}</th>
            <th className="pb-2 font-medium text-slate-700 dark:text-slate-200">{columnHeader(pointB, labelForPoint, t)}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.key} className="border-t border-slate-200/60 dark:border-slate-800/60">
              <th scope="row" className="whitespace-nowrap py-1.5 pr-2 text-left font-normal text-slate-500 dark:text-slate-400">
                {row.label}
              </th>
              {i === 0 && aNeedsNote ? (
                <td rowSpan={rows.length} className="py-1.5 pr-2 align-top">
                  {aNote}
                </td>
              ) : !aNeedsNote ? (
                <td className="py-1.5 pr-2">{renderCell(row, statusA, aIdx, t)}</td>
              ) : null}
              {i === 0 && bNeedsNote ? (
                <td rowSpan={rows.length} className="py-1.5 align-top">
                  {bNote}
                </td>
              ) : !bNeedsNote ? (
                <td className="py-1.5">{renderCell(row, statusB, bIdx, t)}</td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <p className="mt-2 text-xs italic text-slate-500 dark:text-slate-400">{t("fjallabakResearchPrecedingHourNote")}</p>
      <p className="mt-1 text-xs italic text-slate-500 dark:text-slate-400">{t("fjallabakResearchVisibilityNote")}</p>
    </div>
  );
}

// #514: raw numeric/status data comes from the pure helper
// (src/lib/fjallabakSnowfall.js); this just renders it. N1: a tiny
// positive full sum never displays as the misleading "0.0 cm".
function SnowfallCell({ summary, t }) {
  if (summary.status === "full") {
    const display = classifySnowfallSumForDisplay(summary.sumCm);
    const valueText = display.tiny ? t("fjallabakResearchSnowfallTinyPositive") : `${display.text} cm`;
    const coverage = t("fjallabakResearchSnowfallCoverageSuffix")
      .replace("{valid}", summary.validHours)
      .replace("{expected}", summary.expectedHours);
    return (
      <span>
        {valueText} {coverage}
      </span>
    );
  }
  const key = summary.status === "partial" ? "fjallabakResearchSnowfallPartial" : "fjallabakResearchSnowfallUnknown";
  return <span>{t(key).replace("{valid}", summary.validHours).replace("{expected}", summary.expectedHours)}</span>;
}

// N2: the forecast/source-unknown flag is data-ORIGIN only (never a
// forecast-accuracy claim), shown once per point rather than once per
// each of the four windows -- null when the window is plain, confirmed
// history (no text needed for the common case).
function snowfallSourceNoteText(source, t) {
  if (!source.sourceKnown) return t("fjallabakResearchSnowfallSourceUnknown");
  if (source.containsForecast) return t("fjallabakResearchSnowfallContainsForecast");
  return null;
}

function SnowfallTotalsTable({ pointA, pointB, statusA, statusB, weatherStatus, selectedTimeIso, labelForPoint, t }) {
  const aOk = statusA?.status === "ok";
  const bOk = statusB?.status === "ok";
  // #514 rule 2: loading/error/key_missing/absent never shows a leftover
  // summary under the new point's id -- gated by `aOk`/`bOk` exactly like
  // ComparisonTable's own aNeedsNote/bNeedsNote above, so a non-"ok"
  // point always shows its ordinary status note instead of any totals.
  const aSummary = aOk
    ? buildPointSnowfallSummary({ hourly: statusA.hourly, hourlyUnits: statusA.hourlyUnits, fetchedAtIso: statusA.fetchedAt, endTimeIso: selectedTimeIso })
    : null;
  const bSummary = bOk
    ? buildPointSnowfallSummary({ hourly: statusB.hourly, hourlyUnits: statusB.hourlyUnits, fetchedAtIso: statusB.fetchedAt, endTimeIso: selectedTimeIso })
    : null;
  const aNote = !aOk ? <PointStatusNote status={statusA} weatherStatus={weatherStatus} t={t} /> : null;
  const bNote = !bOk ? <PointStatusNote status={statusB} weatherStatus={weatherStatus} t={t} /> : null;

  const sourceNotes = [
    { point: pointA, ok: aOk, summary: aSummary },
    { point: pointB, ok: bOk, summary: bSummary },
  ]
    .filter(({ ok, summary }) => ok && snowfallSourceNoteText(summary.source, t))
    .map(({ point, summary }) => ({ id: point.id, text: snowfallSourceNoteText(summary.source, t) }));

  return (
    <div data-testid="fjallabak-snowfall-table">
      <p className="text-xs text-slate-500 dark:text-slate-400">{t("fjallabakResearchSnowfallIntro")}</p>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="text-left">
              <th className="w-0 pb-2 pr-2" />
              <th className="pb-2 pr-2 font-medium text-slate-700 dark:text-slate-200">{columnHeader(pointA, labelForPoint, t)}</th>
              <th className="pb-2 font-medium text-slate-700 dark:text-slate-200">{columnHeader(pointB, labelForPoint, t)}</th>
            </tr>
          </thead>
          <tbody>
            {SNOWFALL_WINDOW_HOURS.map((h, i) => (
              <tr key={h} className="border-t border-slate-200/60 dark:border-slate-800/60">
                <th scope="row" className="whitespace-nowrap py-1.5 pr-2 text-left font-normal text-slate-500 dark:text-slate-400">
                  {t("fjallabakResearchSnowfallWindowLabel").replace("{h}", h)}
                </th>
                {i === 0 && !aOk ? (
                  <td rowSpan={SNOWFALL_WINDOW_HOURS.length} className="py-1.5 pr-2 align-top">
                    {aNote}
                  </td>
                ) : aOk ? (
                  <td className="py-1.5 pr-2">
                    <SnowfallCell summary={aSummary.windows[h]} t={t} />
                  </td>
                ) : null}
                {i === 0 && !bOk ? (
                  <td rowSpan={SNOWFALL_WINDOW_HOURS.length} className="py-1.5 align-top">
                    {bNote}
                  </td>
                ) : bOk ? (
                  <td className="py-1.5">
                    <SnowfallCell summary={bSummary.windows[h]} t={t} />
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sourceNotes.length > 0 ? (
        <div className="mt-2 space-y-1">
          {sourceNotes.map((note) => (
            <p key={note.id} className="text-xs text-slate-500 dark:text-slate-400">
              {labelForPoint(note.id)}: {note.text}
            </p>
          ))}
        </div>
      ) : null}
      <p className="mt-2 text-xs italic text-slate-500 dark:text-slate-400">{t("fjallabakResearchSnowfallLimitation")}</p>
    </div>
  );
}

// #515: raw numeric/status data comes from the pure helper
// (src/lib/fjallabakTemperature.js); this just renders it. N5 (Jonesy):
// two short lines per cell (Min/Max), the coverage suffix shown once per
// cell rather than once per line. Reuses the #514 coverage-suffix/
// partial/unknown i18n strings verbatim (N6 -- see translations file).
function TemperatureCell({ summary, t }) {
  if (summary.status === "full") {
    const coverage = t("fjallabakResearchSnowfallCoverageSuffix")
      .replace("{valid}", summary.validHours)
      .replace("{expected}", summary.expectedHours);
    return (
      <span>
        <span className="block">
          {t("fjallabakResearchTemperatureMin")}: {formatTemperatureForDisplay(summary.minC)}°C
        </span>
        <span className="block">
          {t("fjallabakResearchTemperatureMax")}: {formatTemperatureForDisplay(summary.maxC)}°C {coverage}
        </span>
      </span>
    );
  }
  const key = summary.status === "partial" ? "fjallabakResearchSnowfallPartial" : "fjallabakResearchSnowfallUnknown";
  return <span>{t(key).replace("{valid}", summary.validHours).replace("{expected}", summary.expectedHours)}</span>;
}

function TemperatureTotalsTable({ pointA, pointB, statusA, statusB, weatherStatus, selectedTimeIso, labelForPoint, t }) {
  const aOk = statusA?.status === "ok";
  const bOk = statusB?.status === "ok";
  // Same gating as SnowfallTotalsTable/ComparisonTable: a non-"ok" point
  // never shows a leftover summary under the new id, only its ordinary
  // status note.
  const aSummary = aOk
    ? buildPointTemperatureSummary({ hourly: statusA.hourly, hourlyUnits: statusA.hourlyUnits, fetchedAtIso: statusA.fetchedAt, endTimeIso: selectedTimeIso })
    : null;
  const bSummary = bOk
    ? buildPointTemperatureSummary({ hourly: statusB.hourly, hourlyUnits: statusB.hourlyUnits, fetchedAtIso: statusB.fetchedAt, endTimeIso: selectedTimeIso })
    : null;
  const aNote = !aOk ? <PointStatusNote status={statusA} weatherStatus={weatherStatus} t={t} /> : null;
  const bNote = !bOk ? <PointStatusNote status={statusB} weatherStatus={weatherStatus} t={t} /> : null;

  // N6: reuses snowfallSourceNoteText unchanged -- the fetchedAt-based
  // source-origin flag/text is identical for both features by design.
  const sourceNotes = [
    { point: pointA, ok: aOk, summary: aSummary },
    { point: pointB, ok: bOk, summary: bSummary },
  ]
    .filter(({ ok, summary }) => ok && snowfallSourceNoteText(summary.source, t))
    .map(({ point, summary }) => ({ id: point.id, text: snowfallSourceNoteText(summary.source, t) }));

  return (
    <div data-testid="fjallabak-temperature-table">
      <p className="text-xs text-slate-500 dark:text-slate-400">{t("fjallabakResearchTemperatureIntro")}</p>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="text-left">
              <th className="w-0 pb-2 pr-2" />
              <th className="pb-2 pr-2 font-medium text-slate-700 dark:text-slate-200">{columnHeader(pointA, labelForPoint, t)}</th>
              <th className="pb-2 font-medium text-slate-700 dark:text-slate-200">{columnHeader(pointB, labelForPoint, t)}</th>
            </tr>
          </thead>
          <tbody>
            {TEMPERATURE_WINDOW_HOURS.map((h, i) => (
              <tr key={h} className="border-t border-slate-200/60 dark:border-slate-800/60">
                <th scope="row" className="whitespace-nowrap py-1.5 pr-2 text-left font-normal text-slate-500 dark:text-slate-400">
                  {t("fjallabakResearchSnowfallWindowLabel").replace("{h}", h)}
                </th>
                {i === 0 && !aOk ? (
                  <td rowSpan={TEMPERATURE_WINDOW_HOURS.length} className="py-1.5 pr-2 align-top">
                    {aNote}
                  </td>
                ) : aOk ? (
                  <td className="py-1.5 pr-2">
                    <TemperatureCell summary={aSummary.windows[h]} t={t} />
                  </td>
                ) : null}
                {i === 0 && !bOk ? (
                  <td rowSpan={TEMPERATURE_WINDOW_HOURS.length} className="py-1.5 align-top">
                    {bNote}
                  </td>
                ) : bOk ? (
                  <td className="py-1.5">
                    <TemperatureCell summary={bSummary.windows[h]} t={t} />
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sourceNotes.length > 0 ? (
        <div className="mt-2 space-y-1">
          {sourceNotes.map((note) => (
            <p key={note.id} className="text-xs text-slate-500 dark:text-slate-400">
              {labelForPoint(note.id)}: {note.text}
            </p>
          ))}
        </div>
      ) : null}
      <p className="mt-2 text-xs italic text-slate-500 dark:text-slate-400">{t("fjallabakResearchTemperatureLimitation")}</p>
    </div>
  );
}

function HistoryChart({ id, label, status, chartTimes, temperatureScale, t, lang }) {
  if (status?.status !== "ok") return null;
  const temps = chartTimes.map((time) => valueAtIndex(status.hourly.temperature_2m, indexOfTime(status.hourly.time, time)));
  const { min, max } = temperatureScale;
  const plot = { left: 44, top: 14, width: 304, height: 100 };
  const path = svgPathFromSeries(temps, { ...plot, min, max });
  const temperatureTicks = [max, (min + max) / 2, min];
  const timeTicks = [0, Math.floor((chartTimes.length - 1) / 2), chartTimes.length - 1];

  return (
    <div className="rounded-lg border border-slate-200/70 p-3 dark:border-slate-800/70" data-testid={`fjallabak-history-${id}`}>
      <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
        {label} — {t("fjallabakResearchTempCurveTitle")}
      </h3>
      {path ? (
        <svg viewBox="0 0 360 168" className="mt-2 w-full text-slate-500 dark:text-slate-400" role="img" aria-label={`${label} — ${t("fjallabakResearchTempCurveTitle")}`} data-testid={`fjallabak-chart-${id}`} data-min={min} data-max={max}>
          <text x="4" y="10" fontSize="11" fill="currentColor">°C</text>
          {temperatureTicks.map((value) => {
            const y = plot.top + ((max - value) / (max - min)) * plot.height;
            return (
              <g key={value}>
                <line x1={plot.left} x2={plot.left + plot.width} y1={y} y2={y} stroke="currentColor" opacity="0.2" />
                <text x={plot.left - 6} y={y + 4} textAnchor="end" fontSize="11" fill="currentColor">{Number(value.toFixed(1))}</text>
              </g>
            );
          })}
          {min < 0 && max > 0 ? (
            <line x1={plot.left} x2={plot.left + plot.width} y1={plot.top + (max / (max - min)) * plot.height} y2={plot.top + (max / (max - min)) * plot.height} stroke="currentColor" strokeDasharray="3 3" opacity="0.6" />
          ) : null}
          <line x1={plot.left} x2={plot.left} y1={plot.top} y2={plot.top + plot.height} stroke="currentColor" />
          <line x1={plot.left} x2={plot.left + plot.width} y1={plot.top + plot.height} y2={plot.top + plot.height} stroke="currentColor" />
          <path transform={`translate(${plot.left},${plot.top})`} d={path} fill="none" stroke="#0369a1" strokeWidth="2" />
          {timeTicks.map((index, tick) => {
            const x = plot.left + (index / (chartTimes.length - 1)) * plot.width;
            const [day, hour] = formatReykjavikHour(chartTimes[index], lang).split(", ");
            return (
              <g key={index}>
                <line x1={x} x2={x} y1={plot.top + plot.height} y2={plot.top + plot.height + 4} stroke="currentColor" />
                <text x={x} y={plot.top + plot.height + 16} textAnchor={tick === 0 ? "start" : tick === 2 ? "end" : "middle"} fontSize="11" fill="currentColor">
                  <tspan x={x}>{day}</tspan><tspan x={x} dy="13">{hour}</tspan>
                </text>
              </g>
            );
          })}
          <text x={plot.left + plot.width / 2} y="164" textAnchor="middle" fontSize="10" fill="currentColor">{t("fjallabakResearchChartTimeAxis")}</text>
        </svg>
      ) : (
        <p className="text-sm text-slate-500 dark:text-slate-400">{t("fjallabakResearchDataMissing")}</p>
      )}
    </div>
  );
}

// J2/J4: moved out of HistoryChart into its own component so the chart
// (always visible, per J1 section 3) and the long hourly table (closed by
// default, inside the shared disclosure below) are independent.
function HourlyTable({ id, label, status, t, lang }) {
  if (status?.status !== "ok") return null;
  const indices = historyWindowIndices(status.hourly.time, status.anchor);
  return (
    <div data-testid={`fjallabak-hourly-table-${id}`}>
      <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
        {label} — {t("fjallabakResearchHourlyTableTitle")}
      </h4>
      <div className="mt-1 max-h-48 overflow-y-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="text-slate-500 dark:text-slate-400">
              <th className="pr-2">{t("fjallabakResearchTableHour")}</th>
              <th className="pr-2">{t("fjallabakResearchFieldSnowfall")}</th>
              <th>{t("fjallabakResearchFieldRain")}</th>
            </tr>
          </thead>
          <tbody>
            {indices.map((i) => (
              <tr key={status.hourly.time[i]}>
                <td className="pr-2 whitespace-nowrap">{formatReykjavikHour(status.hourly.time[i], lang)}</td>
                <td className="pr-2">{formatValueOrDash(valueAtIndex(status.hourly.snowfall, i), status.hourlyUnits.snowfall)}</td>
                <td>{formatValueOrDash(valueAtIndex(status.hourly.rain, i), status.hourlyUnits.rain)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// J2: a controlled <details>/<summary> (preventDefault + our own state)
// rather than relying on the native `toggle` event, which some test
// environments don't fire -- this way `open` is unambiguously driven by
// React state in every environment, real browser included. `forceUnmount`
// is used only by the map disclosure (Leaflet needs a real mount, not a
// CSS-hidden one, to size itself correctly) -- every other disclosure
// keeps its content in the DOM while closed (native <details> behaviour).
function Disclosure({ testId, summary, open, onToggle, forceUnmount = false, children }) {
  return (
    <details
      open={open}
      data-testid={testId}
      className="mt-3 rounded-lg border border-slate-200/70 p-3 dark:border-slate-800/70"
    >
      <summary
        onClick={(e) => {
          e.preventDefault();
          onToggle(!open);
        }}
        className="cursor-pointer select-none text-sm font-semibold text-slate-700 dark:text-slate-200"
      >
        {summary}
      </summary>
      <div className="mt-3">{forceUnmount && !open ? null : children}</div>
    </details>
  );
}

export default function FjallabakResearch() {
  const { lang, theme, t, setLang } = usePageRouteProps();
  useThemeClass(theme === "dark");

  const {
    points,
    pointsError,
    weatherById,
    weatherStatus,
    anchor,
    idA,
    idB,
    pickPrimary,
    pickSecondary,
    selectedTimeIso,
    stepSlider,
  } = useFjallabakResearch();

  const [mapOpen, setMapOpen] = useState(false);
  const [tablesOpen, setTablesOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [snowfallOpen, setSnowfallOpen] = useState(false);
  const [temperatureOpen, setTemperatureOpen] = useState(false);

  const labelForPoint = (id) => t("fjallabakResearchPointLabel").replace("{id}", id);

  // J1: every render path (loading, points-error, main) shares the same
  // Header + ServiceNav wrapper -- the page's own former standalone IS/EN
  // button is gone; ServiceNav's onLanguageSwitch is now the only control.
  const header = <Header t={t} lang={lang} hideTagline rightSlot={<ServiceNav t={t} lang={lang} onLanguageSwitch={setLang} />} />;
  const shellClass = "min-h-screen bg-soft-grid text-slate-900 dark:bg-slate-950 dark:text-slate-100";

  if (pointsError) {
    return (
      <div className={shellClass}>
        {header}
        <main className="mx-auto max-w-3xl px-4 py-16 text-center">
          <p className="text-sm text-red-700 dark:text-red-400">{t("fjallabakResearchPointsUnavailable")}</p>
        </main>
      </div>
    );
  }

  if (!points) {
    return (
      <div className={shellClass}>
        {header}
        <main className="mx-auto max-w-3xl px-4 py-16 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">{t("fjallabakResearchLoadingPoints")}</p>
        </main>
      </div>
    );
  }

  const statusA = weatherById[idA];
  const statusB = weatherById[idB];
  const pointA = points.find((p) => p.id === idA) ?? { id: idA, areaUnverified: false };
  const pointB = points.find((p) => p.id === idB) ?? { id: idB, areaUnverified: false };
  const expectedHours = buildExpectedUtcHours(anchor) ?? [];
  const chartTimes = historyWindowIndices(expectedHours, anchor).map((i) => expectedHours[i]);
  const historyTemperatures = [statusA, statusB].flatMap((status) =>
    status?.status === "ok" ? chartTimes.map((time) => valueAtIndex(status.hourly.temperature_2m, indexOfTime(status.hourly.time, time))) : []
  );
  const extent = seriesExtent(historyTemperatures);
  const temperatureScale = { min: Math.floor(extent.min), max: Math.ceil(extent.max) };

  return (
    <div className={shellClass} data-testid="fjallabak-research-page">
      {header}
      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">{t("fjallabakResearchTitle")}</h1>
        <span className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
          {t("fjallabakResearchBadge")}
        </span>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{t("fjallabakResearchLimitation")}</p>

        {/* #511/K4: a visible, LINKED attribution next to the data itself
            -- not hidden inside the closed "Um gögnin" disclosure below,
            which only repeats it in unlinked text for readers who open it.
            Open-Meteo's CC BY 4.0 licence requires this next to any
            location its data is displayed, including commercial use. */}
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          {t("fjallabakResearchDataByOpenMeteo")}{" "}
          <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">
            Open-Meteo
          </a>
          . {t("fjallabakResearchMaskedValuesNote")}
        </p>

        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{t("fjallabakResearchPointPickerHint")}</p>
        <div className="mt-1 flex flex-wrap gap-4">
          <label className="text-sm">
            <span className="mr-2 font-medium">{t("fjallabakResearchPickA")}</span>
            <select value={idA ?? ""} onChange={(e) => pickPrimary(e.target.value)} className="rounded-md border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900">
              {points.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="mr-2 font-medium">{t("fjallabakResearchPickB")}</span>
            <select value={idB ?? ""} onChange={(e) => pickSecondary(e.target.value)} className="rounded-md border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900">
              {points.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{t("fjallabakResearchForecast")}:</span>
          <button
            type="button"
            onClick={() => stepSlider(-1)}
            disabled={weatherStatus !== "done"}
            aria-label={t("fjallabakResearchSliderPrev")}
            className="rounded-md border border-slate-300 px-2 py-1 text-sm disabled:opacity-40 dark:border-slate-700"
          >
            ◀
          </button>
          <span className="text-sm font-medium" data-testid="fjallabak-selected-hour">
            {selectedTimeIso ? formatReykjavikHour(selectedTimeIso, lang) : "—"}
          </span>
          <button
            type="button"
            onClick={() => stepSlider(1)}
            disabled={weatherStatus !== "done"}
            aria-label={t("fjallabakResearchSliderNext")}
            className="rounded-md border border-slate-300 px-2 py-1 text-sm disabled:opacity-40 dark:border-slate-700"
          >
            ▶
          </button>
        </div>

        <ComparisonTable
          pointA={pointA}
          pointB={pointB}
          statusA={statusA}
          statusB={statusB}
          weatherStatus={weatherStatus}
          selectedTimeIso={selectedTimeIso}
          labelForPoint={labelForPoint}
          t={t}
          lang={lang}
        />

        <Disclosure testId="fjallabak-snowfall-disclosure" summary={t("fjallabakResearchViewSnowfallTotals")} open={snowfallOpen} onToggle={setSnowfallOpen}>
          <SnowfallTotalsTable
            pointA={pointA}
            pointB={pointB}
            statusA={statusA}
            statusB={statusB}
            weatherStatus={weatherStatus}
            selectedTimeIso={selectedTimeIso}
            labelForPoint={labelForPoint}
            t={t}
          />
        </Disclosure>

        <Disclosure testId="fjallabak-temperature-disclosure" summary={t("fjallabakResearchViewTemperatureSummary")} open={temperatureOpen} onToggle={setTemperatureOpen}>
          <TemperatureTotalsTable
            pointA={pointA}
            pointB={pointB}
            statusA={statusA}
            statusB={statusB}
            weatherStatus={weatherStatus}
            selectedTimeIso={selectedTimeIso}
            labelForPoint={labelForPoint}
            t={t}
          />
        </Disclosure>

        <h2 className="mt-6 text-sm font-semibold text-slate-700 dark:text-slate-200">{t("fjallabakResearchHistoryTitle")}</h2>
        <div className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-2">
          <HistoryChart id={idA} label={labelForPoint(idA)} status={statusA} chartTimes={chartTimes} temperatureScale={temperatureScale} t={t} lang={lang} />
          <HistoryChart id={idB} label={labelForPoint(idB)} status={statusB} chartTimes={chartTimes} temperatureScale={temperatureScale} t={t} lang={lang} />
        </div>

        <Disclosure testId="fjallabak-map-disclosure" summary={t("fjallabakResearchViewMap")} open={mapOpen} onToggle={setMapOpen} forceUnmount>
          <FjallabakMap points={points} idA={idA} idB={idB} onPickPrimary={pickPrimary} t={t} labelForPoint={labelForPoint} />
        </Disclosure>

        <Disclosure testId="fjallabak-hourly-disclosure" summary={t("fjallabakResearchViewHourlyData")} open={tablesOpen} onToggle={setTablesOpen}>
          <p className="text-xs italic text-slate-500 dark:text-slate-400">{t("fjallabakResearchPrecedingHourNote")}</p>
          <div className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-2">
            <HourlyTable id={idA} label={labelForPoint(idA)} status={statusA} t={t} lang={lang} />
            <HourlyTable id={idB} label={labelForPoint(idB)} status={statusB} t={t} lang={lang} />
          </div>
        </Disclosure>

        <Disclosure testId="fjallabak-about-disclosure" summary={t("fjallabakResearchAboutData")} open={aboutOpen} onToggle={setAboutOpen}>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            <p>{t("fjallabakResearchSource")}: Open-Meteo</p>
            <p>{t("fjallabakResearchModelRunUnknown")}</p>
            {anchor ? (
              <p>
                {t("fjallabakResearchAnchorLabel")}: {formatReykjavikHour(anchor, lang)}
              </p>
            ) : null}
            {statusA?.status === "ok" ? (
              <p>
                {labelForPoint(idA)} — {t("fjallabakResearchFetchedAt")} {formatReykjavikHour(statusA.fetchedAt, lang)}
              </p>
            ) : null}
            {statusB?.status === "ok" ? (
              <p>
                {labelForPoint(idB)} — {t("fjallabakResearchFetchedAt")} {formatReykjavikHour(statusB.fetchedAt, lang)}
              </p>
            ) : null}
          </div>
        </Disclosure>
      </main>
    </div>
  );
}
