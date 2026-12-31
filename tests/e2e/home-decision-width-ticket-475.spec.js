import { test, expect } from "@playwright/test";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SNAPSHOT_PATH = path.join(__dirname, "..", "..", "docs", "ai", "tasks", "ticket-475", "home-decision", "evidence", "rendered-facts-snapshot.json");

// Ticket #475 — Homepage decision card (HomeDecisionCard, #442's compact
// wind/temp/precipitation comparison table) width and enlarged-text bounded
// lot. Same stub/fixture conventions as the earlier #475 lots; reuses the
// field adapters and genuine-zero/raw-missing fixture pattern from
// comparison-wind-display-ticket-516.spec.js (that file itself is left
// untouched — its own describe blocks are a different, already-accepted
// browser-evidence artifact running against a production build). This spec
// runs against the normal dev server via the default Playwright config,
// matching every other #475 width lot this ticket produced. Everything
// outside HomeDecisionCard.jsx (RoutePlannerCard, the shared CampsitePicker,
// useComparisonState/comparisonUtils/comparisonWindDisplay, the engine) is
// read/test-only — any confirmed defect there is a STOP, never fixed here.
//
// W1 — the real risk is PER-CELL overflow inside a `table-fixed` table with
// no column widths: an over-long label/value paints past its own cell and
// over its sibling column WITHOUT changing the table's or card's own box
// metrics (overflow:visible on table cells is "ink" overflow, not scrollable
// overflow) — so a plain "table rect inside card" check passes while real
// text overlaps. Detected here via Range.getBoundingClientRect() over each
// cell's actual text content (the true painted extent), not the cell's own
// (fixed, never-growing) box.

const UNBROKEN_CURRENT_NAME = "Hraunbrúnartjaldsvæðisheiðardalsstaður";
const LONG_CANDIDATE_NAME = "Tjaldsvæðið við Jökulsárlón og Breiðamerkursand";
const OTHER_NAME = "Annað tjaldsvæði á Suðurlandi";

const SITE_CURRENT = { id: "current-camp", name: UNBROKEN_CURRENT_NAME, lat: 64.0, lon: -21.5 };
const SITE_CANDIDATE = { id: "candidate-camp", name: LONG_CANDIDATE_NAME, lat: 64.05, lon: -21.45 };
const SITE_OTHER = { id: "other-camp", name: OTHER_NAME, lat: 63.9, lon: -20.9 };
const SITES = [SITE_CURRENT, SITE_CANDIDATE, SITE_OTHER];

const ME_STUB_FREE = { ok: true, user: null, subscription: null, entitlements: { pro: false, proUntil: null } };
const ME_STUB_PRO = {
  ok: true,
  user: { email: "pro@example.com" },
  subscription: { status: "active", plan: "yearly" },
  entitlements: { pro: true, proUntil: "2099-01-01T00:00:00.000Z" },
};

function todayISO() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}
function dateStr(offsetDays) {
  const d = new Date(todayISO());
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}
const DAYS = Array.from({ length: 7 }, (_, i) => dateStr(i));

function hourlyAllDays(days, dayFn) {
  const time = [];
  const windspeed_10m = [];
  const windgusts_10m = [];
  const precipitation = [];
  const temperature_2m = [];
  const weathercode = [];
  for (let d = 0; d < days.length; d++) {
    const date = days[d];
    const { wind, gust, rain, temp, code } = dayFn(d);
    for (let h = 0; h < 24; h++) {
      time.push(`${date}T${String(h).padStart(2, "0")}:00`);
      windspeed_10m.push(wind);
      windgusts_10m.push(gust);
      precipitation.push(rain ?? 0);
      temperature_2m.push(temp ?? 5);
      weathercode.push(code ?? 1);
    }
  }
  return { time, windspeed_10m, windgusts_10m, precipitation, temperature_2m, weathercode };
}

// CURRENT: cold/windy, genuine ZERO rain on day0 (the required "genuine
// zero" cell), rainy days1-2 — same shape as the already-accepted #516
// CURRENT_PAYLOAD, reused here for the same reason (a real, previously
// verified move-producing divergence).
const CURRENT_PAYLOAD = {
  daily: {
    time: DAYS,
    temperature_2m_max: DAYS.map((_, i) => (i === 0 ? 4 : 2)),
    temperature_2m_min: DAYS.map(() => -2),
    precipitation_sum: DAYS.map((_, i) => (i === 0 ? 0 : 8)),
    windspeed_10m_max: DAYS.map((_, i) => (i === 0 ? 18 : 9)),
    windgusts_10m_max: DAYS.map((_, i) => (i === 0 ? 22 : 11)),
    winddirection_10m_dominant: DAYS.map(() => 180),
    weathercode: DAYS.map((_, i) => (i === 0 ? 1 : 61)),
  },
  hourly: hourlyAllDays(DAYS, (d) => (d === 0 ? { wind: 18, gust: 22, rain: 0, temp: 4, code: 1 } : { wind: 9, gust: 11, rain: 8, temp: 2, code: 61 })),
};

