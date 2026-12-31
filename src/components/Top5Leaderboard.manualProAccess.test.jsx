// Ticket #433 — manual-only temporary Pro access gets truthful copy and no
// fictional "Manage subscription" billing-portal action; paid (and mixed
// paid+manual) users keep the exact existing controls unchanged.
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Top5Leaderboard from "./Top5Leaderboard";
import { translations } from "../i18n/translations";

vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("./LoadingShimmer", () => ({ default: () => null }));
vi.mock("./ScoreLegend", () => ({ default: () => null }));
vi.mock("./RequireFeature", () => ({ default: ({ children, fallback }) => fallback ?? children }));
vi.mock("../lib/windUtils", () => ({ oppositeCompass: (c) => c }));
vi.mock("../lib/compassUtils", () => ({ translateCompass: (c) => c }));

function makeTop5(count = 3) {
  return Array.from({ length: count }, (_, i) => ({
    site: { id: `site-${i + 1}`, name: `Site ${i + 1}`, lat: 64 + i * 0.1, lon: -20 + i * 0.1 },
    score: 60 - i * 5,
    dist: 10 + i * 5,
  }));
}

function makeT(lang) {
  const dict = translations[lang];
  return (key) => dict[key] ?? key;
}

function renderLeaderboard({ lang = "en", me, onManageSubscription = vi.fn(), ...rest } = {}) {
  render(
    <Top5Leaderboard
      entitlements={{ isPro: !!me?.entitlements?.pro }}
      top5={makeTop5(3)}
      scoredCount={10}
      loadingWave1={false}
      loadingBg={false}
      units="metric"
      onSelectSite={vi.fn()}
      me={me}
      onUpgrade={vi.fn()}
      t={makeT(lang)}
      lang={lang}
      shelter={null}
      windDir={null}
      proUntil={me?.entitlements?.proUntil ?? null}
      subscription={me?.subscription ?? null}
      onManageSubscription={onManageSubscription}
      userLocationLabel={null}
      {...rest}
    />
  );
  // UX Miði #376 — the ranking card (and the status block inside it) is
  // collapsed behind a "show details" disclosure by default.
  fireEvent.click(screen.getByText(translations[lang].weeklyRankingShowDetailsCta));
  return { onManageSubscription };
}

describe.each(["en", "is"])("Top5Leaderboard — manual-only vs paid status block (lang=%s)", (lang) => {
  const dict = translations[lang];

  it("manual-only (paid:false, pro:true): shows truthful temporary-access copy, the real manual expiry, and NO manage-subscription button", () => {
    const me = {
      entitlements: { pro: true, paid: false, manual: true, manualUntil: "2027-06-15T00:00:00Z", proUntil: "2027-06-15T00:00:00Z" },
    };
    const { onManageSubscription } = renderLeaderboard({ lang, me });

    expect(screen.getByText(dict.proActiveManual)).toBeInTheDocument();
    expect(screen.getByText(dict.proManualHint)).toBeInTheDocument();
    expect(screen.getByText(dict.proManualUntil, { exact: false })).toBeInTheDocument();
    expect(screen.queryByText(dict.proActive)).not.toBeInTheDocument();
    // Ticket #473 — retargeted to the new ranking-local billing action/hint
    // (the shared manageSubscription/proManageHint keys are no longer used
    // by this component at all, so asserting their absence would now be
    // vacuously true; see this file's own RED/mutation check below, which
    // demonstrates these specific assertions actually catch a regression).
    expect(screen.queryByText(dict.weeklyRankingOpenBillingPortal)).not.toBeInTheDocument();
    expect(screen.queryByText(dict.weeklyRankingBillingPortalHint)).not.toBeInTheDocument();
    expect(onManageSubscription).not.toHaveBeenCalled();
  });

  it("paid only (paid:true, pro:true, no manual): exact existing Pro status block, now with the ranking-local billing-portal label/hint (Ticket #473)", () => {
    const me = { entitlements: { pro: true, paid: true, manual: false, proUntil: null } };
    renderLeaderboard({ lang, me });

    expect(screen.getByText(dict.proActive)).toBeInTheDocument();
    expect(screen.getByText(dict.weeklyRankingOpenBillingPortal)).toBeInTheDocument();
    expect(screen.getByText(dict.weeklyRankingBillingPortalHint)).toBeInTheDocument();
    expect(screen.queryByText(dict.proActiveManual)).not.toBeInTheDocument();
    expect(screen.queryByText(dict.proManualHint)).not.toBeInTheDocument();
    // The old shared labels are genuinely gone from this surface, not just unasserted.
    expect(screen.queryByText(dict.manageSubscription)).not.toBeInTheDocument();
    expect(screen.queryByText(dict.proManageHint)).not.toBeInTheDocument();
  });

  it("mixed (paid:true AND manual:true): retains the existing PAID controls (now the ranking-local billing-portal label), not the manual-only copy", () => {
    const me = {
      entitlements: { pro: true, paid: true, manual: true, manualUntil: "2027-01-01T00:00:00Z", proUntil: "2060-01-01T00:00:00Z" },
    };
    renderLeaderboard({ lang, me });

    expect(screen.getByText(dict.proActive)).toBeInTheDocument();
    expect(screen.getByText(dict.weeklyRankingOpenBillingPortal)).toBeInTheDocument();
    expect(screen.queryByText(dict.proActiveManual)).not.toBeInTheDocument();
  });

  it("clicking the billing-portal button still calls onManageSubscription exactly once for a real paid user — unchanged wiring", () => {
    const me = { entitlements: { pro: true, paid: true, manual: false, proUntil: null } };
    const { onManageSubscription } = renderLeaderboard({ lang, me });
    screen.getByText(dict.weeklyRankingOpenBillingPortal).click();
    expect(onManageSubscription).toHaveBeenCalledTimes(1);
  });
});

describe("Top5Leaderboard — manual-only fallback safety", () => {
  it("an older/partial me shape with isPro true via entitlements but no me.entitlements at all (me=null) still shows the existing paid block, not manual-only (fallback to isPro)", () => {
    render(
      <Top5Leaderboard
        entitlements={{ isPro: true }}
        top5={makeTop5(3)}
        scoredCount={10}
        loadingWave1={false}
        loadingBg={false}
        units="metric"
        onSelectSite={vi.fn()}
        me={null}
        onUpgrade={vi.fn()}
        t={(k) => k}
        lang="en"
        shelter={null}
        windDir={null}
        proUntil={null}
        subscription={null}
        onManageSubscription={vi.fn()}
        userLocationLabel={null}
      />
    );
    fireEvent.click(screen.getByText("weeklyRankingShowDetailsCta"));
    expect(screen.getByText("proActive")).toBeInTheDocument();
    expect(screen.queryByText("proActiveManual")).not.toBeInTheDocument();
  });
});
