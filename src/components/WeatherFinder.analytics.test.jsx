import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import WeatherFinder from "./WeatherFinder";
import { trackEvent } from "../lib/analytics";

vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("./WeatherFinderCard", () => ({
  default: ({ result, rank }) => <div data-testid={`card-${rank}`}>{result.name}</div>,
}));

const t = (k) => k;

function makeDay(i) {
  return {
    date: `2026-07-${String(i + 1).padStart(2, "0")}`,
    tmax: 15,
    tmin: 8,
    windMax: 5 + i * 0.5,
    windGust: 8,
    rain: 0.1,
    hasHazard: false,
  };
}

function makeSite(i) {
  const id = `site-${i}`;
  return { id, name: `Site ${i}`, lat: 64 + i * 0.1, lon: -20 + i * 0.1 };
}

// Build 12 sites so hasMore (ranked.length > 10) is true for Pro users.
const SITE_COUNT = 12;
const siteList = Array.from({ length: SITE_COUNT }, (_, i) => makeSite(i));
const scoresById = Object.fromEntries(
  siteList.map((s) => [s.id, { rows: Array.from({ length: 3 }, (_, i) => makeDay(i)) }])
);

const proEntitlements = { isPro: true };
const freeEntitlements = { isPro: false };

// UX Miði #376 follow-up collapsed WeatherFinder behind a "Sjá röðun staða
// eftir veðri" disclosure by default — expand it here so existing
// interaction tests keep exercising the tool's own content unchanged.
function renderFinder({ entitlements = proEntitlements, onUpgrade = vi.fn() } = {}) {
  render(
    <WeatherFinder
      siteList={siteList}
      scoresById={scoresById}
      userLoc={null}
      entitlements={entitlements}
      units="metric"
      t={t}
      onUpgrade={onUpgrade}
    />
  );
  fireEvent.click(screen.getByText("weatherFinderShowDetailsCta"));
  return { onUpgrade };
}

describe("weather_finder_mode_changed analytics", () => {
  beforeEach(() => vi.clearAllMocks());

  it("fires when switching from calmest to warmest", () => {
    renderFinder();
    // Mode buttons use t(MODE_KEY[m]) — with t=(k)=>k, the text is the key itself.
    fireEvent.click(screen.getByText("weatherFinderWarmest"));
    expect(trackEvent).toHaveBeenCalledWith("weather_finder_mode_changed", {
      mode: "warmest",
      previousMode: "calmest",
      isPro: true,
    });
  });

  it("fires when switching from calmest to driest", () => {
    renderFinder();
    fireEvent.click(screen.getByText("weatherFinderDriest"));
    expect(trackEvent).toHaveBeenCalledWith("weather_finder_mode_changed", {
      mode: "driest",
      previousMode: "calmest",
      isPro: true,
    });
  });

  it("does not fire when clicking the already-active mode", () => {
    renderFinder();
    // Initial mode is "calmest" — clicking calmest again must not fire the event.
    fireEvent.click(screen.getByText("weatherFinderCalmest"));
    expect(trackEvent).not.toHaveBeenCalled();
  });

  it("fires only once per mode change", () => {
    renderFinder();
    fireEvent.click(screen.getByText("weatherFinderWarmest"));
    expect(trackEvent).toHaveBeenCalledOnce();
  });

  it("reflects the actual MODES values (calmest / warmest / driest)", () => {
    renderFinder();
    fireEvent.click(screen.getByText("weatherFinderWarmest"));
    const { mode, previousMode } = trackEvent.mock.calls[0][1];
    expect(["calmest", "warmest", "driest"]).toContain(mode);
    expect(["calmest", "warmest", "driest"]).toContain(previousMode);
  });

  it("sends no undefined, null, or empty-string properties", () => {
    renderFinder();
    fireEvent.click(screen.getByText("weatherFinderWarmest"));
    const props = trackEvent.mock.calls[0][1];
    for (const [key, val] of Object.entries(props)) {
      expect(val, `property "${key}" must not be undefined`).not.toBeUndefined();
      expect(val, `property "${key}" must not be null`).not.toBeNull();
      expect(val, `property "${key}" must not be empty string`).not.toBe("");
    }
  });
});