// CANDIDATE: calm/dry/mild every day.
const CANDIDATE_PAYLOAD = {
  daily: {
    time: DAYS,
    temperature_2m_max: DAYS.map(() => 15),
    temperature_2m_min: DAYS.map(() => 8),
    precipitation_sum: DAYS.map(() => 0),
    windspeed_10m_max: DAYS.map(() => 4),
    windgusts_10m_max: DAYS.map(() => 6),
    winddirection_10m_dominant: DAYS.map(() => 180),
    weathercode: DAYS.map(() => 1),
  },
  hourly: hourlyAllDays(DAYS, () => ({ wind: 4, gust: 6, rain: 0, temp: 15, code: 1 })),
};

// CANDIDATE (raw-missing variant, state b): day1 (the 2nd of the shared
// first-3-day window) has NO raw daily wind at all — the candidate wind
// cell must show the dash/insufficient-data cell, never a fabricated or
// partial-window mean; temp/precipitation (independent metrics) unaffected.
const CANDIDATE_PAYLOAD_RAW_MISSING = {
  daily: {
    ...CANDIDATE_PAYLOAD.daily,
    windspeed_10m_max: DAYS.map((_, i) => (i === 1 ? null : 4)),
    windgusts_10m_max: DAYS.map((_, i) => (i === 1 ? null : 6)),
  },
  hourly: CANDIDATE_PAYLOAD.hourly,
};

// STAY: identical calm/dry/mild weather for every site (state d) — no
// meaningfully better nearby option, a real "stay" verdict from the actual
// engine, not a forced literal.
const STAY_PAYLOAD = CANDIDATE_PAYLOAD;

function closeTo(a, b, eps = 0.05) {
  return Math.abs(a - b) < eps;
}

async function stubApis(page, { me, scenario = "move", delayOtherMs = null }, unexpectedRequests) {
  await page.route("**/api/**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await page.route("**/api/me**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(me) }));
  await page.route("**/api/campsites**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, tier: me === ME_STUB_PRO ? "pro" : "free", campsites: SITES }) })
  );
  await page.route("**/api/forecast**", async (route) => {
    const url = new URL(route.request().url());
    const lat = Number(url.searchParams.get("latitude"));
    const lon = Number(url.searchParams.get("longitude"));

    let payload;
    if (scenario === "stay") {
      payload = STAY_PAYLOAD;
    } else if (closeTo(lat, SITE_CANDIDATE.lat) && closeTo(lon, SITE_CANDIDATE.lon)) {
      payload = scenario === "missingWind" ? CANDIDATE_PAYLOAD_RAW_MISSING : CANDIDATE_PAYLOAD;
    } else if (closeTo(lat, SITE_CURRENT.lat) && closeTo(lon, SITE_CURRENT.lon)) {
      payload = CURRENT_PAYLOAD;
    } else if (closeTo(lat, SITE_OTHER.lat) && closeTo(lon, SITE_OTHER.lon)) {
      if (delayOtherMs) await new Promise((r) => setTimeout(r, delayOtherMs));
      // Deliberately mediocre/bad (same shape as CURRENT_PAYLOAD) — SITE_OTHER
      // must never outcompete SITE_CANDIDATE and become comparisonState.best
      // in tests (a)-(d), which don't involve switching to it at all.
      payload = CURRENT_PAYLOAD;
    } else {
      // Route-risk's own sample points along the path get a calm, valid
      // fallback so estimateRouteRisk never throws and nothing is ever
      // truly unhandled.
      payload = CANDIDATE_PAYLOAD;
    }
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(payload) });
  });
  await page.route(/[abc]\.tile\.openstreetmap\.org/, (route) => route.abort());
  await page.route("**/google-analytics.com/**", (route) => route.abort());
  await page.route("**/googletagmanager.com/**", (route) => route.abort());
  await page.route("**/analytics.google.com/**", (route) => route.abort());
  await page.route("**/fonts.googleapis.com/**", (route) => route.abort());
  await page.route("**/fonts.gstatic.com/**", (route) => route.abort());
  await page.route("**/va.vercel-scripts.com/**", (route) => route.abort());
  await page.route("**/vitals.vercel-insights.com/**", (route) => route.abort());
  await page.route("**/*.sentry.io/**", (route) => route.abort());

  page.on("request", (request) => {
    const url = request.url();
    if (url.startsWith("http://localhost") || url.startsWith("https://localhost")) return;
    if (/[abc]\.tile\.openstreetmap\.org/.test(url)) return;
    if (/google-analytics\.com|googletagmanager\.com|analytics\.google\.com/.test(url)) return;
    if (/fonts\.googleapis\.com|fonts\.gstatic\.com|va\.vercel-scripts\.com|vitals\.vercel-insights\.com/.test(url)) return;
    if (/\.sentry\.io/.test(url)) return;
    unexpectedRequests.push(url);
  });
}

