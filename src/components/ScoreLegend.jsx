// Ticket #446 — reversed to read low/bad/red on the LEFT to high/excellent/
// green on the RIGHT. Labels, numeric guide ticks and the gradient stops
// are all derived from this one array, in the same increasing order, so
// the three rows can never drift out of sync with each other again (no
// flex-row-reverse/CSS transform on any row — each renders its own values
// already in the displayed left-to-right order, keeping DOM/reading order
// honest). The ticks are existing equal-spaced guide numbers, not the
// score-pill's own distinct 60/45/30/15 category cutoffs (src/ui/
// scoreStyles.js) — that pre-existing difference is unchanged here.
const LEGEND_STOPS = [
  { labelKey: "bad", tick: 0, color: "#ef4444" },
  { labelKey: "poor", tick: 15, color: "#f97316" },
  { labelKey: "fair", tick: 30, color: "#facc15" },
  { labelKey: "goodQuality", tick: 50, color: "#84cc16" },
  { labelKey: "excellent", tick: 70, color: "#22c55e" },
];

export default function ScoreLegendBar({ t }) {
  return (
    <div className="mt-5">
      {/* Labels */}
      <div className="flex justify-between text-[0.7rem] text-slate-600 font-medium mb-1 px-1">
        {LEGEND_STOPS.map((stop) => (
          <span key={stop.labelKey}>{t?.(stop.labelKey)}</span>
        ))}
      </div>

      {/* Gradient bar */}
      <div
        className="h-2 w-full rounded-full shadow-inner"
        style={{
          background: `linear-gradient(to right, ${LEGEND_STOPS.map((s) => s.color).join(", ")})`,
        }}
      />

      {/* Range labels (optional numbers) */}
      <div className="flex justify-between text-[0.65rem] text-slate-400 font-medium mt-0.5 px-1">
        {LEGEND_STOPS.map((stop) => (
          <span key={stop.tick}>{stop.tick}</span>
        ))}
      </div>
    </div>
  );
}
