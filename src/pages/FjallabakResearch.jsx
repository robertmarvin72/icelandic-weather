// src/pages/FjallabakResearch.jsx
//
// Ticket #507 -- dev-only Fjallabak research prototype. Reached only via
// the DEV-gated, lazy-imported route in src/AppRoutes.jsx (absent from
// any production/preview build). Talks only to the dev-only
// `/__research/fjallabak/*` middleware (dev/fjallabakResearch/plugin.js)
// for both the two research points and their weather. No login/paywall,
// no production navigation -- this is a minimal internal demo shell, not
// a second product page.
//
// Scope reminder (approved-prompt-v1.md): two weather-sampling research
// points (FB-07/FB-08), shared forecast time, two weather cards, a 96h
// modeled-history temperature curve + hourly snow/rain table. No fixed
// route, no snow-condition index, no ranking, no safety assessment.
import React from "react";
import { usePageRouteProps } from "../hooks/usePageRouteProps";
import { useThemeClass } from "../hooks/useThemeClass";
import { useFjallabakResearch } from "../hooks/useFjallabakResearch";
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

// G2 (approved-prompt-v1.md): FB-08's AMBIGUOUS reference-mapping result
// is specifically the point this fixed two-point prototype must show the
// "location within the area unverified" caveat for -- a product decision
// already made for this exact research scope, not a general rule to
// derive from arbitrary future manifest data.
const AREA_UNVERIFIED_POINT_ID = "FB-08";

function PointStatusNote({ status, t }) {
  if (!status) return <p className="text-sm text-slate-500 dark:text-slate-400">{t("fjallabakResearchLoadingWeather")}</p>;
  if (status.status === "key_missing") return <p className="text-sm text-amber-700 dark:text-amber-400">{t("fjallabakResearchKeyMissing")}</p>;
  if (status.status === "verification_blocked") return <p className="text-sm text-amber-700 dark:text-amber-400">{t("fjallabakResearchVerificationBlocked")}</p>;
  if (status.status === "error" && status.errorClass === "invalid_time_axis") {
    return <p className="text-sm text-red-700 dark:text-red-400">{t("fjallabakResearchInvalidTimeAxis")}</p>;
  }
  if (status.status === "error") return <p className="text-sm text-red-700 dark:text-red-400">{t("fjallabakResearchErrorGeneric")}</p>;
  return null;
}

// H3 (regression fix, v2): `selectedTimeIso` is a shared canonical UTC
// timestamp, not an index into any point's own array. Each card finds
// ITS OWN index via indexOfTime (exact UTC-instant match, never a
// nearest-index fallback) -- if this point's axis doesn't have that
// exact hour, it shows a gap, independent of whether the other point has it.
function WeatherCardBody({ status, selectedTimeIso, t, lang }) {
  if (status?.status !== "ok") return <PointStatusNote status={status} t={t} />;

  const { hourly, hourlyUnits } = status;
  const idx = indexOfTime(hourly.time, selectedTimeIso);

  if (idx < 0) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">{t("fjallabakResearchDataMissing")}</p>;
  }

  const timeIso = hourly.time[idx];
  const rows = [
    [t("fjallabakResearchFieldCloud"), valueAtIndex(hourly.cloud_cover, idx), hourlyUnits.cloud_cover],
    [t("fjallabakResearchFieldCloudLow"), valueAtIndex(hourly.cloud_cover_low, idx), hourlyUnits.cloud_cover_low],
    [t("fjallabakResearchFieldTemp"), valueAtIndex(hourly.temperature_2m, idx), hourlyUnits.temperature_2m],
    [t("fjallabakResearchFieldSnowfall"), valueAtIndex(hourly.snowfall, idx), hourlyUnits.snowfall],
    [t("fjallabakResearchFieldRain"), valueAtIndex(hourly.rain, idx), hourlyUnits.rain],
    [t("fjallabakResearchFieldWind"), valueAtIndex(hourly.wind_speed_10m, idx), hourlyUnits.wind_speed_10m],
    [t("fjallabakResearchFieldGust"), valueAtIndex(hourly.wind_gusts_10m, idx), hourlyUnits.wind_gusts_10m],
  ];
  const visibility = valueAtIndex(hourly.visibility, idx);
  const isDay = valueAtIndex(hourly.is_day, idx);
  const snowDepth = valueAtIndex(hourly.snow_depth, idx);

  return (
    <div>
      <p className="text-xs text-slate-500 dark:text-slate-400">{formatReykjavikHour(timeIso, lang)}</p>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        {rows.map(([label, value, unit]) => (
          <React.Fragment key={label}>
            <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
            <dd>{formatValueOrDash(value, unit ?? "")}</dd>
          </React.Fragment>
        ))}
      </dl>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
        {t("fjallabakResearchFieldVisibility")}: {formatValueOrDash(visibility, "m", 0)} · {t("fjallabakResearchFieldDaylight")}:{" "}
        {isDay == null ? "—" : isDay === 1 ? t("fjallabakResearchDay") : t("fjallabakResearchNight")} · {t("fjallabakResearchFieldSnowDepth")}:{" "}
        {formatValueOrDash(snowDepth, "m", 2)}
      </p>
      <p className="mt-2 text-xs italic text-slate-500 dark:text-slate-400">{t("fjallabakResearchVisibilityNote")}</p>
      <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
        {t("fjallabakResearchSource")}: Open-Meteo · {t("fjallabakResearchFetchedAt")} {new Date(status.fetchedAt).toISOString()} ·{" "}
        {t("fjallabakResearchModelRunUnknown")}
      </p>
    </div>
  );
}