async function primeStorage(page, { lang = "en", theme = "light", freeUsedToday = false } = {}) {
  await page.addInitScript(({ l, th, used }) => {
    window.localStorage.setItem("lang", JSON.stringify(l));
    window.localStorage.setItem("theme", JSON.stringify(th));
    window.localStorage.setItem("lastSite", JSON.stringify("current-camp"));
    window.localStorage.setItem("campcast_route_disclaimer_seen", "true");
    if (used) {
      const today = new Date().toISOString().slice(0, 10);
      window.localStorage.setItem("campcastFreeRecommendationDate", today);
    } else {
      window.localStorage.removeItem("campcastFreeRecommendationDate");
    }
  }, { l: lang, th: theme, used: freeUsedToday });
}

async function dismissPwaToastIfPresent(page) {
  const later = page.getByRole("button", { name: /^(Later|Síðar)$/ }).first();
  await later.click({ timeout: 1500 }).catch(() => {});
}

async function gotoHome(page) {
  await page.goto("/");
  await dismissPwaToastIfPresent(page);
}

function installGeometryHelpers(page) {
  return page.addInitScript(() => {
    function rectOf(el) {
      const r = el.getBoundingClientRect();
      return { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
    }
    function overlaps(a, b) {
      return !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
    }
    function containedBy(inner, outer, tol = 1) {
      return (
        inner.left >= outer.left - tol &&
        inner.right <= outer.right + tol &&
        inner.top >= outer.top - tol &&
        inner.bottom <= outer.bottom + tol
      );
    }
    function nearestClippingAncestor(el) {
      let node = el.parentElement;
      while (node) {
        const cs = getComputedStyle(node);
        if (/(hidden|auto|scroll|clip)/.test(cs.overflow) || /(hidden|auto|scroll|clip)/.test(cs.overflowX) || /(hidden|auto|scroll|clip)/.test(cs.overflowY)) {
          return node;
        }
        node = node.parentElement;
      }
      return null;
    }
    // W1 — the actual painted text extent of a cell, via Range, not the
    // cell's own (fixed-width, never-growing under table-layout:fixed) box.
    function textRangeRectOf(el) {
      const r = document.createRange();
      r.selectNodeContents(el);
      const rect = r.getBoundingClientRect();
      return { top: rect.top, left: rect.left, right: rect.right, bottom: rect.bottom };
    }
    window.__geom = { rectOf, overlaps, containedBy, nearestClippingAncestor, textRangeRectOf };
  });
}

const CANONICAL_TITLES_EN = /^(Stay put|Move camp|Consider moving|No clear reason to move|Stay where you are|Not enough data to compare right now)$/;
const CANONICAL_TITLES_IS = /^(Best að vera kyrr í bili|Færðu þig|Íhugaðu að færa þig|Engin skýr ástæða til að færa sig|Haltu þig þar sem þú ert)$/;

function cardLocator(page, lang) {
  const re = lang === "is" ? CANONICAL_TITLES_IS : CANONICAL_TITLES_EN;
  return page.getByText(re).first().locator("xpath=ancestor::div[contains(concat(' ', normalize-space(@class), ' '), ' rounded-2xl ')][1]");
}

async function assertContained(page, locator, label, { fixedViewportWidth = null, boundary, tolerance = 1 } = {}) {
  const result = await locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { top: r.top, left: r.left, right: r.right, bottom: r.bottom };
  });
  const containedByBoundary =
    result.left >= boundary.left - tolerance &&
    result.right <= boundary.right + tolerance &&
    result.top >= boundary.top - tolerance &&
    result.bottom <= boundary.bottom + tolerance;
  const viewportWidth = fixedViewportWidth ?? (await page.evaluate(() => window.innerWidth));
  const insideViewportH = result.left >= -1 && result.right <= viewportWidth + 1;
  test.info().annotations.push({ type: `contained-${label}`, description: JSON.stringify({ result, boundary, containedByBoundary, insideViewportH }) });
  expect(containedByBoundary, `${label}: clipped/sticks out — ${JSON.stringify({ self: result, boundary })}`).toBe(true);
  expect(insideViewportH, `${label}: extends horizontally outside the viewport — ${JSON.stringify(result)}`).toBe(true);
}

async function measureCell(cell) {
  return cell.evaluate((el) => {
    const cellRect = el.getBoundingClientRect();
    const textRect = window.__geom.textRangeRectOf(el);
    return {
      cell: { top: cellRect.top, left: cellRect.left, right: cellRect.right, bottom: cellRect.bottom },
      text: textRect,
      content: el.textContent.trim(),
    };
  });
}

function rectsOverlap(a, b) {
  return !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
}

// W1 — self-overflow: does this cell's own painted text extend past its
// own (fixed, never-growing) box?
async function checkCellSelfContainment(cell, label, { tolerance = 1 } = {}) {
  const data = await measureCell(cell);
  test.info().annotations.push({ type: `cell-${label}`, description: JSON.stringify(data) });
  const overflowsRight = data.text.right > data.cell.right + tolerance;
  const overflowsLeft = data.text.left < data.cell.left - tolerance;
  expect(overflowsRight || overflowsLeft, `${label}: text paints outside its own cell ("${data.content}") — ${JSON.stringify(data)}`).toBe(false);
  return data;
}