describe("weather_finder_expanded analytics", () => {
  beforeEach(() => vi.clearAllMocks());

  it("fires when expanding the full ranking", () => {
    renderFinder({ entitlements: proEntitlements });
    // With 12 Pro sites and resultsLimit=999, ranked.length=12 > INITIAL_VISIBLE_COUNT=10
    const expandBtn = screen.getByText("weatherFinderShowFull");
    fireEvent.click(expandBtn);
    expect(trackEvent).toHaveBeenCalledWith("weather_finder_expanded", {
      mode: "calmest",
      isPro: true,
      resultsLimit: expect.any(Number),
    });
  });

  it("does not fire when collapsing", () => {
    renderFinder({ entitlements: proEntitlements });
    const expandBtn = screen.getByText("weatherFinderShowFull");
    fireEvent.click(expandBtn); // expand — fires
    vi.clearAllMocks();
    // After expanding, the button shows "weatherFinderShowTop10"
    const collapseBtn = screen.getByText("weatherFinderShowTop10");
    fireEvent.click(collapseBtn); // collapse — must NOT fire
    expect(trackEvent).not.toHaveBeenCalled();
  });

  it("fires only once per expand action", () => {
    renderFinder({ entitlements: proEntitlements });
    fireEvent.click(screen.getByText("weatherFinderShowFull"));
    expect(trackEvent).toHaveBeenCalledOnce();
  });

  it("sends no undefined, null, or empty-string properties in expand event", () => {
    renderFinder({ entitlements: proEntitlements });
    fireEvent.click(screen.getByText("weatherFinderShowFull"));
    // There may be zero or one calls — if mode_changed was also tested, clear first.
    const expandCall = trackEvent.mock.calls.find((c) => c[0] === "weather_finder_expanded");
    expect(expandCall).toBeDefined();
    for (const [key, val] of Object.entries(expandCall[1])) {
      expect(val, `property "${key}" must not be undefined`).not.toBeUndefined();
      expect(val, `property "${key}" must not be null`).not.toBeNull();
      expect(val, `property "${key}" must not be empty string`).not.toBe("");
    }
  });
});

describe("WeatherFinder — Miði 7b regression: weather_finder source unchanged", () => {
  beforeEach(() => vi.clearAllMocks());

  it("Free: upgrade CTA calls onUpgrade('weather_finder')", () => {
    const { onUpgrade } = renderFinder({ entitlements: freeEntitlements });
    fireEvent.click(screen.getByText("weatherFinderUpgradeForMore"));
    expect(onUpgrade).toHaveBeenCalledWith("weather_finder");
  });
});

describe("WeatherFinder — Miði 8A: weather_finder_upgrade_clicked", () => {
  beforeEach(() => vi.clearAllMocks());

  it("does not fire on render — only on click", () => {
    renderFinder({ entitlements: freeEntitlements });
    expect(trackEvent).not.toHaveBeenCalled();
  });

  it("Free: fires weather_finder_upgrade_clicked with canonical ui_source/tier/mode on click (Ticket #505: renamed from source, no source key)", () => {
    renderFinder({ entitlements: freeEntitlements });
    fireEvent.click(screen.getByText("weatherFinderUpgradeForMore"));
    expect(trackEvent).toHaveBeenCalledWith("weather_finder_upgrade_clicked", {
      ui_source: "weather_finder",
      userTier: "free",
      mode: "calmest",
    });
    const payload = trackEvent.mock.calls.find((c) => c[0] === "weather_finder_upgrade_clicked")[1];
    expect(payload).not.toHaveProperty("source");
  });

  it("Free: checkout attribution (onUpgrade) still fires alongside the analytics event, exactly once each", () => {
    const { onUpgrade } = renderFinder({ entitlements: freeEntitlements });
    fireEvent.click(screen.getByText("weatherFinderUpgradeForMore"));
    expect(
      trackEvent.mock.calls.filter((c) => c[0] === "weather_finder_upgrade_clicked")
    ).toHaveLength(1);
    expect(onUpgrade).toHaveBeenCalledTimes(1);
    expect(onUpgrade).toHaveBeenCalledWith("weather_finder");
  });

  it("Free: mode property reflects the active mode at click time", () => {
    renderFinder({ entitlements: freeEntitlements });
    vi.clearAllMocks();
    fireEvent.click(screen.getByText("weatherFinderWarmest")); // switch mode first
    vi.clearAllMocks();
    fireEvent.click(screen.getByText("weatherFinderUpgradeForMore"));
    expect(trackEvent).toHaveBeenCalledWith(
      "weather_finder_upgrade_clicked",
      expect.objectContaining({ mode: "warmest" })
    );
  });

  it("Pro: upgrade CTA is not rendered at all", () => {
    renderFinder({ entitlements: proEntitlements });
    expect(screen.queryByText("weatherFinderUpgradeForMore")).toBeNull();
  });

  it("Pro: weather_finder_upgrade_clicked never fires, even after other Pro interactions", () => {
    renderFinder({ entitlements: proEntitlements });
    // Exercise other Pro-only interactions to prove the event genuinely never fires,
    // not just that this particular button happens to be absent.
    fireEvent.click(screen.getByText("weatherFinderWarmest"));
    const expandBtn = screen.queryByText("weatherFinderShowFull");
    if (expandBtn) fireEvent.click(expandBtn);

    const upgradeCalls = trackEvent.mock.calls.filter(
      (c) => c[0] === "weather_finder_upgrade_clicked"
    );
    expect(upgradeCalls).toHaveLength(0);
  });
});

