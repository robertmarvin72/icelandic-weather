import { Route, Routes, useNavigate } from "react-router-dom";
import { lazy, Suspense } from "react";

import About from "./pages/About";
import NotFound from "./pages/NotFound";
import Pricing from "./pages/Pricing";
import PricingInfo from "./pages/PricingInfo";
import PrivacyPage from "./pages/PrivacyPage";
import RefundPage from "./pages/RefundPage";
import Subscribe from "./pages/Subscribe";
import Success from "./pages/Success";
import TermsPage from "./pages/TermsPage";
import AdminDashboard from "./pages/AdminDashboard";

import { usePageRouteProps } from "./hooks/usePageRouteProps";
import { useMe } from "./hooks/useMe";
import { useToast } from "./hooks/useToast";
import Landing from "./pages/Landing";
import BlogIndex from "./pages/BlogIndex";
import BlogPostPage from "./pages/BlogPostPage";
import Brochure from "./pages/Brochure";
import CampaignLandingPage from "./pages/CampaignLandingPage";
import Welcome from "./pages/Welcome";
import DecisionQuizResearch from "./pages/DecisionQuizResearch";
import NorthernLightsLanding from "./pages/NorthernLightsLanding";
import ShareFallback from "./pages/ShareFallback";
import WinterRoute from "./pages/WinterRoute";

function PricingRoute() {
  const pageProps = usePageRouteProps();
  return <Pricing {...pageProps} />;
}

function SubscribeRoute() {
  const pageProps = usePageRouteProps();
  return <Subscribe {...pageProps} />;
}

function SuccessRoute() {
  const pageProps = usePageRouteProps();
  return <Success {...pageProps} />;
}

function TermsRoute() {
  const pageProps = usePageRouteProps();
  return <TermsPage {...pageProps} />;
}

function PrivacyRoute() {
  const pageProps = usePageRouteProps();
  return <PrivacyPage {...pageProps} />;
}

function RefundRoute() {
  const pageProps = usePageRouteProps();
  return <RefundPage {...pageProps} />;
}

function PricingInfoRoute() {
  const pageProps = usePageRouteProps();
  const navigate = useNavigate();
  const { me } = useMe();
  const { pushToast } = useToast();

  const { t } = pageProps;

  const startCheckout = async () => {
    if (!me?.user) {
      pushToast({
        type: "info",
        title: t("loginRequired"),
        message: t("pleaseLoginToContinue"),
      });
      navigate("/?upgrade=1");
      return;
    }

    if (me?.entitlements?.paid ?? me?.entitlements?.pro) {
      pushToast({
        type: "success",
        title: t("proActive"),
        message: t("alreadyPro"),
      });
      return;
    }

    navigate(`/pricing?email=${encodeURIComponent(me?.user?.email || "")}`);
  };

  return <PricingInfo {...pageProps} onUpgrade={startCheckout} />;
}

function LandingRoute() {
  const pageProps = usePageRouteProps();
  return <Landing {...pageProps} />;
}

const CAMPAIGN_CONFIGS = {
  avoidBadWeather: {
    headlineKey: "campaignAvoidBadWeatherHeadline",
    subheadlineKey: "campaignAvoidBadWeatherSubheadline",
    ctaKey: "campaignAvoidBadWeatherCta",
    metaTitle: "Avoid Bad Camping Weather in Iceland | Eltum Veðrið",
    metaDescription:
      "Compare nearby Iceland campsites and find calmer, drier camping conditions before you settle in.",
    canonicalPath: "/avoid-bad-weather",
  },
  caravanWeather: {
    headlineKey: "campaignCaravanWeatherHeadline",
    subheadlineKey: "campaignCaravanWeatherSubheadline",
    ctaKey: "campaignCaravanWeatherCta",
    metaTitle: "Caravan Weather Planning in Iceland | Eltum Veðrið",
    metaDescription:
      "Check wind, gusts, rain, and nearby campsite options before towing or parking your caravan in Iceland.",
    canonicalPath: "/caravan-weather",
  },
  campingWind: {
    headlineKey: "campaignCampingWindHeadline",
    subheadlineKey: "campaignCampingWindSubheadline",
    ctaKey: "campaignCampingWindCta",
    metaTitle: "Camping Wind Forecasts in Iceland | Eltum Veðrið",
    metaDescription:
      "Compare wind and gust conditions across nearby Iceland campsites before choosing where to stay.",
    canonicalPath: "/camping-wind",
  },
  weekendCamping: {
    headlineKey: "campaignWeekendCampingHeadline",
    subheadlineKey: "campaignWeekendCampingSubheadline",
    ctaKey: "campaignWeekendCampingCta",
    metaTitle: "Weekend Camping Weather in Iceland | Eltum Veðrið",
    metaDescription:
      "Plan a better weekend camping trip in Iceland by comparing nearby campsite weather conditions.",
    canonicalPath: "/weekend-camping",
  },
};

function CampaignRoute({ configKey }) {
  const { t, lang, theme } = usePageRouteProps();
  const config = CAMPAIGN_CONFIGS[configKey];
  return <CampaignLandingPage t={t} lang={lang} theme={theme} {...config} />;
}