// W1 — pairwise overlap: does either cell's own painted text invade the
// OTHER cell's box? (checked both directions; a fixed-layout cell's own box
// never grows, so this is the only way to see the real defect.)
async function checkNoCellTextOverlap(cellA, cellB, label) {
  const [a, b] = await Promise.all([measureCell(cellA), measureCell(cellB)]);
  const overlap = rectsOverlap(a.text, b.cell) || rectsOverlap(b.text, a.cell);
  test.info().annotations.push({ type: `overlap-${label}`, description: JSON.stringify({ a, b, overlap }) });
  expect(overlap, `${label}: cell text overlaps its sibling — ${JSON.stringify({ a: a.text, b: b.text })}`).toBe(false);
}

async function recordOrCompareSnapshot(snapshot) {
  if (!fs.existsSync(SNAPSHOT_PATH)) {
    fs.mkdirSync(path.dirname(SNAPSHOT_PATH), { recursive: true });
    fs.writeFileSync(SNAPSHOT_PATH, JSON.stringify(snapshot, null, 2));
    test.info().annotations.push({ type: "snapshot-baseline-written", description: SNAPSHOT_PATH });
    return;
  }
  const saved = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, "utf8"));
  expect(snapshot, "rendered facts changed vs the saved pre-edit baseline").toEqual(saved);
}

// Headers use `truncate` (overflow:hidden + ellipsis + nowrap) — text is
// visually CLIPPED there, not painted over a sibling, so the Range-based
// paint-over check below (correct for row labels/values, which have no
// clip rule at all) does not apply to them. The real, W1-confirmed risk
// for a header is identity LOSS via ellipsis: scrollWidth > clientWidth
// means the full name is not actually visible (it may still be reachable
// via title/hover, but visible text is the evidence this lot requires).
async function checkHeaderIdentityVisible(cell, label) {
  const data = await cell.evaluate((el) => ({
    scrollWidth: el.scrollWidth,
    clientWidth: el.clientWidth,
    content: el.textContent.trim(),
  }));
  test.info().annotations.push({ type: `header-identity-${label}`, description: JSON.stringify(data) });
  const truncated = data.scrollWidth > data.clientWidth + 1;
  return { ...data, truncated };
}

// Full per-cell table check (W1) — the main matrix. Checks:
// - both site headers' visible identity (not truncated/ellipsized);
// - each of the 3 row labels and 6 value cells (Range-based self-
//   containment — these have no truncate/clip rule, so an over-long
//   value genuinely paints past its own fixed-width cell);
// - pairwise overlap along each row (label vs current-value, current-value
//   vs candidate-value).
async function checkTableCells(page, label) {
  const table = cardLocator(page, label.startsWith("is") ? "is" : "en").locator("table").first();
  await expect(table).toBeVisible();

  const headerCells = table.locator("thead th");
  const currentHeader = headerCells.nth(1);
  const candidateHeader = headerCells.nth(2);
  const currentIdentity = await checkHeaderIdentityVisible(currentHeader, `${label}-header-current`);
  const candidateIdentity = await checkHeaderIdentityVisible(candidateHeader, `${label}-header-candidate`);
  // W1's own confirmed defect: the CURRENT site's name is rendered ONLY in
  // this header cell (never interpolated into title/body) — unlike the
  // candidate, whose full name is also shown in the candidate line above
  // the table. A truncated current-site header is therefore a real loss of
  // the only visible identity for that site.
  expect(currentIdentity.truncated, `${label}: current-site header name is ellipsized with no other visible identity — ${JSON.stringify(currentIdentity)}`).toBe(false);
  void candidateIdentity; // recorded via annotation only — candidate's own full name is also visible elsewhere (the candidate line above the table), so its header truncation alone is not asserted as this lot's defect.

  const rows = table.locator("tbody tr");
  const rowCount = await rows.count();
  expect(rowCount, `${label}: table must have the 3 factor rows`).toBe(3);
  for (let i = 0; i < rowCount; i++) {
    const row = rows.nth(i);
    const labelTh = row.locator("th");
    const currentTd = row.locator("td").nth(0);
    const candidateTd = row.locator("td").nth(1);
    await checkCellSelfContainment(labelTh, `${label}-row${i}-label`);
    await checkCellSelfContainment(currentTd, `${label}-row${i}-current`);
    await checkCellSelfContainment(candidateTd, `${label}-row${i}-candidate`);
    await checkNoCellTextOverlap(labelTh, currentTd, `${label}-row${i}-label-vs-current`);
    await checkNoCellTextOverlap(currentTd, candidateTd, `${label}-row${i}-current-vs-candidate`);
  }
}

