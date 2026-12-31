// Ticket #473 — truthful status/action presentation in Bestu staðirnir
// (Top5Leaderboard). Real merged IS/EN translations throughout (never
// t = k => k). Covers fixture states not already exercised by
// Top5Leaderboard.manualProAccess.test.jsx (paid-only/mixed/manual-with-
// manualUntil/older-partial-fallback) or .analytics.test.jsx (Free CTA
// copy/wiring): monthly/yearly paid (N1 dead-branch awareness), a pass-like
// paid user with subscription:null, canceled Pro with a real supplied
// access-until, Free with stale subscription metadata, and manual-only
// WITHOUT a manualUntil date.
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

function renderLeaderboard({ lang = "en", me, subscription = null, proUntil = null, onManageSubscription = vi.fn(), onUpgrade = vi.fn(), ...rest } = {}) {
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
      onUpgrade={onUpgrade}
      t={makeT(lang)}
      lang={lang}
      shelter={null}
      windDir={null}
      proUntil={proUntil}
      subscription={subscription}
      onManageSubscription={onManageSubscription}
      userLocationLabel={null}
      {...rest}
    />
  );
  fireEvent.click(screen.getByText(translations[lang].weeklyRankingShowDetailsCta));
  return { onManageSubscription, onUpgrade };
}

describe.each(["en", "is"])("Top5Leaderboard — #473 billing status/action matrix (lang=%s)", (lang) => {
  const dict = translations[lang];

  it("monthly paid Pro: generic 'Pro active' + the ranking-local billing-portal button — NOT the dead getProLabel 'Manage' branch or yearly-upgrade copy (N1: unreachable given isPro renders via the separate paid-status branch)", () => {
    const me = { entitlements: { pro: true, paid: true, manual: false, proUntil: null } };
    renderLeaderboard({ lang, me, subscription: { status: "active", plan: "monthly" } });

    expect(screen.getByText(dict.proActive)).toBeInTheDocument();
    expect(screen.getByText(dict.weeklyRankingOpenBillingPortal)).toBeInTheDocument();
    expect(screen.getByText(dict.weeklyRankingBillingPortalHint)).toBeInTheDocument();
    // The dead branches this ticket's own review explicitly says to leave
    // alone: pricingMonthlyUpgradeHint/pricingCtaUpgradeToYearly only exist
    // inside the Free-CTA's unreachable isMonthly/isYearly paths.
    expect(screen.queryByText(dict.pricingCtaUpgradeToYearly)).not.toBeInTheDocument();
  });

  it("yearly paid Pro: same generic Pro status/action block as monthly — plan does not change the presentation", () => {
    const me = { entitlements: { pro: true, paid: true, manual: false, proUntil: null } };
    renderLeaderboard({ lang, me, subscription: { status: "active", plan: "yearly" } });

    expect(screen.getByText(dict.proActive)).toBeInTheDocument();
    expect(screen.getByText(dict.weeklyRankingOpenBillingPortal)).toBeInTheDocument();
  });

  it("pass-like paid Pro (subscription:null, paid:true): same truthful generic access statement and billing action — never presented as proof of a Paddle subscription/pass identity", () => {
    const me = { entitlements: { pro: true, paid: true, manual: false, proUntil: null } };
    renderLeaderboard({ lang, me, subscription: null });

    expect(screen.getByText(dict.proActive)).toBeInTheDocument();
    expect(screen.getByText(dict.weeklyRankingOpenBillingPortal)).toBeInTheDocument();
    expect(screen.getByText(dict.weeklyRankingBillingPortalHint)).toBeInTheDocument();
    // No invented "pass" label — this app's own code has no such classifier.
    expect(screen.queryByText(/pass/i)).not.toBeInTheDocument();
  });

  it("canceled Pro with a real supplied access-until date: existing access-until presentation retained, not reinterpreted as a renewal/cancellation date", () => {
    const me = { entitlements: { pro: true, paid: true, manual: false, proUntil: "2027-03-01T00:00:00Z" } };
    renderLeaderboard({ lang, me, subscription: { status: "canceled", plan: "monthly" }, proUntil: "2027-03-01T00:00:00Z" });

    expect(screen.getByText(dict.proActive)).toBeInTheDocument();
    expect(screen.getByText(dict.proUntil, { exact: false })).toBeInTheDocument();
    expect(screen.getByText(dict.weeklyRankingOpenBillingPortal)).toBeInTheDocument();
  });

  it("Free with stale subscription/proUntil metadata (not currently Pro): ordinary Free CTA shown, never a fabricated active-Pro state", () => {
    const me = { entitlements: { pro: false, paid: false, manual: false, proUntil: "2024-01-01T00:00:00Z" } };
    renderLeaderboard({ lang, me, subscription: { status: "canceled", plan: "monthly" }, proUntil: "2024-01-01T00:00:00Z" });

    expect(screen.getByText(dict.weeklyRankingUpgradeCta)).toBeInTheDocument();
    expect(screen.queryByText(dict.proActive)).not.toBeInTheDocument();
    expect(screen.queryByText(dict.weeklyRankingOpenBillingPortal)).not.toBeInTheDocument();
  });

  it("manual-only WITHOUT a manualUntil date: truthful temporary-access copy, no invented expiry date, no billing-portal action", () => {
    const me = { entitlements: { pro: true, paid: false, manual: true, manualUntil: null, proUntil: null } };
    const { onManageSubscription } = renderLeaderboard({ lang, me });

    expect(screen.getByText(dict.proActiveManual)).toBeInTheDocument();
    expect(screen.getByText(dict.proManualHint)).toBeInTheDocument();
    // No date text at all when manualUntil is absent — not a fabricated one.
    expect(screen.queryByText(dict.proManualUntil, { exact: false })).not.toBeInTheDocument();
    expect(screen.queryByText(dict.weeklyRankingOpenBillingPortal)).not.toBeInTheDocument();
    expect(onManageSubscription).not.toHaveBeenCalled();
  });

  it("anonymous Free: destination is login first (onUpgrade called, not a direct pricing navigation) — label still matches the actual first destination", () => {
    const { onUpgrade } = renderLeaderboard({ lang, me: null });
    fireEvent.click(screen.getByText(dict.weeklyRankingUpgradeCta));
    expect(onUpgrade).toHaveBeenCalledWith("weekly_ranking");
  });
});