function WelcomeRoute() {
  const pageProps = usePageRouteProps();
  return <Welcome {...pageProps} />;
}

// Ticket 417 (#417) Round 2 — only reached for an UNKNOWN path anywhere
// under /share/tjaldur (unknown version, unknown id, unsupported language,
// or the bare namespace root): every real, generated share URL is served
// as an actual static .html file before this route is ever considered
// (see docs/ai/tasks/ticket-417's cc-report for the filesystem-precedence
// verification). Scoped to `/share/tjaldur` — NOT hardcoded to a specific
// version segment (Ripley Round 1 finding: a v1-only pattern silently
// fell through to generic NotFound for any other version) — so unrelated
// routes/NotFound behavior stay untouched.
function ShareFallbackRoute() {
  const pageProps = usePageRouteProps();
  return <ShareFallback {...pageProps} />;
}

// Ticket #507 — originally a dev-only lazy import (D4), gated behind
// `import.meta.env.DEV` so the page/module was entirely absent from a
// production/preview build. Ticket #511 makes this a PUBLIC, unlisted
// route (owner-approved, see docs/ai/tasks/ticket-511/
// coordinate-publication-approval.md): the build now intentionally
// includes this page's client code (confirmed by the #511 cc-report's
// dist/ scan -- only server-side auth/cache/private-manifest/dev-plugin
// code stays excluded, never this UI). It stays a lazy, code-split chunk
// (same `lazy(() => import(...))` pattern as before) purely for bundle
// size, not for build exclusion -- and it is still reached only by a
// direct URL: no entry in any navigation/sitemap.
const FjallabakResearch = lazy(() => import("./pages/FjallabakResearch"));
function FjallabakResearchRoute() {
  return (
    <Suspense fallback={null}>
      <FjallabakResearch />
    </Suspense>
  );
}

function BlogRoute({ langOverride }) {
  const pageProps = usePageRouteProps();
  return <BlogIndex {...pageProps} lang={langOverride || pageProps.lang} />;
}

function BlogPostRoute({ langOverride }) {
  const pageProps = usePageRouteProps();
  return <BlogPostPage {...pageProps} lang={langOverride || pageProps.lang} />;
}

// HomeComponent is a real, actively-rendered JSX tag below (<HomeComponent />),
// injected from App.jsx (HomeComponent={IcelandCampingWeatherApp}) — a
// production routing contract, not test-only DI. Not a lint-disable: the
// PascalCase argsIgnorePattern in eslint.config.js covers it, same as any
// other component-reference parameter.
export default function AppRoutes({ HomeComponent }) {
  return (
    <Routes>
      <Route path="/" element={<HomeComponent />} />
      <Route path="/about" element={<HomeComponent page="about" />} />
      <Route path="/pricing" element={<PricingRoute />} />
      <Route path="/pricing-info" element={<PricingInfoRoute />} />
      <Route path="/subscribe" element={<SubscribeRoute />} />
      <Route path="/success" element={<SuccessRoute />} />
      <Route path="/terms" element={<TermsRoute />} />
      <Route path="/privacy" element={<PrivacyRoute />} />
      <Route path="/refund" element={<RefundRoute />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/iceland-camping-weather" element={<LandingRoute />} />
      <Route path="/avoid-bad-weather" element={<CampaignRoute configKey="avoidBadWeather" />} />
      <Route path="/caravan-weather" element={<CampaignRoute configKey="caravanWeather" />} />
      <Route path="/camping-wind" element={<CampaignRoute configKey="campingWind" />} />
      <Route path="/weekend-camping" element={<CampaignRoute configKey="weekendCamping" />} />
      <Route path="/blog" element={<BlogRoute />} />
      <Route path="/blog/:slug" element={<BlogPostRoute />} />
      <Route path="/en/blog" element={<BlogRoute langOverride="en" />} />
      <Route path="/en/blog/:slug" element={<BlogPostRoute langOverride="en" />} />
      <Route path="/en/northern-lights" element={<NorthernLightsLanding />} />
      {/* Ticket #510 -- renamed from /winter-route (Winter Route) to
          /route-weather (Ferðaveður / Route Weather). No redirect/alias
          from the old path -- it now falls through to NotFound, an
          accepted, owner-approved consequence (see cc-report.md). */}
      <Route path="/route-weather" element={<WinterRoute />} />
      <Route path="/share/tjaldur/*" element={<ShareFallbackRoute />} />
      <Route path="/brochure" element={<Brochure />} />
      <Route path="/welcome" element={<WelcomeRoute />} />
      {/* Unlisted research route (#395) — not in navigation/sitemap. */}
      <Route path="/research/decision-quiz" element={<DecisionQuizResearch />} />
      {/* Ticket #507/#511 — public, unlisted Fjallabak research comparison.
          Not in navigation/sitemap; direct URL + refresh only (see
          vercel.json for the route-specific X-Robots-Tag: noindex header,
          since this SPA rewrite would otherwise make the client-only
          <meta> tag an unreliable signal for crawlers that never render
          it). Talks only to the fixed, same-origin /api/fjallabak-research
          endpoint in production -- never a caller-supplied host/URL. */}
      <Route path="/research/fjallabak" element={<FjallabakResearchRoute />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