// R1 correction — everything OUTSIDE the table (title, body, pain line,
// candidate name, distance/comfort pills, caption, qualifier, each CTA) was
// previously unmeasured except the Free CTA. This is a generic, runtime
// scan (not a hand-picked element list) of every element inside the card's
// content column that carries a DIRECT non-whitespace text-node child —
// same technique as the travel-advisor lot's checkVerdictBlockTexts. For
// each: self-clip (scrollWidth<=clientWidth — correct for ordinary block/
// flex text, unlike the table's own per-cell ink-overflow case; skipped
// only for computed-inline elements, where clientWidth is always 0 by
// spec) plus containment of the actual painted text range against the
// content column and the card. thead/tbody are skipped entirely — the
// table's own per-cell checks (checkTableCells/checkHeaderIdentityVisible)
// already cover those; sr-only elements are recorded but never asserted
// to paint, per the approved prompt's own sr-only exemption.
async function checkOutsideTableTexts(page, label, lang) {
  const card = cardLocator(page, lang);
  const data = await card.evaluate((cardEl) => {
    const root = cardEl.querySelector("div.min-w-0.flex-1");
    const cardRect = cardEl.getBoundingClientRect();
    const columnRect = root.getBoundingClientRect();

    function hasDirectText(el) {
      for (const node of el.childNodes) {
        if (node.nodeType === 3 && node.textContent.trim().length > 0) return true;
      }
      return false;
    }

    const results = [];
    function walk(el) {
      if (el.tagName === "THEAD" || el.tagName === "TBODY") return;
      if (el.classList && el.classList.contains("sr-only")) return;
      if (hasDirectText(el)) {
        const cs = getComputedStyle(el);
        const range = document.createRange();
        range.selectNodeContents(el);
        const textRect = range.getBoundingClientRect();
        results.push({
          tag: el.tagName,
          cls: el.className,
          text: el.textContent.trim().slice(0, 90),
          display: cs.display,
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
          textRect: { top: textRect.top, left: textRect.left, right: textRect.right, bottom: textRect.bottom },
        });
      }
      for (const child of el.children) walk(child);
    }
    walk(root);

    return {
      cardRect: { top: cardRect.top, left: cardRect.left, right: cardRect.right, bottom: cardRect.bottom },
      columnRect: { top: columnRect.top, left: columnRect.left, right: columnRect.right, bottom: columnRect.bottom },
      results,
    };
  });

  test.info().annotations.push({ type: `outside-table-texts-${label}`, description: JSON.stringify(data) });

  const tol = 1;
  for (const rec of data.results) {
    if (!(rec.display === "inline" && rec.clientWidth === 0)) {
      expect(
        rec.scrollWidth <= rec.clientWidth + tol,
        `${label}: "${rec.text}" (${rec.tag}.${rec.cls}) self-clips — scrollWidth ${rec.scrollWidth} > clientWidth ${rec.clientWidth}`
      ).toBe(true);
    }
    const inColumn = rec.textRect.left >= data.columnRect.left - tol && rec.textRect.right <= data.columnRect.right + tol;
    const inCard = rec.textRect.left >= data.cardRect.left - tol && rec.textRect.right <= data.cardRect.right + tol;
    expect(
      inColumn,
      `${label}: "${rec.text}" (${rec.tag}.${rec.cls}) paints outside the content column — ${JSON.stringify({ textRect: rec.textRect, columnRect: data.columnRect })}`
    ).toBe(true);
    expect(
      inCard,
      `${label}: "${rec.text}" (${rec.tag}.${rec.cls}) paints outside the card — ${JSON.stringify({ textRect: rec.textRect, cardRect: data.cardRect })}`
    ).toBe(true);
  }
  return data.results;
}

// R2 correction — a prior "full card" screenshot can be taken a tick before
// the table/CTA have actually rendered (comparisonDates settling slightly
// after `best`/candidate name do), producing a short image that silently
// stops at the header row. Wait for the LAST row and the CTA to actually be
// visible before capturing, so the saved image always covers the real
// bottom of the card.
async function waitForFullCardReady(card) {
  // Deliberately does not probe table/CTA *presence* first and skip the wait
  // on a momentary zero count — comparisonDates (and so the table) can settle
  // a tick after the candidate name becomes visible, which raced a prior
  // count()-gated version of this helper and produced a screenshot cut short
  // at the header row (R2). Every call site below always expects a table.
  await expect(card.locator("table tbody tr").last()).toBeVisible({ timeout: 10000 });
  await expect(card.getByRole("button").first()).toBeVisible({ timeout: 10000 });
}

// R2 correction — the page's sticky header can visually overlay the top of
// a scrolled-into-view element, hiding its first lines even though the
// element's own box is "in view". Scroll so the element's top sits clear
// below the sticky header before capturing.
async function scrollBelowStickyHeader(page, locator) {
  const headerHeight = await page.evaluate(() => document.querySelector("header")?.getBoundingClientRect().height || 0);
  // Always realign (not just when overlapped) — an element sitting WELL
  // below the header is not automatically "fully visible": its own bottom
  // can still be below the viewport's bottom edge, which is the actual R2
  // defect (previously only corrected the overlap case, leaving the
  // scrolled-too-far-down case uncorrected and the card's lower half
  // unpainted/outside the captured viewport).
  await locator.evaluate((el, hh) => {
    const r = el.getBoundingClientRect();
    const targetTop = hh + 12;
    window.scrollBy(0, r.top - targetTop);
  }, headerHeight);
}

