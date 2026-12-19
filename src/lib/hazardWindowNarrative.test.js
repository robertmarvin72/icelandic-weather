// Ticket 462 (wording implementation) — detectHazardWindow's own selection
// logic (type/hours/factor) is unchanged by this ticket; only the mapped
// display text for passingStorm/stormyPeriod changed (roughWeather is
// pinned as-is). Both live getHazardWindowNarrative implementations
// (routePlannerNarrative.js, used by RoutePlannerCard.jsx, and
// routePlannerDetailsHelpers.js, used by RoutePlannerDetailsModal.jsx) must
// stay in sync and return the same new copy.
import { describe, it, expect } from "vitest";
import { detectHazardWindow } from "./hazardWindow";
import { getHazardWindowNarrative as getHazardWindowNarrativeCard } from "./routePlannerNarrative";
import { getHazardWindowNarrative as getHazardWindowNarrativeModal } from "../components/routePlannerDetailsHelpers";
import { translations } from "../i18n/translations";

const tEn = (k) => translations.en[k] ?? k;
const tIs = (k) => translations.is[k] ?? k;

function buildHourly(hazardHours, kind) {
  const time = [];
  const windspeed_10m = [];
  const windgusts_10m = [];
  const precipitation = [];

  for (let h = 0; h < hazardHours; h++) {
    const hh = String(h).padStart(2, "0");
    time.push(`2026-01-01T${hh}:00:00`);
    windspeed_10m.push(kind === "wind" || kind === "mixed" ? 15 : 0);
    windgusts_10m.push(kind === "gust" || kind === "mixed" ? 22 : 0);
    precipitation.push(kind === "rain" || kind === "mixed" ? 14 : 0);
  }

  return { time, windspeed_10m, windgusts_10m, precipitation };
}

describe.each([
  ["wind-only", "wind"],
  ["gust-only", "gust"],
  ["rain-only", "rain"],
  ["mixed", "mixed"],
])("%s hazard hours — detector selection unchanged, text updated", (_label, kind) => {
  it("2h run selects passingStorm (hours/factor unchanged); both live helpers return the new standalone sentence in EN and IS", () => {
    const hw = detectHazardWindow({ hourly: buildHourly(2, kind), startDateISO: "2026-01-01", days: 1 });
    expect(hw.type).toBe("passingStorm");
    expect(hw.hours).toBe(2);
    expect(hw.factor).toBe(1.1);

    for (const t of [tEn, tIs]) {
      const fromCard = getHazardWindowNarrativeCard({ hazardWindow: hw }, t);
      const fromModal = getHazardWindowNarrativeModal({ hazardWindow: hw }, t);
      expect(fromCard).toBe(fromModal);
      expect(fromCard).toBe(t("routeHazardWindowPassingStorm"));
    }
  });

  it("4h run selects roughWeather (hours/factor unchanged); text is pinned as-is, not touched by this ticket", () => {
    const hw = detectHazardWindow({ hourly: buildHourly(4, kind), startDateISO: "2026-01-01", days: 1 });
    expect(hw.type).toBe("roughWeather");
    expect(hw.hours).toBe(4);
    expect(hw.factor).toBe(1.3);

    for (const t of [tEn, tIs]) {
      const fromCard = getHazardWindowNarrativeCard({ hazardWindow: hw }, t);
      const fromModal = getHazardWindowNarrativeModal({ hazardWindow: hw }, t);
      expect(fromCard).toBe(fromModal);
      expect(fromCard).toBe(t("routeHazardWindowRoughWeather"));
    }
  });

  it("7h run selects stormyPeriod (hours/factor unchanged); both live helpers return the new standalone sentence in EN and IS", () => {
    const hw = detectHazardWindow({ hourly: buildHourly(7, kind), startDateISO: "2026-01-01", days: 1 });
    expect(hw.type).toBe("stormyPeriod");
    expect(hw.hours).toBe(7);
    expect(hw.factor).toBe(1.6);

    for (const t of [tEn, tIs]) {
      const fromCard = getHazardWindowNarrativeCard({ hazardWindow: hw }, t);
      const fromModal = getHazardWindowNarrativeModal({ hazardWindow: hw }, t);
      expect(fromCard).toBe(fromModal);
      expect(fromCard).toBe(t("routeHazardWindowStormyPeriod"));
    }
  });
});

describe("exact new copy, pinned (both languages)", () => {
  it("EN", () => {
    expect(translations.en.routeHazardWindowPassingStorm).toBe(
      "A short spell of rough weather is expected."
    );
    expect(translations.en.routeHazardWindowStormyPeriod).toBe(
      "A longer spell of rough weather is expected in this window."
    );
    expect(translations.en.routeHazardWindowRoughWeather).toBe(
      "Rough weather may persist for several hours."
    );
  });

  it("IS", () => {
    expect(translations.is.routeHazardWindowPassingStorm).toBe("Stuttur veðurskafli er í spánni.");
    expect(translations.is.routeHazardWindowStormyPeriod).toBe(
      "Langvinnt slæmt veður er líklegt á þessu tímabili."
    );
    expect(translations.is.routeHazardWindowRoughWeather).toBe(
      "Slæmt veður gæti staðið yfir í nokkrar klukkustundir."
    );
  });
});

describe("routePlannerDetailsHelpers.getHazardWindowNarrative — fallback text with an absent/falsey translation", () => {
  const noT = () => undefined;

  it("passingStorm fallback matches the new EN text", () => {
    expect(getHazardWindowNarrativeModal({ hazardWindow: { type: "passingStorm" } }, noT)).toBe(
      "A short spell of rough weather is expected."
    );
  });

  it("stormyPeriod fallback matches the new EN text", () => {
    expect(getHazardWindowNarrativeModal({ hazardWindow: { type: "stormyPeriod" } }, noT)).toBe(
      "A longer spell of rough weather is expected in this window."
    );
  });

  it("roughWeather fallback is unchanged", () => {
    expect(getHazardWindowNarrativeModal({ hazardWindow: { type: "roughWeather" } }, noT)).toBe(
      "Rough weather may persist for several hours."
    );
  });
});
