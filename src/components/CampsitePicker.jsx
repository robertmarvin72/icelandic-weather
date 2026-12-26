// src/components/CampsitePicker.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { getSiteAvailability } from "../config/availability";

export default function CampsitePicker({
  siteList,
  siteId,
  onSelectSite,
  placeholder = "Search campsites…",
  t,
}) {
  placeholder = t?.("searchCampsites") || placeholder;
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const panelRef = useRef(null);
  // Ticket #470 (C3): real Chromium confirmed focus lands on <body> after
  // pick/Escape/Close (the open dialog's contents unmount, taking whatever
  // had focus with them). Same ref-based-return pattern as Toolbar's
  // settingsToggleRef / ServiceNav's toggleRef. Not applied on the outside-
  // click close path, since that's a pointer interaction, not a keyboard one.
  const triggerRef = useRef(null);

  const today = useMemo(() => new Date(), []);

  // Precompute availability for fast rendering
  const availabilityById = useMemo(() => {
    const m = new Map();
    for (const s of siteList || []) {
      if (!s?.id) continue;
      m.set(s.id, getSiteAvailability(s.id, today));
    }
    return m;
  }, [siteList, today]);

  // Must not fall back to siteList[0] — an unselected siteId (null) is a real
  // "nothing chosen yet" state, and the picker has to show that truthfully
  // (via the placeholder below) rather than silently displaying an arbitrary
  // campsite as if the user had picked it.
  const selected = useMemo(
    () => siteList.find((s) => s.id === siteId) ?? null,
    [siteList, siteId]
  );

  const selectedAvail = selected?.id ? availabilityById.get(selected.id) : null;
  const selectedClosed = !!selected && selectedAvail?.status !== "open";

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return siteList;

    return siteList.filter((s) => {
      const name = (s.name || "").toLowerCase();
      return name.includes(query);
    });
  }, [siteList, q]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    function onDown(e) {
      if (!panelRef.current) return;
      if (!panelRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    function onKey(e) {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const handlePick = (id) => {
    onSelectSite(id);
    setOpen(false);
    setQ("");
    triggerRef.current?.focus();
  };

  return (
    <div className="relative z-20" ref={panelRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="px-4 py-2 rounded-xl border border-slate-300 bg-white shadow-sm focus-ring smooth
                   text-slate-900 dark:bg-slate-900 dark:border-slate-600 dark:text-slate-100
                   inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap"
        aria-haspopup="dialog"
        aria-expanded={open}
        title={t?.("selectCampsite")}
      >
        <span className="truncate max-w-[220px] inline-flex items-center gap-2">
          {selectedClosed ? (
            <>
              <span aria-hidden title="Closed">
                🔒
              </span>
              {/* Ticket #470 (verification, C4): the lock is aria-hidden and
                  visual-only, so the trigger's accessible name was just the
                  site name with no indication it's closed (a confirmed 1.3.1
                  gap, tree-verified) -- sr-only text restores it without
                  touching availability logic/layout. */}
              <span className="sr-only">{t?.("availabilityClosedBadge")}</span>
            </>
          ) : null}
          <span>{selected?.name || t?.("selectCampsite")}</span>
        </span>
        <span className="opacity-70">▾</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t?.("campsitePickerAriaLabel") || "Campsite picker"}
          className="absolute z-[9999] mt-2 w-[360px] max-w-[90vw]
                     rounded-2xl border border-slate-200 bg-white shadow-lg p-3
                     dark:bg-slate-900 dark:border-slate-700"
        >
          {/* Ticket #470 (C3): explicit localized aria-label instead of
              relying solely on placeholder (a fallback-only naming source). */}
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white shadow-sm
                       text-slate-900 dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100"
          />

          <div className="mt-2 max-h-72 overflow-auto rounded-xl border border-slate-200 dark:border-slate-700">
            {filtered.length === 0 ? (
              <div className="p-3 text-sm text-slate-600 dark:text-slate-300">{t?.("campsitePickerNoMatches") || "No matches."}</div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((s) => {
                  const active = s.id === siteId;
                  const av = availabilityById.get(s.id);
                  const closed = av?.status !== "open";

                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => handlePick(s.id)}
                        className={`w-full text-left px-3 py-2 text-sm
                          hover:bg-sky-50 dark:hover:bg-slate-800/60
                          ${active ? "bg-sky-50 dark:bg-slate-800/60" : ""}`}
                      >
                        <div className="font-medium text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
                          {closed ? (
                            <>
                              <span
                                aria-hidden
                                title={
                                  t?.("availabilityMostOpenInMay") || "Most campsites open in May."
                                }
                              >
                                🔒
                              </span>
                              {/* Ticket #470 (verification, C4): same gap as
                                  the trigger above -- this row's own closed
                                  status was visual-only (aria-hidden lock +
                                  hover title). */}
                              <span className="sr-only">{t?.("availabilityClosedBadge")}</span>
                            </>
                          ) : null}
                          <span>{s.name}</span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
              className="px-3 py-2 rounded-xl text-sm border border-slate-300
                         dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60"
            >
              {t?.("close")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