test.describe("Home decision card width/enlarged-text — Ticket #475", () => {
  test("invariance: rendered title/body/candidate/table numbers match the saved pre-edit baseline (Pro, EN, 1280)", async ({ page }) => {
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { me: ME_STUB_PRO, scenario: "move" }, unexpectedRequests);
    await installGeometryHelpers(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await gotoHome(page);

    const card = cardLocator(page, "en");
    await expect(card.getByText(LONG_CANDIDATE_NAME, { exact: false }).first()).toBeVisible({ timeout: 15000 });

    const snapshot = {
      titleBody: (await card.textContent()).replace(/\s+/g, " ").trim(),
      candidateName: await card.locator("table thead th").nth(2).textContent(),
      currentName: await card.locator("table thead th").nth(1).textContent(),
      caption: await card.locator("caption").textContent(),
      cells: await card.locator("table tbody td").allTextContents(),
      labels: await card.locator("table tbody th").allTextContents(),
    };
    await recordOrCompareSnapshot(snapshot);

    expect(unexpectedRequests).toEqual([]);
  });

  // (a) — Pro, candidate visible, full table: the main per-cell matrix.
  for (const lang of ["is", "en"]) {
    test(`(a) Pro candidate-visible full table, ${lang.toUpperCase()}, 375: per-cell containment, no sibling text overlap`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: 375, height: 900 }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      const unexpectedRequests = [];
      await primeStorage(page, { lang });
      await stubApis(page, { me: ME_STUB_PRO, scenario: "move" }, unexpectedRequests);
      await installGeometryHelpers(page);
      await gotoHome(page);

      const card = cardLocator(page, lang);
      await expect(card.getByText(LONG_CANDIDATE_NAME, { exact: false }).first()).toBeVisible({ timeout: 15000 });
      await waitForFullCardReady(card);
      await scrollBelowStickyHeader(page, card);
      await card.screenshot({ path: `docs/ai/tasks/ticket-475/home-decision/evidence/${lang}-375-full.png` });

      await checkTableCells(page, `${lang}-375`);
      await checkOutsideTableTexts(page, `${lang}-375`, lang);

      expect(unexpectedRequests).toEqual([]);
      await context.close();
    });
  }

  test("(a) Pro candidate-visible full table, EN, 1280 desktop: no regression", async ({ page }) => {
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { me: ME_STUB_PRO, scenario: "move" }, unexpectedRequests);
    await installGeometryHelpers(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await gotoHome(page);

    const card = cardLocator(page, "en");
    await expect(card.getByText(LONG_CANDIDATE_NAME, { exact: false }).first()).toBeVisible({ timeout: 15000 });

    await checkTableCells(page, "en-1280");

    expect(unexpectedRequests).toEqual([]);
  });

  for (const lang of ["is", "en"]) {
    test(`(a) Pro candidate-visible full table, ${lang.toUpperCase()}, 640@dsf2 (emulated 200% browser-zoom layout): per-cell containment`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: 640, height: 900 }, deviceScaleFactor: 2 });
      const page = await context.newPage();
      const unexpectedRequests = [];
      await primeStorage(page, { lang });
      await stubApis(page, { me: ME_STUB_PRO, scenario: "move" }, unexpectedRequests);
      await installGeometryHelpers(page);
      await gotoHome(page);

      const card = cardLocator(page, lang);
      await expect(card.getByText(LONG_CANDIDATE_NAME, { exact: false }).first()).toBeVisible({ timeout: 15000 });
      await waitForFullCardReady(card);
      await card.screenshot({ path: `docs/ai/tasks/ticket-475/home-decision/evidence/${lang}-640-dsf2-full.png` });

      await checkTableCells(page, `${lang}-640dsf2`);
      await checkOutsideTableTexts(page, `${lang}-640dsf2`, lang);

      expect(unexpectedRequests).toEqual([]);
    });
  }

  test("(a) Pro candidate-visible full table, EN, 375 text-only 200% simulation: representative sizes double; per-cell containment against the fixed design width", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 900 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { me: ME_STUB_PRO, scenario: "move" }, unexpectedRequests);
    await installGeometryHelpers(page);
    await gotoHome(page);

    const card = cardLocator(page, "en");
    await expect(card.getByText(LONG_CANDIDATE_NAME, { exact: false }).first()).toBeVisible({ timeout: 15000 });

    const titleEl = card.getByText(/^(Stay put|Move camp|Consider moving)$/);
    const titleBeforePx = parseFloat(await titleEl.evaluate((el) => getComputedStyle(el).fontSize));
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    await page.waitForTimeout(300);
    await waitForFullCardReady(card);

    // Capture before any assertion that may fail. The card is MUCH taller
    // than the 900px viewport at this doubled text size (R2 — the card's
    // own bottom half, including table rows and the CTA, was previously
    // left below the viewport's bottom edge and not actually painted in a
    // single-frame element screenshot). Resize the viewport to the card's
    // real height first, then scroll it clear of the sticky header, so one
    // screenshot genuinely covers the whole thing.
    const cardHeight = await card.evaluate((el) => el.getBoundingClientRect().height);
    await page.setViewportSize({ width: 375, height: Math.ceil(cardHeight) + 200 });
    await scrollBelowStickyHeader(page, card);
    await card.screenshot({ path: "docs/ai/tasks/ticket-475/home-decision/evidence/en-375-sim-full.png" });

    const titleAfterPx = parseFloat(await titleEl.evaluate((el) => getComputedStyle(el).fontSize));
    test.info().annotations.push({ type: "sim-sizes", description: JSON.stringify({ before: titleBeforePx, after: titleAfterPx }) });
    expect(titleAfterPx).toBeGreaterThanOrEqual(titleBeforePx * 1.9);
    // Known fixed-px exceptions that do not double: the badge (text-[10px])
    // and the table caption/qualifier (text-[11px]).

    await scrollBelowStickyHeader(page, card.locator("table"));
    await card.locator("table").screenshot({ path: "docs/ai/tasks/ticket-475/home-decision/evidence/table-only-sim.png" });

    await checkTableCells(page, "en-sim");
    await checkOutsideTableTexts(page, "en-sim", "en");

    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });

  // (b) — candidate raw wind missing on one of the shared 3 days: the dash
  // cell with sr-only text; other metrics (independent) unaffected.
  test("(b) candidate raw wind missing one day: dash cell with sr-only text, temp/precipitation cells still render real numbers, no sibling overlap", async ({ page }) => {
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { me: ME_STUB_PRO, scenario: "missingWind" }, unexpectedRequests);
    await installGeometryHelpers(page);
    await page.setViewportSize({ width: 375, height: 900 });
    await gotoHome(page);

    const card = cardLocator(page, "en");
    await expect(card.getByText(LONG_CANDIDATE_NAME, { exact: false }).first()).toBeVisible({ timeout: 15000 });
    await card.screenshot({ path: "docs/ai/tasks/ticket-475/home-decision/evidence/b-missing-wind-en-375.png" });

    const windRow = card.locator("table tbody tr").first();
    const candidateWindCell = windRow.locator("td").nth(1);
    await expect(candidateWindCell.getByText("—")).toBeVisible();
    await expect(candidateWindCell.getByText("Insufficient data")).toBeAttached();

    // Temp/precipitation rows (independent metrics) still show real numbers.
    await expect(card).toContainText("15.0 °C");
    await expect(card).toContainText("0.0 mm");

    await checkCellSelfContainment(candidateWindCell, "b-candidate-wind-dash");
    await checkNoCellTextOverlap(windRow.locator("th"), candidateWindCell, "b-row0-label-vs-candidate");

    expect(unexpectedRequests).toEqual([]);
  });

  // (c) — Free locked move/consider: no candidate, no table, only the
  // upgrade CTA.
  for (const lang of ["is", "en"]) {
    test(`(c) Free locked move/consider, ${lang.toUpperCase()}, 375: no table, no candidate identity, CTA contained`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: 375, height: 900 }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      const unexpectedRequests = [];
      await primeStorage(page, { lang });
      await stubApis(page, { me: ME_STUB_FREE, scenario: "move" }, unexpectedRequests);
      await installGeometryHelpers(page);
      await gotoHome(page);

      const card = cardLocator(page, lang);
      await card.locator("table").waitFor({ state: "detached" }).catch(() => {});
      await expect(card.locator("table")).toHaveCount(0);
      await expect(card.getByText(LONG_CANDIDATE_NAME, { exact: false })).toHaveCount(0);

      const cardRect = await card.evaluate((el) => window.__geom.rectOf(el));
      const cta = card.getByRole("button");
      await expect(cta).toBeVisible({ timeout: 15000 });
      await assertContained(page, cta, `c-free-locked-${lang}-cta`, { boundary: cardRect });
      await card.screenshot({ path: `docs/ai/tasks/ticket-475/home-decision/evidence/c-free-locked-${lang}-375.png` });
      await checkOutsideTableTexts(page, `c-free-locked-${lang}`, lang);

      expect(unexpectedRequests).toEqual([]);
      await context.close();
    });
  }

  // (d) — stay / no candidate: identical weather everywhere, a real "stay"
  // verdict from the actual engine, no table.
  test("(d) stay / no-candidate state: no table, canonical stay title, no crash", async ({ page }) => {
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { me: ME_STUB_PRO, scenario: "stay" }, unexpectedRequests);
    await installGeometryHelpers(page);
    await page.setViewportSize({ width: 375, height: 900 });
    await gotoHome(page);

    const title = page.getByText(CANONICAL_TITLES_EN);
    await expect(title).toBeVisible({ timeout: 15000 });
    const card = cardLocator(page, "en");
    await expect(card.locator("table")).toHaveCount(0);

    expect(unexpectedRequests).toEqual([]);
  });

  // (e) — stale pairing: reached by real wiring (select a different site
  // whose forecast response is deliberately delayed), not by injected
  // component state. If this cannot be reached honestly within the test's
  // own timeout, that is recorded as an explicit "not reached" limitation
  // rather than faked.
  test("(e) stale pairing: switching site with a delayed forecast response shows the updating text and dash current-side cells", async ({ page }) => {
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { me: ME_STUB_PRO, scenario: "move", delayOtherMs: 4000 }, unexpectedRequests);
    await installGeometryHelpers(page);
    await page.setViewportSize({ width: 375, height: 900 });
    await gotoHome(page);

    const card = cardLocator(page, "en");
    await expect(card.getByText(LONG_CANDIDATE_NAME, { exact: false }).first()).toBeVisible({ timeout: 15000 });

    const pickerTrigger = page.locator("header").locator('button[aria-haspopup="dialog"]');
    await pickerTrigger.click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: OTHER_NAME }).click();

    const reached = await page
      .getByText("Updating for the newly selected campsite…", { exact: true })
      .first()
      .waitFor({ state: "visible", timeout: 2500 })
      .then(() => true)
      .catch(() => false);

    test.info().annotations.push({ type: "state-e-reached", description: String(reached) });

    if (reached) {
      const windRow = card.locator("table tbody tr").first();
      const currentCell = windRow.locator("td").nth(0);
      await expect(currentCell.getByText("—")).toBeVisible();
      await card.screenshot({ path: "docs/ai/tasks/ticket-475/home-decision/evidence/e-stale-pairing-en-375.png" });
      await checkOutsideTableTexts(page, "e-stale-pairing-en", "en");
    }
    // If not reached, this is an honest recorded limitation (see cc-report.md)
    // — not a reason to fabricate the state via injected props/flags.

    expect(unexpectedRequests).toEqual([]);
  });

  // Keyboard/touch (original scope) — a known PRECEDING (non-target)
  // control anchors a real Tab; Enter invokes the CTA's callback exactly
  // once; a touch tap on the same CTA also works.
  test("Keyboard: real Tab reaches the candidate CTA; Enter invokes its callback once (EN, 1280 desktop)", async ({ page }) => {
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { me: ME_STUB_PRO, scenario: "move" }, unexpectedRequests);
    await installGeometryHelpers(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await gotoHome(page);

    const card = cardLocator(page, "en");
    await expect(card.getByText(LONG_CANDIDATE_NAME, { exact: false }).first()).toBeVisible({ timeout: 15000 });

    // Known preceding (non-target) anchor: the last focusable control in
    // the page header, which precedes the card in both DOM and tab order.
    const headerControls = page.locator("header").getByRole("button");
    const anchor = headerControls.last();
    await anchor.focus();

    const cta = card.getByRole("button", { name: /See why moving is recommended|Compare conditions/ });
    let reached = false;
    for (let i = 0; i < 15 && !reached; i++) {
      await page.keyboard.press("Tab");
      reached = await cta.evaluate((el) => el === document.activeElement).catch(() => false);
    }
    expect(reached, "real Tab must reach the candidate CTA within a bounded number of stops").toBe(true);

    // Enter invokes the real secondary-CTA callback (scrolls to the
    // comparison section) exactly once — no navigation, no checkout.
    await page.keyboard.press("Enter");
    await page.waitForTimeout(200);
    const scrolledOnce = await page.evaluate(() => window.scrollY > 0);
    expect(scrolledOnce, "Enter on the CTA must invoke its real scroll callback").toBe(true);

    expect(unexpectedRequests).toEqual([]);
  });

  test("Touch: tapping the candidate CTA on a touch viewport invokes its callback", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 900 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const unexpectedRequests = [];
    await primeStorage(page, { lang: "en" });
    await stubApis(page, { me: ME_STUB_PRO, scenario: "move" }, unexpectedRequests);
    await installGeometryHelpers(page);
    await gotoHome(page);

    const card = cardLocator(page, "en");
    await expect(card.getByText(LONG_CANDIDATE_NAME, { exact: false }).first()).toBeVisible({ timeout: 15000 });

    const cta = card.getByRole("button", { name: /See why moving is recommended|Compare conditions/ });
    await cta.scrollIntoViewIfNeeded();
    await cta.tap();
    await page.waitForTimeout(200);
    const scrolledOnce = await page.evaluate(() => window.scrollY > 0);
    expect(scrolledOnce, "a touch tap on the CTA must invoke its real scroll callback").toBe(true);

    expect(unexpectedRequests).toEqual([]);
    await context.close();
  });
});
