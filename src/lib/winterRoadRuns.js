// Ticket #508 -- pure grouping of neighbouring road sections for the compact
// road-condition list. NO React, NO DOM, NO fetch.
//
// Principle: reduce information COMPLEXITY, never information AMOUNT. A group
// is only ever formed when the data PROVES that
//   (1) the sections really are neighbours along the driven route (slice
//       order + a literal, measured joint -- never "same condition" alone),
//   (2) nothing in between could hide information (no estimated/unknown
//       slice, no measured gap, no repeated IDBUTUR, no unproven internal
//       joint), and
//   (3) every confirmed condition fact of every member is identical.
// Anything that cannot be proven stays its own, ungrouped row ("when in
// doubt, do not merge").
//
// Inputs are the ALREADY-validated geometry payload (`slices`, `geometryId`,
// `from`, `to`) and road-data payload (`roadSections`, `geometryId`, ...).
// Output items are in DRIVING order (first occurrence along the slices),
// each either {kind:"section"} or {kind:"group"}; every original section
// appears in exactly one item, exactly once.

import { categorizeAstandVidbotaruppl, winterRouteUnknownAdditionCode, WINTER_ROUTE_SEGMENT_CATEGORY } from "./winterRouteRoadConditionCodes";
import { flaggedRoadSegments } from "./winterRoutePresentation";

// Ripley review v2 (M2): the ONLY definition of "literal joint". A measured
// distance within float precision of a shared endpoint. null / undefined /
// NaN / non-number / negative / > 0.005 m all BREAK a join.
export const LITERAL_JOIN_MAX_M = 0.005;
export function isLiteralJoin(joinGapM) {
  return typeof joinGapM === "number" && Number.isFinite(joinGapM) && joinGapM >= 0 && joinGapM <= LITERAL_JOIN_MAX_M;
}

const GROUPABLE_CATEGORIES = new Set([WINTER_ROUTE_SEGMENT_CATEGORY.PASSABLE, WINTER_ROUTE_SEGMENT_CATEGORY.HAZARD_NOTICE]);

function nonEmptyString(v) {
  return typeof v === "string" && v.trim() !== "";
}

// A slice that is a barrier: an estimated connector or one without a real
// IDBUTUR. It breaks continuity BEFORE runs are formed (Ripley: never merge
// across such a gap) and is never part of any run.
function isBarrierSlice(slice) {
  if (!slice || typeof slice !== "object") return true;
  if (slice.estimated === true) return true;
  if (typeof slice.sourceId === "number" && slice.sourceId < 0) return true;
  return typeof slice.idbutur !== "number" || !Number.isFinite(slice.idbutur);
}

// Identity gate (M4). Returns the distinct slice IDBUTURs in first-occurrence
// order, or null when the geometry payload cannot be proven to be the very
// geometry that `data.roadSections` was computed for.
function confirmedIdentity(geometry, data) {
  if (!geometry || !data) return null;
  if (!nonEmptyString(geometry.geometryId) || geometry.geometryId !== data.geometryId) return null;
  if (!nonEmptyString(geometry.from) || geometry.from !== data.from) return null;
  if (!nonEmptyString(geometry.to) || geometry.to !== data.to) return null;
  if (!Array.isArray(geometry.slices) || geometry.slices.length === 0) return null;
  if (!Array.isArray(data.roadSections) || data.roadSections.length === 0) return null;

  const sectionIds = data.roadSections.map((s) => s?.idButur);
  if (sectionIds.some((id) => typeof id !== "number" || !Number.isFinite(id))) return null;
  if (new Set(sectionIds).size !== sectionIds.length) return null;

  const sliceIds = [];
  for (const s of geometry.slices) {
    if (isBarrierSlice(s)) continue;
    if (!sliceIds.includes(s.idbutur)) sliceIds.push(s.idbutur);
  }
  if (sliceIds.length !== sectionIds.length) return null;
  const set = new Set(sectionIds);
  if (!sliceIds.every((id) => set.has(id))) return null;
  return sliceIds;
}

// Runs: maximal consecutive non-barrier slices with the same IDBUTUR.
// A barrier slice closes the open run and marks the NEXT run `afterBarrier`.
// `internallyLiteral` is false when any joint inside the run is not literal.
function buildRuns(slices) {
  const runs = [];
  let open = null;
  let afterBarrier = false;
  for (const slice of slices) {
    if (isBarrierSlice(slice)) {
      open = null;
      afterBarrier = true;
      continue;
    }
    if (open && open.idbutur === slice.idbutur) {
      open.slices.push(slice);
      if (!isLiteralJoin(slice.joinGapM)) open.internallyLiteral = false;
    } else {
      open = { idbutur: slice.idbutur, slices: [slice], internallyLiteral: true, afterBarrier };
      afterBarrier = false;
      runs.push(open);
    }
  }
  return runs;
}

// Everything the compact row would show as a CONFIRMED fact, as one key.
// Based on classified CODES (never on display text). null = not confirmed
// -> the section is not eligible for grouping.
function conditionKey(section, flagged) {
  if (!section || typeof section !== "object") return null;
  if (section.segmentDataAvailable !== true) return null;
  if (section.ambiguous === true) return null;
  // a partial-section note ("edge segment") must stay visible by default
  if (section.isEdgeSegment === true) return null;
  if (!GROUPABLE_CATEGORIES.has(section.category)) return null;
  if (Array.isArray(section.notices) ? section.notices.length > 0 : section.notices != null) return null;
  if (winterRouteUnknownAdditionCode(section) !== null) return null;
  if (!nonEmptyString(section.astandYfirbord)) return null;
  const addition = section.astandVidbotaruppl;
  if (addition != null && addition !== "" && (typeof addition !== "string" || categorizeAstandVidbotaruppl(addition) === WINTER_ROUTE_SEGMENT_CATEGORY.UNKNOWN_UNCLASSIFIED)) return null;
  if (typeof section.export?.isStale !== "boolean" || typeof section.registration?.isOld !== "boolean") return null;
  if (!nonEmptyString(section.nameIs) || !nonEmptyString(section.nameEn)) return null;
  return [
    section.category,
    section.astandYfirbord,
    addition ?? "",
    section.export.isStale ? "stale" : "fresh",
    section.registration.isOld ? "old" : "recent",
    flagged ? "flagged" : "clear",
    // the group shows ONE condition text: members must carry identical text
    section.astandLysing ?? "",
    section.astandLysingEn ?? "",
  ].join("|");
}

