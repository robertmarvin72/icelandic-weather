// Ticket #526, C4 — the new map endpoint picker's own i18n keys must exist
// in both IS and EN with real, distinct, non-empty copy. The existing
// general "both languages expose the same winterRoute* key set" sweep
// (WinterRoute.test.jsx) already protects the dictionary as a whole; this
// file targets just the new keys, same convention as
// translations.northernLights.affiliateParity.test.js.
import { describe, it, expect } from "vitest";
import { winterRouteTranslations } from "./translations.winterRoute";

const ENDPOINT_PICKER_KEYS = [
  "winterRouteChooseIntro",
  "winterRouteEndpointPickerHeading",
  "winterRouteEndpointPickerChooseOnMap",
  "winterRouteEndpointPickerChangeRoute",
  "winterRouteEndpointPickerLoading",
  "winterRouteEndpointPickerChooseA",
  "winterRouteEndpointPickerChooseB",
  "winterRouteEndpointPickerNewPair",
  "winterRouteEndpointPickerEditA",
  "winterRouteEndpointPickerEditB",
  "winterRouteEndpointPickerReset",
  "winterRouteEndpointPickerSummary",
  "winterRouteEndpointPickerUnconfirmed",
  "winterRouteEndpointPickerDialogTitle",
  "winterRouteEndpointPickerUseSelection",
  "winterRouteEndpointPickerCancel",
  "winterRouteEndpointPickerIncompleteNote",
  "winterRouteEndpointPickerMarkerA",
  "winterRouteEndpointPickerMarkerB",
  "winterRouteEndpointPickerMapUnavailable",
];

describe("translations.winterRoute — endpoint picker key parity (EN/IS, Ticket #526)", () => {
  it("every key exists, as a non-empty string, in both dictionaries", () => {
    for (const key of ENDPOINT_PICKER_KEYS) {
      expect(typeof winterRouteTranslations.en[key], `en.${key}`).toBe("string");
      expect(winterRouteTranslations.en[key].length, `en.${key} length`).toBeGreaterThan(0);
      expect(typeof winterRouteTranslations.is[key], `is.${key}`).toBe("string");
      expect(winterRouteTranslations.is[key].length, `is.${key} length`).toBeGreaterThan(0);
    }
  });

  // Ticken #526 -- a few templates (A/B labels, a "·"-joined summary) are
  // legitimately identical in both languages: there is no translatable
  // word in "A: {from} · B: {to}" or "A — {name}" beyond the letters A/B
  // themselves, which are not Icelandic/English words to begin with.
  const LITERAL_AB_KEYS = new Set([
    "winterRouteEndpointPickerSummary",
    "winterRouteEndpointPickerMarkerA",
    "winterRouteEndpointPickerMarkerB",
  ]);

  it("EN and IS copy are actually distinct for every translatable key (not an accidental copy-paste)", () => {
    for (const key of ENDPOINT_PICKER_KEYS) {
      if (LITERAL_AB_KEYS.has(key)) continue;
      expect(winterRouteTranslations.en[key]).not.toBe(winterRouteTranslations.is[key]);
    }
  });

  it("the old winterRouteIdleHint key no longer exists in either dictionary (removed, not just unused)", () => {
    expect(winterRouteTranslations.en.winterRouteIdleHint).toBeUndefined();
    expect(winterRouteTranslations.is.winterRouteIdleHint).toBeUndefined();
  });

  it("the relabeled submit button no longer reads the plain old EN/IS copy", () => {
    expect(winterRouteTranslations.en.winterRouteShowRouteButton).not.toBe("Show route");
    expect(winterRouteTranslations.is.winterRouteShowRouteButton).not.toBe("Sýna leið");
  });
});