describe("WeatherFinder — supporting-detail disclosure (UX Miði #376 follow-up)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("is collapsed by default — no mode tabs or results, static tool title + entrypoint CTA shown with aria-expanded=false", () => {
    render(
      <WeatherFinder
        siteList={siteList}
        scoresById={scoresById}
        userLoc={null}
        entitlements={proEntitlements}
        units="metric"
        t={t}
        onUpgrade={vi.fn()}
      />
    );
    expect(screen.getByText("weatherFinderTitle")).toBeDefined();
    expect(screen.queryByText("weatherFinderCalmest")).toBeNull();
    expect(screen.queryByTestId("card-1")).toBeNull();
    const cta = screen.getByText("weatherFinderShowDetailsCta");
    expect(cta.closest("button")).toHaveAttribute("aria-expanded", "false");
  });

  it("collapsed teaser never renders the mode-dependent result title — RESULT_TITLE_KEY[mode] copy is neutral-absent while collapsed", () => {
    render(
      <WeatherFinder
        siteList={siteList}
        scoresById={scoresById}
        userLoc={null}
        entitlements={proEntitlements}
        units="metric"
        t={t}
        onUpgrade={vi.fn()}
      />
    );
    expect(screen.queryByText("weatherFinderResultTitleCalmest")).toBeNull();
  });

  it("clicking the entrypoint reveals the mode tabs, results, and a hide affordance — RESULT_TITLE_KEY[mode] copy is unchanged once expanded", () => {
    renderFinder();
    expect(screen.getByText("weatherFinderResultTitleCalmest")).toBeDefined();
    expect(screen.getByText("weatherFinderCalmest")).toBeDefined();
    expect(screen.getByTestId("card-1")).toBeDefined();
    const hideBtn = screen.getByText("weatherFinderHideDetailsCta");
    expect(hideBtn.closest("button")).toHaveAttribute("aria-expanded", "true");
  });

  it("clicking hide collapses the tool again", () => {
    renderFinder();
    fireEvent.click(screen.getByText("weatherFinderHideDetailsCta"));
    expect(screen.queryByText("weatherFinderCalmest")).toBeNull();
    expect(screen.getByText("weatherFinderShowDetailsCta")).toBeDefined();
  });

  it("mode selection survives a collapse/reopen cycle (same mounted instance, no new persistence)", () => {
    renderFinder();
    fireEvent.click(screen.getByText("weatherFinderWarmest"));
    expect(screen.getByText("weatherFinderResultTitleWarmest")).toBeDefined();
    fireEvent.click(screen.getByText("weatherFinderHideDetailsCta"));
    fireEvent.click(screen.getByText("weatherFinderShowDetailsCta"));
    expect(screen.getByText("weatherFinderResultTitleWarmest")).toBeDefined();
  });

  it("expanding while collapsed does not fire any trackEvent — the disclosure toggle itself is analytics-neutral", () => {
    render(
      <WeatherFinder
        siteList={siteList}
        scoresById={scoresById}
        userLoc={null}
        entitlements={proEntitlements}
        units="metric"
        t={t}
        onUpgrade={vi.fn()}
      />
    );
    fireEvent.click(screen.getByText("weatherFinderShowDetailsCta"));
    expect(trackEvent).not.toHaveBeenCalled();
  });

  it("ranked results are already computed while collapsed — result count reaching the card is identical before and after expanding (shared scoresById computation is not gated on UI visibility)", () => {
    render(
      <WeatherFinder
        siteList={siteList}
        scoresById={scoresById}
        userLoc={null}
        entitlements={proEntitlements}
        units="metric"
        t={t}
        onUpgrade={vi.fn()}
      />
    );
    // Collapsed: no cards rendered, but expanding immediately shows all 10
    // visible results with no loading/empty flash — proving `sites`/`ranked`
    // were already computed above the collapsed-branch early return.
    fireEvent.click(screen.getByText("weatherFinderShowDetailsCta"));
    expect(screen.getByTestId("card-10")).toBeDefined();
  });
});