function HistoryBlock({ id, label, status, chartTimes, temperatureScale, t, lang }) {
  if (status?.status !== "ok") return null;
  const indices = historyWindowIndices(status.hourly.time, status.anchor);
  const temps = chartTimes.map((time) => valueAtIndex(status.hourly.temperature_2m, indexOfTime(status.hourly.time, time)));
  const { min, max } = temperatureScale;
  const plot = { left: 44, top: 14, width: 304, height: 100 };
  const path = svgPathFromSeries(temps, { ...plot, min, max });
  const temperatureTicks = [max, (min + max) / 2, min];
  const timeTicks = [0, Math.floor((chartTimes.length - 1) / 2), chartTimes.length - 1];

  return (
    <div className="mt-4 rounded-lg border border-slate-200/70 p-3 dark:border-slate-800/70" data-testid={`fjallabak-history-${id}`}>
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

      <h4 className="mt-3 text-xs font-semibold text-slate-700 dark:text-slate-200">{t("fjallabakResearchHourlyTableTitle")}</h4>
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

  const labelForPoint = (id) => t("fjallabakResearchPointLabel").replace("{id}", id);

  if (pointsError) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="text-sm text-red-700 dark:text-red-400">{t("fjallabakResearchPointsUnavailable")}</p>
      </div>
    );
  }

  if (!points) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">{t("fjallabakResearchLoadingPoints")}</p>
      </div>
    );
  }

  const statusA = weatherById[idA];
  const statusB = weatherById[idB];
  const expectedHours = buildExpectedUtcHours(anchor) ?? [];
  const chartTimes = historyWindowIndices(expectedHours, anchor).map((i) => expectedHours[i]);
  const historyTemperatures = [statusA, statusB].flatMap((status) =>
    status?.status === "ok" ? chartTimes.map((time) => valueAtIndex(status.hourly.temperature_2m, indexOfTime(status.hourly.time, time))) : []
  );
  const extent = seriesExtent(historyTemperatures);
  const temperatureScale = { min: Math.floor(extent.min), max: Math.ceil(extent.max) };
  // H3: the displayed shared time comes directly from the hook's
  // canonical UTC timestamp -- it no longer depends on either point's
  // own data, so the slider/label still works even if both points error out.

  return (
    <div className="mx-auto max-w-3xl px-4 py-8" data-testid="fjallabak-research-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-800 dark:text-slate-100">{t("fjallabakResearchTitle")}</h1>
          <span className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            {t("fjallabakResearchBadge")}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setLang(lang === "is" ? "en" : "is")}
          className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
        >
          {lang === "is" ? "EN" : "IS"}
        </button>
      </div>

      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{t("fjallabakResearchLimitation")}</p>

      <div className="mt-4 flex flex-wrap gap-4">
        <label className="text-sm">
          <span className="mr-2 font-medium">{t("fjallabakResearchPickA")}</span>
          <select value={idA ?? ""} onChange={(e) => pickPrimary(e.target.value)} className="rounded-md border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900">
            {points.map((p) => (
              <option key={p.id} value={p.id}>
                {labelForPoint(p.id)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mr-2 font-medium">{t("fjallabakResearchPickB")}</span>
          <select value={idB ?? ""} onChange={(e) => pickSecondary(e.target.value)} className="rounded-md border border-slate-300 px-2 py-1 dark:border-slate-700 dark:bg-slate-900">
            {points.map((p) => (
              <option key={p.id} value={p.id}>
                {labelForPoint(p.id)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4">
        <FjallabakMap points={points} idA={idA} idB={idB} onPickPrimary={pickPrimary} t={t} labelForPoint={labelForPoint} />
      </div>

      <div className="mt-4 flex items-center justify-center gap-3">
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

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {[
          { id: idA, status: statusA },
          { id: idB, status: statusB },
        ].map(({ id, status }) => (
          <div key={id ?? Math.random()} className="rounded-lg border border-slate-200/70 p-3 dark:border-slate-800/70" data-testid={`fjallabak-card-${id}`}>
            <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">{id ? labelForPoint(id) : "—"}</h2>
            {id === AREA_UNVERIFIED_POINT_ID ? <p className="text-xs text-amber-700 dark:text-amber-400">{t("fjallabakResearchAreaUnverified")}</p> : null}
            <div className="mt-2">
              <WeatherCardBody status={status} selectedTimeIso={selectedTimeIso} t={t} lang={lang} />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400">{t("fjallabakResearchModeledHistory")} · {t("fjallabakResearchForecast")}</div>

      <div className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-2">
        <HistoryBlock id={idA} label={idA ? labelForPoint(idA) : "—"} status={statusA} chartTimes={chartTimes} temperatureScale={temperatureScale} t={t} lang={lang} />
        <HistoryBlock id={idB} label={idB ? labelForPoint(idB) : "—"} status={statusB} chartTimes={chartTimes} temperatureScale={temperatureScale} t={t} lang={lang} />
      </div>

      {anchor ? <p className="mt-4 text-center text-xs text-slate-400 dark:text-slate-500">anchor: {anchor}</p> : null}
    </div>
  );
}
