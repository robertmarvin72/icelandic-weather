# AGENTS.md — Eltum Veðrið

## Owner directive — early-stage product, working MVP

This product is in its early stages. For EVERY task, deliver the minimum
working implementation that correctly provides what the owner requested.
This is a binding scope rule for implementation, prompts and reviews.

- Minimum means limited scope, not defective code, incomplete requested
  behavior, fabricated results or skipped essential correctness checks.
- Prefer existing code/services and the simplest complete user flow.
  Verify the requested behavior with focused tests or a real-world check.
- Do not add speculative abstractions, configurability, extra platforms,
  exhaustive hardening or commercial-release preparation by default.
- A review blocker must demonstrate why the requested MVP is incorrect,
  unsafe or unusable. Optional improvements are not blockers.
- If a correct MVP requires work beyond the agreed task, explain the
  concrete reason and ask the owner BEFORE doing that additional work.
- Once the requested behavior works and the relevant checks pass, stop.
  Protect the owner's time and paid token budget; do not create extra work.

Decision-first weather tool for campers, caravan owners and RV users in Iceland. Helps users decide whether to stay or move by comparing nearby campsite weather.

---

## Dev Setup

```bash
npm install
npx playwright install chromium
gh auth login  # required for issue lookup
```

---

## Architecture

```
icelandic-weather/
├── api/                  # Vercel serverless functions (Node.js)
│   └── _lib/             # Shared utilities (auth, Paddle)
├── src/
│   ├── components/       # React UI components
│   ├── config/           # Feature flags, pricing, hazards
│   ├── hooks/            # Custom React hooks
│   ├── i18n/             # EN/IS translations
│   ├── lib/              # Core logic (scoring, routing, caching)
│   ├── pages/            # Full-page route components
│   └── utils/            # Pure utility functions
├── server_data/          # Static JSON campsite data (free/pro tiers)
├── scripts/              # Data import scripts (OSM)
└── public/               # Static assets, PWA manifest
```

---

## Tech Stack

**Frontend:**

- React 19 + Vite 7
- Tailwind CSS v4 (dark mode via `.dark` class)
- React Router v7
- Leaflet + react-leaflet (lazy-loaded map)
- Framer Motion (animations)
- Sentry (error tracking)

**Backend:**

- Vercel Serverless Functions (Node.js)
- PostgreSQL via Neon (raw SQL with `postgres` npm package, no ORM)
- Paddle (payments + subscriptions)
- Open-Meteo API (weather data)

**Testing & Tooling:**

- Vitest + @testing-library/react
- ESLint (flat config) + Prettier
- Vercel PWA Plugin + Workbox

---

## Key Concepts

### Campsite Tiers

- `server_data/campsites.limited.json` — free tier sites
- `server_data/campsites.full.json` — all sites (Pro)
- `/api/campsites` returns the appropriate list based on session

### Weather Scoring (`src/lib/scoring.js`)

Each campsite gets a numeric score from: temperature, wind penalty, rain penalty, season weighting. Full score computation is tier-independent; `useLeaderboardScores` ranks all scored sites, but the Top-sites *display* is limited to 3 for Free / 5 for Pro (see `topSitesCount` in `src/config/features.js`).

### Wind Data — Display vs Scoring

