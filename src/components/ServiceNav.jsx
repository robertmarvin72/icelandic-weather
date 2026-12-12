// src/components/ServiceNav.jsx
//
// Ticket #506 — shared, opt-in service navigation (Tjaldsvæði/Campsites,
// Norðurljós/Northern Lights, Ferðaveður/Route Weather), rendered inside
// Header via its `rightSlot` prop. Desktop shows the three links (+ an
// optional compact language button) inline; mobile collapses them behind
// an accessible disclosure button.
//
// Active state is derived from the current location (pathname + hash),
// never from scroll position — see resolveActiveService below.
import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";

function resolveActiveService(pathname, hash) {
  if (pathname === "/route-weather") return "routeWeather";
  if (pathname === "/en/northern-lights") return "northernLights";
  if (pathname === "/" && hash === "#northern-lights") return "northernLights";
  if (pathname === "/") return "campsites";
  return null; // e.g. /about: nav shown, nothing marked active
}

const LINK_CLASS_BASE =
  "inline-flex min-h-[44px] items-center px-2 text-sm font-medium transition-colors";
const LINK_CLASS_ACTIVE = "text-slate-900 underline decoration-2 underline-offset-4 dark:text-slate-100";
const LINK_CLASS_INACTIVE =
  "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100";

function linkClass(isActive, extra = "") {
  return `${LINK_CLASS_BASE} ${isActive ? LINK_CLASS_ACTIVE : LINK_CLASS_INACTIVE} ${extra}`.trim();
}

/**
 * @param {object} props
 * @param {(key: string) => string} props.t
 * @param {"is"|"en"} props.lang
 * @param {(nextLang: "is"|"en") => void} [props.onLanguageSwitch] - only
 *   passed on pages that have no other language control (Route Weather,
 *   forced-English Aurora landing). Omitted on the homepage/Toolbar pages
 *   so there is never a second active language control (D3).
 * @param {() => void} [props.onBeforeNavigate] - D2: only passed by the
 *   forced-English Aurora landing, whose own `lang` never reflects (or
 *   writes) the saved language preference by design. Called synchronously
 *   right before the Campsites/Route Weather links actually navigate away,
 *   so the destination page opens in English too instead of whatever was
 *   last saved. Omitted everywhere else (a no-op there).
 */
export default function ServiceNav({ t, lang, onLanguageSwitch, onBeforeNavigate }) {
  const location = useLocation();
  const activeService = resolveActiveService(location.pathname, location.hash);

  const [open, setOpen] = useState(false);
  const toggleRef = useRef(null);

  // Close on any route change — covers link clicks AND browser back/forward.
  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.hash]);

  // Escape closes the panel and returns focus to the toggle button.
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e) {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const auroraHref = lang === "en" ? "/en/northern-lights" : "/#northern-lights";

  function handleCampsitesClick() {
    setOpen(false);
    onBeforeNavigate?.();
    const alreadyAtTop = location.pathname === "/" && !location.hash;
    if (!alreadyAtTop) window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleAuroraClick() {
    setOpen(false);
    onBeforeNavigate?.();
    // The IS anchor relies on App.jsx's own hash-scroll effect (reacts to
    // location.hash) for both the same-page and fresh-mount case. The EN
    // landing page has no such contract of its own, so reset scroll when
    // genuinely crossing into it.
    if (lang === "en" && location.pathname !== "/en/northern-lights") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }

  function handleRouteWeatherClick() {
    setOpen(false);
    onBeforeNavigate?.();
    if (location.pathname !== "/route-weather") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleLanguageSwitch() {
    setOpen(false);
    onLanguageSwitch?.(lang === "is" ? "en" : "is");
  }

  function renderLinks(extraClass) {
    return (
      <>
        <Link
          to="/"
          aria-current={activeService === "campsites" ? "page" : undefined}
          onClick={handleCampsitesClick}
          className={linkClass(activeService === "campsites", extraClass)}
        >
          {t("navCampsites")}
        </Link>
        <Link
          to={auroraHref}
          aria-current={activeService === "northernLights" ? "page" : undefined}
          onClick={handleAuroraClick}
          className={linkClass(activeService === "northernLights", extraClass)}
        >
          {t("aboutAuroraTitle")}
        </Link>
        <Link
          to="/route-weather"
          aria-current={activeService === "routeWeather" ? "page" : undefined}
          onClick={handleRouteWeatherClick}
          className={linkClass(activeService === "routeWeather", extraClass)}
        >
          {t("winterRouteDefaultHeading")}
        </Link>
        {onLanguageSwitch && (
          <button
            type="button"
            onClick={handleLanguageSwitch}
            className={`${LINK_CLASS_BASE} ${LINK_CLASS_INACTIVE} rounded-lg border border-slate-200 dark:border-slate-700 ${extraClass}`}
            title={t("navToggleLanguage")}
            aria-label={t("navToggleLanguage")}
          >
            🌐 {lang === "is" ? "EN" : "IS"}
          </button>
        )}
      </>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <nav aria-label={t("navMenuLabel")} className="hidden items-center gap-3 md:flex">
        {renderLinks("")}
      </nav>

      <div className="relative md:hidden">
        <button
          ref={toggleRef}
          type="button"
          aria-expanded={open}
          aria-controls="service-nav-panel"
          aria-label={t("navMenuLabel")}
          onClick={() => setOpen((v) => !v)}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300"
        >
          {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>

        {open && (
          <div
            id="service-nav-panel"
            className="absolute right-0 top-full z-50 mt-2 flex w-48 flex-col gap-1 rounded-xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900"
          >
            {renderLinks("w-full")}
          </div>
        )}
      </div>
    </div>
  );
}