const defaultIsFlagged = (section) => flaggedRoadSegments([section]).length === 1;

function singletons(sections) {
  return sections.map((section) => ({ kind: "section", section }));
}

// Main entry. `geometry`/`data` may be null/partial: the safe result is then
// the original sections, one row each, in their ORIGINAL order.
export function groupRoadRuns({ geometry, data, isFlagged = defaultIsFlagged } = {}) {
  const sections = Array.isArray(data?.roadSections) ? data.roadSections : [];
  const ungrouped = { identityConfirmed: false, geometryId: null, items: singletons(sections) };

  const orderedIds = confirmedIdentity(geometry, data);
  if (!orderedIds) return ungrouped;

  const byId = new Map(sections.map((s) => [s.idButur, s]));
  const runs = buildRuns(geometry.slices);
  const runCount = new Map();
  for (const r of runs) runCount.set(r.idbutur, (runCount.get(r.idbutur) ?? 0) + 1);

  // Output items follow DRIVING order (first occurrence). A repeated IDBUTUR
  // is still ONE section (the data model dedupes globally): it is emitted
  // once, at its first run, and is never groupable.
  const items = [];
  const emitted = new Set();
  let open = null; // { key, members, lastRun }
  const flush = () => {
    if (!open) return;
    if (open.members.length === 1) items.push({ kind: "section", section: open.members[0] });
    else {
      const ids = open.members.map((m) => m.idButur);
      items.push({ kind: "group", id: `${geometry.geometryId}|${ids.join(",")}`, members: open.members });
    }
    open = null;
  };

  for (const run of runs) {
    const section = byId.get(run.idbutur);
    if (!section) return ungrouped; // defensive: identity said it exists
    const repeated = runCount.get(run.idbutur) > 1;
    if (emitted.has(run.idbutur)) {
      // later run of an already-emitted repeated IDBUTUR: it still breaks
      // adjacency between its neighbours.
      flush();
      continue;
    }
    emitted.add(run.idbutur);

    const key = !repeated && run.internallyLiteral ? conditionKey(section, isFlagged(section)) : null;
    if (key === null) {
      flush();
      items.push({ kind: "section", section });
      continue;
    }
    const joinsPrevious = open !== null && !run.afterBarrier && open.key === key && isLiteralJoin(run.slices[0].joinGapM);
    if (joinsPrevious) {
      open.members.push(section);
    } else {
      flush();
      open = { key, members: [section] };
    }
  }
  flush();

  // Invariant guard (M6 layer 1): every original section exactly once.
  const flat = flattenItems(items);
  if (flat.length !== sections.length || new Set(flat.map((s) => s.idButur)).size !== sections.length) return ungrouped;
  return { identityConfirmed: true, geometryId: geometry.geometryId, items };
}

export function flattenItems(items) {
  const out = [];
  for (const item of items ?? []) {
    if (item.kind === "group") out.push(...item.members);
    else out.push(item.section);
  }
  return out;
}

// Default (flagged-only) view. A group is shown only if EVERY member is
// flagged (members share one flagged state by construction; this re-checks
// it instead of trusting a representative). A group with a mix would be
// shown in full as single rows, never silently dropped.
export function visibleItemsForFlaggedView(items, isFlagged = defaultIsFlagged) {
  const out = [];
  for (const item of items) {
    if (item.kind === "section") {
      if (isFlagged(item.section)) out.push(item);
    } else if (item.members.every(isFlagged)) {
      out.push(item);
    } else {
      for (const m of item.members) if (isFlagged(m)) out.push({ kind: "section", section: m });
    }
  }
  return out;
}

// Active-notice count (Q4): distinct ORIGINAL sections with >= 1 notice whose
// status is exactly "active". Expired / unknown-validity notices do not count
// (they stay visible as rows).
export function countSectionsWithActiveNotices(sections) {
  if (!Array.isArray(sections)) return 0;
  return sections.filter((s) => Array.isArray(s?.notices) && s.notices.some((n) => n?.status === "active")).length;
}

// Open-group state belongs to exactly ONE route identity (Ripley #508: keys
// alone are not enough -- after A -> B -> A, A's old open groups must not
// come back). `state` = { identityKey, ids }. The component derives what is
// open through `openGroupIdsFor` and REPLACES the stored state through
// `reconcileOpenGroups` whenever the identity changes, so nothing stored for
// an earlier identity can ever be revived later.
export function openGroupIdsFor(state, identityKey) {
  return state && state.identityKey === identityKey && Array.isArray(state.ids) ? state.ids : [];
}
export function reconcileOpenGroups(state, identityKey) {
  return state && state.identityKey === identityKey ? state : { identityKey, ids: [] };
}
export function toggleOpenGroup(state, identityKey, groupId) {
  const base = openGroupIdsFor(state, identityKey);
  return { identityKey, ids: base.includes(groupId) ? base.filter((id) => id !== groupId) : [...base, groupId] };
}