Do not treat normalized `windMax`/`windGust` as raw weather quantities:
they can be time-weighted scoring inputs. Homepage table and Tjaldur use
the separate, validated raw daily maximum fields added after scoring;
Weather Finder uses its own raw-daily rows and completeness-gated display.
Never fall back from missing raw display data to a weighted value or calm.
See CLAUDE.md → "Wind Data — Display vs Scoring" for the canonical contract
and preserved recommendation/ranking boundaries (#461, #516–#518).

### Feature Gating (`src/config/features.js`)

Centralized free/pro feature definitions. `RequireFeature` component wraps gated UI. Pro features include wind direction, shelter index, advanced route planning, and campsite comparison (see `src/config/features.js` for the current full list, including Free/Pro limits such as Top-sites count and Weather Finder results; the separate free/pro campsite *list length* — "full campsite list" — is covered under "Campsite Tiers" above, not a `FEATURES` entry).

### Authentication

- Email-only login → `/api/login-email` creates user + session
- Session token (SHA256 hash) stored in `cc_session` cookie (30-day)
- Tables: `app_user`, `user_session`, `user_subscription`

### Payments (Paddle)

- `/api/checkout` creates Paddle transaction, returns checkout URL
- `/api/paddle-webhook` handles `transaction.completed`, `subscription.updated`, `customer.created`
- Webhook verified via HMAC-SHA256 (`api/_lib/paddle/verify.js`)

### Internationalization

- Languages: English (`en`) and Icelandic (`is`)
- Translations split across `src/i18n/translations*.js`
- `useT()` hook returns translation function

### Route Planner

- Pro feature — multi-day weather-based site relocation
- Core logic in `src/lib/relocationEngine.js` and `relocationService.js`
- Narrative generation in `routePlannerNarrative.js`

### Route Weather and Fjallabak Research

These are separate from the campsite relocation planner: `/route-weather`
is the public road-route weather page; `/research/fjallabak` is the public,
unlisted ten-point research comparison. The latter is not a snowmobile
route planner or a verified snow/access assessment. Both use the shared
IS/EN/site header conventions. See CLAUDE.md → "Route Weather" and
"Fjallabak Research" for routing/data/time boundaries and local setup.

### Weather Voice & Own Assessment

Weather Voice policy: see `CONDITION_VOICE_LEVELS` / `voiceLevelForCondition` in `src/lib/weatherVoiceRules.js` (#432). Safety-tier copy in `src/i18n/weatherVoice/safety.js` is separate from the joke library and must never be used as a punchline.

Own weather assessments must not read as official warnings (#436); see `src/components/HazardSourceNote.jsx` for the source distinction and official-source link.

### Free/Pro Gating — Forecast Data Rule

Never tier-clip shared forecast/scoring inputs (raw daily/hourly data, normalization, candidate selection) to differentiate Free/Pro — only gate how much/how often a feature is used, or lock the whole feature. Deliberately-scoped feature parameters (e.g. Route Planner's Free-preview radius/window) are an approved exception. Full rule: see CLAUDE.md → "Free/Pro Gating — Forecast Data Rule".

### Canonical Decision Tone

UI surfaces that present `stay` / `move` / `consider` must follow the canonical display tone, not the raw recommendation verdict. CTA copy must follow the same tone: `consider` must not claim a better site was definitively found. See CLAUDE.md → "Canonical Decision Tone" for the full rule.

### Homepage Canonical Decision Surface / InstantComparison

`HomeDecisionCard.jsx` is the single canonical stay/move/consider recommendation surface on the homepage (successor to the former separate `DecisionBanner` + `InstantComparison` banners). See CLAUDE.md → "Homepage Canonical Decision Surface" for the full rule.

The shared candidate-selection/radius logic both surfaces rely on:
- Candidates must be within the active `radiusKm` (default 50 km, see `InstantComparison.jsx`) — no fallback to distant sites
- Uses haversine distance calculation, not top5 leaderboard directly
- Shows stay-positive state when no qualifying nearby candidate exists
- Selection logic is `selectBestCandidate()` in `src/lib/comparisonUtils.js`, not inside `InstantComparison.jsx`
- Do NOT use top5[0] directly — it may be outside the active radius

`InstantComparison.jsx` itself is not rendered on the homepage — it is used standalone on `Brochure.jsx` (marketing demo) only.

### Analytics

- Analytics helper: `src/lib/analytics.js` (GA4 via react-ga4)
- Plausible has been fully removed — do not reintroduce
- Checkout source attribution: `src/lib/checkoutSource.js`
- Source persists via sessionStorage key: `"checkout_source"`
- `upgrade_source` (checkout attribution) is a separate semantic layer from analytics `ui_source` event-payload fields (Ticket #505 — renamed from `source` to avoid colliding with GA4's own built-in acquisition-dimension naming; the rename changed only the GA event-parameter key, never the checkout layer) — attribution-only, must never affect entitlement/price/plan.
- Core homepage funnel: `homepage_loaded`, `homepage_hero_cta_click`, `comparison_viewed`, `better_nearby_found`, `stay_recommended`, `move_recommended`
- Core monetization funnel: `pricing_page_viewed`, `subscription_cta_clicked`, `checkout_started`, `checkout_completed`

### Blog — Bilingual

- IS posts served at `/blog/:slug`
- EN posts served at `/en/blog/:slug`
- Both language rows share `translation_group_id`
- `language=NULL` treated as `"is"` via `coalesce(language,'is')`
- Generation creates IS + EN rows with shared UUID
- EN generation failure is graceful — IS row always saved
- UI labels must use translation keys — never hardcode Icelandic strings in blog template

---

## UX Guardrails

## Product scope — MVP by default

All tasks target a usable MVP, not a polished commercial package. Deliver
the smallest end-to-end behavior that satisfies the owner's request using
existing code and services. Do not add general-purpose frameworks,
configuration systems, exhaustive edge-case handling, extra platforms or
release paperwork unless required for that behavior or explicitly asked
for. Preserve essential correctness, privacy and safety; label real gaps
honestly instead of claiming unsupported behavior. Optional polish and
hardening stay optional and must not delay the requested MVP.
If a task appears to need work outside its agreed scope, explain why and
ask the owner before starting that work. Do not pursue adjacent tasks or
side projects automatically.

Prioritize:
- hero clarity
- nearby comparison
- recommendation confidence
- emotional clarity
- mobile readability

Avoid:
- dashboard-like layouts
- excessive controls above the fold
- cluttered first-screen experiences
- overly technical weather terminology

---

## Copy Tone

Prefer emotional and comfort-oriented wording over technical terminology.

Prefer:
- "Rólegra"
- "Þurrara"
- "Hlýrra"

Avoid:
- "Minni vindur"

Users care more about practical comfort and decision-making than raw weather metrics.

---

## Analytics Conventions

Analytics events should:
- use snake_case
- avoid PII
- include lightweight metadata only
- avoid duplicate firing caused by rerenders/effects

Core homepage funnel:
- `homepage_loaded`
- `homepage_hero_cta_click`
- `comparison_viewed`
- `better_nearby_found`
- `stay_recommended`
- `move_recommended`

---

## API Routes

Not necessarily exhaustive — see `api/` for the current handler list. `/api/admin` dispatches by `?action=`/body `action`; auth varies by action, split into rows below.

| Route                                    | Method | Auth                                  | Purpose                                                              |
| ----------------------------------------- | ------ | --------------------------------------- | ----------------------------------------------------------------------- |
| `/api/forecast`                          | GET    | —                                      | 7-day weather from Open-Meteo                                        |
| `/api/campsites`                         | GET    | session cookie                        | Site list (tier-filtered)                                            |
| `/api/login-email`                       | POST   | —                                      | Create/find user, issue session                                      |
| `/api/logout`                            | POST   | session cookie                        | Revoke session                                                       |
| `/api/me`                                | GET    | session cookie                        | Current user profile                                                 |
| `/api/checkout`                          | POST   | session cookie                        | Initiate Paddle payment                                              |
| `/api/billing-portal`                    | GET    | session cookie                        | Paddle customer portal link                                          |
| `/api/paddle-webhook`                    | POST   | signature                             | Payment event handler                                                |
| `/api/admin` (no/unrecognized `action`)  | GET    | admin email                           | Admin summary — users/pro/revenue (default GET branch)              |
| `/api/admin?action=listBlogPosts`        | GET    | admin email                           | Admin's own blog post list                                           |
| `/api/admin?action=getPublishedBlogPosts\|getPublishedBlogPostBySlug` | GET | public (admin-only with `&preview=draft`) | Published-blog reads                                                 |
| `/api/admin` (`generateDraft`/`createBlogPost`/`createBlogMedia`/`updateBlogPost`/`publishBlogPost`/`deleteBlogPost`) | POST | admin email | Blog admin writes |
| `/api/aurora-decision`                   | POST   | —                                      | Northern Lights visibility decision                                  |
| `/api/blog-meta`                         | GET    | —                                      | OG meta injection for blog posts                                     |
| `/api/blog-upload`                       | POST   | admin email                           | Blog media upload                                                    |
| `/api/cron/generate-blog-draft`          | —      | `Bearer CRON_SECRET` (handler does not check the inbound HTTP method; Vercel Cron's actual method is a platform fact, not verified here) | Weekly automated blog draft |
| `/api/cron/refresh-aurora`               | —      | `Bearer CRON_SECRET` (same method caveat as above) | Scheduled aurora cache refresh |

---

## Database Schema (Neon PostgreSQL)

```sql
app_user          -- id, email, tier, display_name, paddle_customer_id, created_at
user_session      -- id, user_id, token_hash, expires_at, revoked_at
user_subscription -- id, user_id, status, current_period_end, paddle_subscription_id, ...
blog_posts        -- id, slug, title, excerpt, content, meta_title, meta_description, cover_image, cta_hint, status, published_at, source_type, topic, cta_title, cta_text, cta_button, cta_target, nearby_highlights, nearby_attractions, created_at, updated_at
```

No ORM — all queries use tagged template literals via the `postgres` package.

---

## Environment Variables

Representative, not exhaustive — see `.env.example` for the full current list.

```bash
# Database (Neon) — application code reads POSTGRES_URL (every handler in
# api/ that touches the DB uses this name). DATABASE_URL/DATABASE_URL_UNPOOLED
# may still be platform-provisioned by the Neon/Vercel integration even
# though no handler reads them directly — this documents what the code
# consumes, not an instruction to remove any platform-side setting.
POSTGRES_URL=postgresql://...

# Open-Meteo host/key selection, production fail-closed behavior, and the
# VERCEL_ENV exposure caveat: see docs/open-meteo-auth.md (canonical; do
# not restate its operational status here)
OPEN_METEO_API_KEY=...

# Paddle
PADDLE_API_KEY=sk_...
PADDLE_ENV=production
PADDLE_WEBHOOK_SECRET=webhk_...
PADDLE_PRICE_ID_MONTHLY=pri_...
PADDLE_PRICE_ID_YEARLY=pri_...

# App
APP_URL=https://campcast.is
PAY_URL=https://pay.campcast.is
ADMIN_EMAILS=robert@...

# Sentry (frontend, must be prefixed VITE_)
VITE_SENTRY_DSN=https://...
VITE_SENTRY_TRACES_SAMPLE_RATE=0.05

# Google Analytics 4 (frontend, must be prefixed VITE_)
VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX

# OpenAI (blog generation)
OPENAI_API_KEY=sk-proj-...

# Multi-domain support
ALLOWED_ORIGINS=https://campcast.is,https://www.campcast.is,https://eltumvedrid.is,https://www.eltumvedrid.is

# Cron job
CRON_SECRET=...

# Blob storage (blog media uploads)
BLOB_READ_WRITE_TOKEN=...
```

---

## Development

```bash
npm install
npm run dev       # Vite only — see docs/open-meteo-auth.md for the dev-only /api/forecast proxy exception and what else needs to be running for other /api/* calls
npm test          # Vitest (watch mode)
npm run build     # Production build to dist/
npm run lint      # ESLint
```

Non-watch scripts also exist: `test:run`, `test:ci`, `test:coverage` (CI uses `test:coverage` after `lint`, Node 20).

Unit tests live alongside their modules as `*.test.js`/`*.test.jsx` files (e.g. `src/lib/scoring.test.js`). Test coverage is configured for `src/utils/**/*.js`.

Vite proxies `/api/forecast` → Open-Meteo and `/api/*` → Vercel dev server during development.

Deployment is via Vercel Git integration — push to `main` deploys automatically.

---

## Conventions

- Raw SQL only — no ORM, use `postgres` tagged templates
- Components in PascalCase, hooks prefixed with `use`
- Feature gating always through `RequireFeature` / `features.js`
- Translations always in `i18n/` — never hardcode text in components
- Before implementing: ask 'does the user have a UI entrypoint to reach this feature?'
- If a bug fix reveals an adjacent UX gap, report it. A small adjacent change (< 25 lines) may be included only if it is inside the approved task scope, and must be documented in the diff/report; otherwise stop and ask. A small adjacent change does not authorize work outside the approved scope.
- Cross-reference related issue numbers in commit messages when two fixes address the same root cause

---

## Gotchas

- Leaflet map is lazy-loaded — do not import directly
- Tailwind v4 dark mode requires `.dark` class on `<html>` — not `prefers-color-scheme`
- Webhook endpoint must be public (no session auth)
- `api/campsites.js` serves `server_data/campsites.limited.json` to Free and `server_data/campsites.full.json` to Pro. Do not import `server_data/*.json` directly into the frontend bundle; use the existing `/api/campsites` flow.
- When writing Playwright stubs, match the hook's response parsing contract — not the raw endpoint shape. Check the hook source before stubbing.
- For modal focus/scroll-lock work, see `src/components/RoutePlannerDetailsModal.jsx` (#440): lifecycle tied to actual rendered state, latest callback kept stable, cleanup/focus return, and genuinely outside-panel focus distinguished from unlisted native in-panel tab stops. This is a local example, not a mandated shared component; validate in a real browser because jsdom does not reproduce native scroll-container tab stops. The retained #440 evidence covers Chromium only; other engines and real devices remain unverified.

---

## Project Rules

- This project uses .jsx not .tsx — never create .tsx files. Existing exception: the legacy `.tsx`/`.ts` weather-icon files (`src/components/WeatherIcon.tsx`, `src/components/icons/weather/*.tsx`, `index.ts`, `src/utils/WeatherIconMapping.ts`) predate this rule and are not being migrated; this does not authorize creating new `.tsx`/`.ts` files.
- Never use TypeScript type annotations in any file — same existing exception as above.
- Never use explicit file extensions in imports. Existing exception: `api/**` and some test/script files use explicit `.js`/`.mjs` extensions because they run under plain Node ESM (`"type": "module"`), not Vite's bundler — this does not authorize adding extensions to `src/` component imports.
- Routes must be registered in AppRoutes.jsx when adding a new page
- A backend exists (`api/` serverless handlers, Postgres, Paddle, Open-Meteo proxy). Stay within the approved task scope: no unsolicited backend or architecture expansion, and no new dependencies without explicit owner approval.
- Follow existing file and component patterns before introducing anything new

---

## AI Collaboration Workflow

Cost and scope discipline: start with the smallest authorized, reversible
real-world check that can prove the user's requested outcome. Do not build
an implementation or review system before verifying the basic integration.
Keep validation proportional to actual impact. Separate demonstrated
blockers from optional hardening; optional improvements must not prevent
delivery or automatically create another prompt/review round. Before a
third review round for the same deliverable, stop the automatic loop and
give the owner a short account of what works, the concrete blocker, and
the simplest path to completion. More rounds require the owner's explicit
choice to continue that loop. Do not turn this checkpoint into another
review artifact. See docs/ai/README.md for the canonical rule.

Before acting on any "Ripley/Jonesy/Prompt approved/CC búinn"-style
instruction, read docs/ai/README.md and docs/ai/CURRENT.md first.
Follow the role-routing rule and this session's required CURRENT.md
transitions exactly as documented in docs/ai/README.md — that file is
canonical, this note is only a pointer. Do not infer workflow state
from chat history alone. Task file paths (e.g. `result-review.md`) are
always resolved from the `CURRENT.md` fields, relative to the repo
root — never guessed or asked for again once recorded there.

---

## Constraints

Execution discipline:

- For changes touching Free/Pro gating, scoring/recommendation, shared forecast data, entitlement, or checkout/payment plumbing: confirm current implementation/data-flow first (read-only) before writing code. Stop and get explicit approval if the audit shows the change would reach beyond the stated scope.
- A green existing test suite is not by itself proof of new behavior — add targeted tests for new branches/events/copy semantics.

Git workflow:

- Use descriptive commit messages referencing issue number
- Never run git push — the user always pushes manually
- Show changes as diffs only, I manage git myself
- Agents must not commit unless the owner explicitly authorizes it. See `docs/ai/README.md` for the canonical git and handoff workflow.
- For validation/baseline comparisons, use read-only Git inspection and scratch copies. Do not use `git stash`, reset, checkout/restore of existing files, or index/worktree mutations to temporarily revert the owner's work without explicit authorization.

Subagent git ops:

- This section grants no permission to delegate or perform git operations. The git defaults and explicit owner authorization in `docs/ai/README.md` apply to every agent.
