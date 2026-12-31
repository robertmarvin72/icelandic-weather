import React, { useEffect, useRef, useState } from "react";
import InstallPWA from "./InstallPWA";
import CampsitePicker from "./CampsitePicker";
import DevProToggle from "./DevProToggle";
import WeatherSourceInfo from "./WeatherSourceInfo";
import { LogOut } from "lucide-react";
import { getSeasonForDate } from "../lib/scoring";
import { trackEvent } from "../lib/analytics";
import { getHomepageHeroVariant, getHomepageHeroCopyKeys } from "../config/homepageHero";

/**
 * Toolbar
 * - Campsite selector
 * - My location button
 * - Install PWA button
 * - Units toggle
 * - Theme toggle
 *
 * Pure UI component: no localStorage, no side effects.
 */
// Shared by units/language/theme/PWA/logout so the settings row is uniform.
// Logout keeps its text tokens (text-slate-600 / dark:text-slate-300) on every control.
const SETTINGS_CONTROL_CLASS =
  "inline-flex min-h-[44px] items-center justify-center gap-1 whitespace-nowrap px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300 dark:hover:text-slate-100 dark:hover:bg-slate-800 focus-ring cursor-pointer transition-colors";

export default function Toolbar({
  t,
  lang,
  onToggleLanguage,
  siteList,
  siteId,
  onSelectSite,
  onUseMyLocation,
  units,
  onToggleUnits,
  darkMode,
  onToggleTheme,

  // NEW: dev pro toggle plumbing
  devPro,
  onToggleDevPro,

  // Logout row: shown only for a signed-in user (existence, not tier)
  isSignedIn = false,
  onLogout,
  loggingOut = false,
}) {
  // NOTE (Ticket 411, #411): two independent "winter" concepts coexist in
  // this component. `season` below is scoring.js's browser-local,
  // October-April "winter hint/badge" rule (unchanged) — it only controls
  // the small ❄ hint under the hero, not the hero copy itself. `heroVariant`
  // is a separate, Reykjavik-calendar-based presentation choice (see
  // src/config/homepageHero.js) that controls the hero title/subtitle/CTA
  // text. Their boundaries do not match (Oct 1 vs Sept 1, Apr 30 vs Mar 31)
  // and are not meant to — keep them independent, do not unify them.
  const season = getSeasonForDate(new Date());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsOpenRef = useRef(false);
  const settingsToggleRef = useRef(null);

  useEffect(() => {
    settingsOpenRef.current = settingsOpen;
  }, [settingsOpen]);

  // Close the panel only after a successful logout. Focus returns to the
  // Settings toggle only if the panel was still open when the request settled,
  // so a user who closed it in the meantime is not pulled back to it.
  async function handleLogout() {
    if (!onLogout || loggingOut) return;
    const ok = await onLogout();
    if (ok && settingsOpenRef.current) {
      setSettingsOpen(false);
      settingsToggleRef.current?.focus();
    }
  }

  const heroVariant = getHomepageHeroVariant(new Date());
  const heroCopyKeys = getHomepageHeroCopyKeys(heroVariant);
  const heroCtaLabel = t?.(heroCopyKeys.ctaKey) ?? "Finna betri stað";

  function scrollToComparison() {
    document.getElementById("comparison-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
    trackEvent("homepage_hero_cta_click");
    trackEvent("homepage_primary_cta_clicked", {
      hero_variant: heroVariant,
      cta_label: heroCtaLabel,
      language: lang,
    });
  }

  return (
    <header className="relative z-30 mb-3 md:mb-4">
      {/* Row 1: Hero copy (left) + campsite selector (right) */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        {/* Hero copy */}
        <div className="max-w-xl">
          <h1 className="text-2xl md:text-3xl font-black tracking-tight leading-tight">
            {t?.(heroCopyKeys.titleKey)}
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 max-w-md leading-relaxed">
            {t?.(heroCopyKeys.subtitleKey)}
          </p>

          <button
            type="button"
            onClick={scrollToComparison}
            // Ticket #470 (C4): measured white-on-emerald-600 text at ~3.67:1,
            // below the 4.5:1 normal-text minimum (14px/semibold isn't WCAG
            // "large text"). emerald-700 measures ~5.37:1 (real composited
            // Chromium measurement; an earlier offline hex approximation
            // said ~5.48:1); hover/active bumped
            // one shade darker each to keep the existing escalation.
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-emerald-800 active:bg-emerald-900 transition-colors"
          >
            {heroCtaLabel} →
          </button>

          {/* Ticket #472 — weather-source/limitations disclosure is now
              year-round presentation of the SAME source information (not a
              new seasonal feature); only this control moved out of the
              season==='winter' gate below. winterModeActive's own rule,
              spacing and conditions are otherwise unchanged. */}
          <div className="mt-3 space-y-1">
            <WeatherSourceInfo t={t} />
            {season === "winter" && (
              // Ticket #470 R1: this badge's own text color is distinct
              // from the slate hint line above it — v1's report measured
              // only the hint. Measured separately (real Chromium, pinned
              // winter date): light text-sky-300 on the hero backdrop was
              // ~1.59:1 (severe failure); dark text-sky-400 was ~9.24:1
              // (already passing, left unchanged). text-sky-700 measures
              // ~5.59:1 in light. No date/logic/copy change.
              <div
                title={t("winterModeTooltip")}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-sky-400"
              >
                <span>❄</span>
                <span>{t("winterModeActive")}</span>
              </div>
            )}
          </div>
        </div>

        {/* Primary selector + settings toggle — grouped in right column */}
        <div className="relative z-30 flex max-w-full flex-col items-end gap-1 self-start">
          <div className="max-w-full flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white/70 px-3 py-2.5 shadow-sm backdrop-blur-sm dark:border-slate-700/80 dark:bg-slate-900/70">
            {/* Ticket #470 (C3): the old sr-only "Campsite" label's htmlFor="site"
                pointed at no real element (CampsitePicker's own trigger is a
                button, not an input with id="site") and was hardcoded English.
                CampsitePicker's trigger already names itself from its own
                visible text/title; removed rather than left dangling. */}
            <CampsitePicker siteList={siteList} siteId={siteId} onSelectSite={onSelectSite} t={t} />
            <button
              onClick={onUseMyLocation}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white shadow-sm focus-ring smooth text-slate-900 dark:bg-slate-900 dark:border-slate-600 dark:text-slate-100 inline-flex items-center gap-2 text-sm whitespace-nowrap"
              // Ticket #470 (C2): aria-label now matches the already-localized
              // visible text (label-in-name) in both languages; title adds the
              // localized description previously hardcoded in English only.
              aria-label={t?.("myLocation")}
              title={t?.("useMyLocationTitle")}
            >
              <span aria-hidden="true">📍</span>
              <span>{t?.("myLocation")}</span>
            </button>
          </div>

          <button
            ref={settingsToggleRef}
            type="button"
            aria-expanded={settingsOpen}
            aria-controls="toolbar-settings-panel"
            onClick={() => setSettingsOpen((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <span aria-hidden>⚙</span>
            <span>{t?.("settingsLabel")}</span>
            <span aria-hidden className="opacity-50 text-[10px]">{settingsOpen ? "▲" : "▼"}</span>
          </button>

          {settingsOpen && (
            <div
              id="toolbar-settings-panel"
              className="flex flex-wrap items-center justify-end gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2 shadow-sm dark:border-slate-700/60 dark:bg-slate-800/40"
            >
              <InstallPWA className={SETTINGS_CONTROL_CLASS} />

              {/* Ticket #470 (C2): aria-label now leads with the visible
                  symbol (label-in-name) and is localized via real IS/EN
                  keys instead of hardcoded English. */}
              <button
                type="button"
                onClick={onToggleUnits}
                className={SETTINGS_CONTROL_CLASS}
                aria-label={`${units === "metric" ? "°C" : "°F"} — ${
                  units === "metric" ? t?.("unitsSwitchToImperialLabel") : t?.("unitsSwitchToMetricLabel")
                }`}
                title={units === "metric" ? t?.("unitsMetricTitle") : t?.("unitsImperialTitle")}
              >
                {units === "metric" ? "°C" : "°F"}
              </button>

              {/* Ticket #470 (C2): fixes a raw-key leak — t?.("toolbar.toggleLanguage")
                  had no matching translation key, so the real useT hook (which
                  returns the key itself on a miss) rendered the literal string
                  "toolbar.toggleLanguage" as this button's tooltip. Reuses the
                  existing navToggleLanguage key (same one ServiceNav's own
                  language button already uses). Visible "EN"/"IS" text stays
                  in the accessible name unchanged. */}
              <button
                type="button"
                onClick={onToggleLanguage}
                className={SETTINGS_CONTROL_CLASS}
                title={t?.("navToggleLanguage")}
              >
                <span aria-hidden="true">🌐</span> {lang === "is" ? "EN" : "IS"}
              </button>

              {/* Ticket #470 (C2): icon-only button (no visible text), so the
                  localized aria-label IS the accessible name; no label-in-name
                  conflict. title adds a localized description. */}
              <button
                type="button"
                onClick={onToggleTheme}
                className={SETTINGS_CONTROL_CLASS}
                aria-label={darkMode ? t?.("themeSwitchToLightLabel") : t?.("themeSwitchToDarkLabel")}
                title={t?.("toggleThemeTitle")}
              >
                <span aria-hidden="true">{darkMode ? "🌙" : "☀️"}</span>
              </button>

              {import.meta.env.DEV && <DevProToggle devPro={devPro} onToggleDevPro={onToggleDevPro} />}

              {isSignedIn && (
                // Content-sized group owns the divider, so the bar always sits beside its button.
                <div className="flex shrink-0 items-center border-l border-slate-200/80 pl-2 ml-1 dark:border-slate-700/60">
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    aria-busy={loggingOut}
                    className={`${SETTINGS_CONTROL_CLASS} disabled:opacity-60`}
                  >
                    <LogOut size={16} aria-hidden="true" focusable="false" />
                    <span>{loggingOut ? t?.("loggingOutLabel") : t?.("logoutLabel")}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
