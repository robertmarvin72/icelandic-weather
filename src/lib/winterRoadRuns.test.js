// @vitest-environment node
import { describe, it, expect } from "vitest";
import handler from "../../api/winter-route-geometry.js";
import {
  isLiteralJoin,
  groupRoadRuns,
  flattenItems,
  visibleItemsForFlaggedView,
  countSectionsWithActiveNotices,
  openGroupIdsFor,
  reconcileOpenGroups,
  toggleOpenGroup,
} from "./winterRoadRuns";
import { flaggedRoadSegments } from "./winterRoutePresentation";

// ---- fixtures -------------------------------------------------------------
const GID = "geo-1";
function sec(id, over = {}) {
  return {
    idButur: id,
    nameIs: `Kafli ${id}`,
    nameEn: `Section ${id}`,
    segmentDataAvailable: true,
    ambiguous: false,
    category: "hazard_notice",
    positiveStyleEligible: false,
    astandYfirbord: "HALKUBLETTIR",
    astandVidbotaruppl: null,
    astandLysing: "Hálkublettir",
    astandLysingEn: "Patches of ice",
    export: { isStale: false },
    registration: { isOld: false },
    notices: [],
    ...over,
  };
}
const slice = (idbutur, joinGapM, over = {}) => ({ sourceId: idbutur % 1000, idbutur, joinGapM, ...over });
const geo = (slices, over = {}) => ({ geometryId: GID, from: "a", to: "b", slices, ...over });
const dat = (roadSections, over = {}) => ({ geometryId: GID, from: "a", to: "b", roadSections, ...over });
const ids = (items) => items.map((i) => (i.kind === "group" ? i.members.map((m) => m.idButur) : i.section.idButur));

// A(1) B(2) C(3) in driving order, literal joints.
const lineSlices = (idList, join = 0) => idList.map((id, i) => slice(id, i === 0 ? null : join));

describe("isLiteralJoin (Ripley v2 M2: the one definition)", () => {
  it.each([
    [0, true],
    [0.004, true],
    [0.005, true],
    [0.0051, false],
    [0.006, false],
    [16.568, false],
    [-0.0001, false],
    [-1, false],
    [null, false],
    [undefined, false],
    [NaN, false],
    [Infinity, false],
    ["0", false],
  ])("isLiteralJoin(%s) = %s", (v, want) => {
    expect(isLiteralJoin(v)).toBe(want);
  });
});

describe("groupRoadRuns -- identity gate (M4)", () => {
  const sections = [sec(1), sec(2)];
  const good = () => ({ geometry: geo(lineSlices([1, 2])), data: dat(sections) });

  it("confirmed identity + proven neighbours -> one group in driving order", () => {
    const r = groupRoadRuns(good());
    expect(r.identityConfirmed).toBe(true);
    expect(ids(r.items)).toEqual([[1, 2]]);
    expect(r.items[0].id).toBe(`${GID}|1,2`);
  });

  it.each([
    ["different geometryId", (g, d) => ({ geometry: g, data: { ...d, geometryId: "geo-0" } })],
    ["missing geometryId", (g, d) => ({ geometry: { ...g, geometryId: undefined }, data: { ...d, geometryId: undefined } })],
    ["different from", (g, d) => ({ geometry: g, data: { ...d, from: "x" } })],
    ["different to", (g, d) => ({ geometry: g, data: { ...d, to: "x" } })],
    ["empty slices", (g, d) => ({ geometry: { ...g, slices: [] }, data: d })],
    ["slices not an array", (g, d) => ({ geometry: { ...g, slices: null }, data: d })],
    ["extra IDBUTUR in slices", (g, d) => ({ geometry: geo(lineSlices([1, 2, 9])), data: d })],
    ["section missing from slices", (g, d) => ({ geometry: geo(lineSlices([1])), data: d })],
    ["different IDBUTUR set", (_g, d) => ({ geometry: geo(lineSlices([1, 9])), data: d })],
    ["duplicate section idButur", (g) => ({ geometry: g, data: dat([sec(1), sec(1)]) })],
    ["non-numeric section idButur", (g) => ({ geometry: g, data: dat([sec(1), sec("2")]) })],
  ])("%s -> ungrouped, original order, identityConfirmed=false", (_n, mutate) => {
    const { geometry, data } = good();
    const input = mutate(geometry, data);
    const r = groupRoadRuns(input);
    expect(r.identityConfirmed).toBe(false);
    expect(r.items.every((i) => i.kind === "section")).toBe(true);
    expect(ids(r.items)).toEqual((input.data.roadSections ?? []).map((s) => s.idButur));
  });

  it("no geometry at all (fixed routes) -> ungrouped, original order", () => {
    const r = groupRoadRuns({ geometry: null, data: dat([sec(3), sec(1), sec(2)]) });
    expect(r.identityConfirmed).toBe(false);
    expect(ids(r.items)).toEqual([3, 1, 2]);
  });

  it("no inputs at all -> empty, never throws", () => {
    expect(groupRoadRuns()).toEqual({ identityConfirmed: false, geometryId: null, items: [] });
  });
});

describe("groupRoadRuns -- grouping rules (v2 §2.3)", () => {
  it("same condition alone is NOT enough: any non-literal join keeps neighbours apart", () => {
    for (const gap of [null, undefined, NaN, -1, 0.006, 16.568]) {
      const slices = [slice(1, null), slice(2, gap)];
      const r = groupRoadRuns({ geometry: geo(slices), data: dat([sec(1), sec(2)]) });
      expect(ids(r.items), String(gap)).toEqual([1, 2]);
    }
  });

  it("joints exactly at the 0.005 m literal limit group; just above do not", () => {
    expect(ids(groupRoadRuns({ geometry: geo([slice(1, null), slice(2, 0.005)]), data: dat([sec(1), sec(2)]) }).items)).toEqual([[1, 2]]);
    expect(ids(groupRoadRuns({ geometry: geo([slice(1, null), slice(2, 0.0051)]), data: dat([sec(1), sec(2)]) }).items)).toEqual([1, 2]);
  });

  it("a longer proven chain is one group; a different condition splits it", () => {
    const sections = [sec(1), sec(2), sec(3, { astandYfirbord: "HALKA", astandLysing: "Hálka" }), sec(4, { astandYfirbord: "HALKA", astandLysing: "Hálka" }), sec(5)];
    const r = groupRoadRuns({ geometry: geo(lineSlices([1, 2, 3, 4, 5])), data: dat(sections) });
    expect(ids(r.items)).toEqual([[1, 2], [3, 4], 5]);
  });

  it("grouping is by classified codes, not display text: same text, different code never groups (R-D2)", () => {
    const a = sec(1, { astandYfirbord: "HALKA", astandLysing: "Hálka" });
    const b = sec(2, { astandYfirbord: "KRAP", astandLysing: "Hálka" });
    expect(ids(groupRoadRuns({ geometry: geo(lineSlices([1, 2])), data: dat([a, b]) }).items)).toEqual([1, 2]);
  });

  it("different additional code (AstandVidbotaruppl) keeps neighbours apart; equal known additional code groups", () => {
    const a = sec(1, { astandVidbotaruppl: "SANDBYLUR" });
    const b = sec(2, { astandVidbotaruppl: "SANDBYLUR" });
    const c = sec(3);
    const r = groupRoadRuns({ geometry: geo(lineSlices([1, 2, 3])), data: dat([a, b, c]) });
    expect(ids(r.items)).toEqual([[1, 2], 3]);
  });

  it("members must carry identical condition text (IS and EN): same codes with different texts never group", () => {
    const a = sec(1);
    const b = sec(2, { astandLysing: "Hálkublettir (aðrir)" });
    const c = sec(3, { astandLysingEn: "Icy patches" });
    expect(ids(groupRoadRuns({ geometry: geo(lineSlices([1, 2])), data: dat([a, b]) }).items)).toEqual([1, 2]);
    expect(ids(groupRoadRuns({ geometry: geo(lineSlices([1, 3])), data: dat([a, c]) }).items)).toEqual([1, 3]);
  });

  it("different freshness (stale / old) keeps neighbours apart; equal freshness groups", () => {
    const stale1 = sec(1, { export: { isStale: true } });
    const stale2 = sec(2, { export: { isStale: true } });
    const fresh3 = sec(3);
    const old4 = sec(4, { registration: { isOld: true } });
    const r = groupRoadRuns({ geometry: geo(lineSlices([1, 2, 3, 4])), data: dat([stale1, stale2, fresh3, old4]) });
    expect(ids(r.items)).toEqual([[1, 2], 3, 4]);
  });

  it("clear (passable) neighbours group too, and flagged/clear sections never mix", () => {
    const clear = (id) => sec(id, { category: "passable", astandYfirbord: "GREIDFAERT", astandLysing: "Greiðfært" });
    const r = groupRoadRuns({ geometry: geo(lineSlices([1, 2, 3, 4])), data: dat([clear(1), clear(2), sec(3), sec(4)]) });
    expect(ids(r.items)).toEqual([[1, 2], [3, 4]]);
    // a stale passable section is flagged, so it never merges with a fresh clear one
    const staleClear = sec(5, { category: "passable", astandYfirbord: "GREIDFAERT", export: { isStale: true } });
    const r2 = groupRoadRuns({ geometry: geo(lineSlices([1, 5])), data: dat([clear(1), staleClear]) });
    expect(ids(r2.items)).toEqual([1, 5]);
  });

  it.each([
    ["any ACTIVE notice", { notices: [{ status: "active", astand: "SNJOKOMA" }] }],
    ["an EXPIRED notice", { notices: [{ status: "expired", astand: "THOKA" }] }],
    ["a notice of unknown validity", { notices: [{ status: "mystery", astand: "THOKA" }] }],
    ["closure", { category: "closed", astandYfirbord: "LOKAD" }],
    ["impassable", { category: "impassable", astandYfirbord: "OFAERT_VEDUR" }],
    ["out of service", { category: "out_of_service", astandYfirbord: "EKKI_I_THJONUSTU" }],
    ["unknown condition", { category: "unknown_unclassified", astandYfirbord: "OTHEKKT" }],
    ["ambiguous data", { ambiguous: true, category: "unknown_unclassified" }],
    ["missing segment data", { segmentDataAvailable: false, astandYfirbord: undefined }],
    ["unclassified additional code", { astandVidbotaruppl: "FRAMANDI_KODI" }],
    ["missing surface code", { astandYfirbord: "" }],
    ["unconfirmed freshness (export.isStale missing)", { export: {} }],
    ["unconfirmed freshness (registration missing)", { registration: undefined }],
    ["missing name", { nameIs: "" }],
    ["partial-section (edge segment) note", { isEdgeSegment: true }],
  ])("%s -> standalone row that also separates its neighbours", (_n, over) => {
    const mid = sec(2, over);
    const r = groupRoadRuns({ geometry: geo(lineSlices([1, 2, 3, 4])), data: dat([sec(1), mid, sec(3), sec(4)]) });
    expect(ids(r.items)).toEqual([1, 2, [3, 4]]);
  });
});

describe("groupRoadRuns -- continuity (M3 + clarifications)", () => {
  it("an estimated slice between two sections breaks continuity even with joinGapM 0", () => {
    const slices = [slice(1, null), { sourceId: -1, idbutur: null, estimated: true, joinGapM: null }, slice(2, 0)];
    expect(ids(groupRoadRuns({ geometry: geo(slices), data: dat([sec(1), sec(2)]) }).items)).toEqual([1, 2]);
  });

  it("an estimated slice that (wrongly) claims an IDBUTUR and joinGapM 0 is still a barrier", () => {
    // the estimated slice claims section 2's IDBUTUR and a literal joint on both sides
    const slices = [slice(1, null), { sourceId: -2, idbutur: 2, estimated: true, joinGapM: 0 }, slice(2, 0)];
    expect(ids(groupRoadRuns({ geometry: geo(slices), data: dat([sec(1), sec(2)]) }).items)).toEqual([1, 2]);
  });

  it("an estimated-flagged slice with a positive sourceId is a barrier too", () => {
    const slices = [slice(1, null), { sourceId: 5, idbutur: 2, estimated: true, joinGapM: 0 }, slice(2, 0)];
    expect(ids(groupRoadRuns({ geometry: geo(slices), data: dat([sec(1), sec(2)]) }).items)).toEqual([1, 2]);
  });

  it("a negative-sourceId slice without the estimated flag is a barrier too", () => {
    const slices = [slice(1, null), { sourceId: -3, idbutur: 2, joinGapM: 0 }, slice(2, 0)];
    expect(ids(groupRoadRuns({ geometry: geo(slices), data: dat([sec(1), sec(2)]) }).items)).toEqual([1, 2]);
  });

  it("a slice without IDBUTUR is a barrier", () => {
    const slices = [slice(1, null), { sourceId: 5, idbutur: null, joinGapM: 0 }, slice(2, 0)];
    expect(ids(groupRoadRuns({ geometry: geo(slices), data: dat([sec(1), sec(2)]) }).items)).toEqual([1, 2]);
  });

  it("a section whose own run has an unproven / non-literal internal joint is never presented as part of a group", () => {
    for (const internal of [null, undefined, 0.5, 16.568]) {
      const slices = [slice(1, null), slice(2, 0), slice(2, internal, { sourceId: 99 }), slice(3, 0)];
      const r = groupRoadRuns({ geometry: geo(slices), data: dat([sec(1), sec(2), sec(3)]) });
      expect(ids(r.items), String(internal)).toEqual([1, 2, 3]);
    }
    // ...and the same shape with proven internal joints groups all three
    const ok = [slice(1, null), slice(2, 0), slice(2, 0, { sourceId: 99 }), slice(3, 0)];
    expect(ids(groupRoadRuns({ geometry: geo(ok), data: dat([sec(1), sec(2), sec(3)]) }).items)).toEqual([[1, 2, 3]]);
  });

  it("repeated IDBUTUR in separate runs: appears once (first position), is not groupable, breaks its neighbours", () => {
    // 1 2 1 3 4: section 1 appears twice along the route
    const slices = [slice(1, null), slice(2, 0), slice(1, 0, { sourceId: 98 }), slice(3, 0), slice(4, 0)];
    const sections = [sec(1), sec(2), sec(3), sec(4)];
    const r = groupRoadRuns({ geometry: geo(slices), data: dat(sections) });
    expect(ids(r.items)).toEqual([1, 2, [3, 4]]);
    expect(flattenItems(r.items).map((s) => s.idButur).sort()).toEqual([1, 2, 3, 4]);
  });

  it("two separate runs of the same IDBUTUR never glue their neighbours together", () => {
    const slices = [slice(2, null), slice(1, 0), slice(3, 0), slice(1, 0, { sourceId: 98 }), slice(4, 0)];
    const r = groupRoadRuns({ geometry: geo(slices), data: dat([sec(1), sec(2), sec(3), sec(4)]) });
    expect(ids(r.items)).toEqual([2, 1, 3, 4]);
  });

  it("the route reversed gives the reversed group order (driving direction)", () => {
    const sections = [sec(1), sec(2), sec(3)];
    const fwd = groupRoadRuns({ geometry: geo(lineSlices([1, 2, 3])), data: dat(sections) });
    const rev = groupRoadRuns({ geometry: geo(lineSlices([3, 2, 1])), data: dat([sec(3), sec(2), sec(1)]) });
    expect(ids(fwd.items)).toEqual([[1, 2, 3]]);
    expect(ids(rev.items)).toEqual([[3, 2, 1]]);
  });

  it("nothing can merge -> no groups, no error", () => {
    const sections = [sec(1), sec(2, { astandYfirbord: "HALKA" }), sec(3)];
    const r = groupRoadRuns({ geometry: geo(lineSlices([1, 2, 3])), data: dat(sections) });
    expect(r.identityConfirmed).toBe(true);
    expect(r.items.every((i) => i.kind === "section")).toBe(true);
  });
});

describe("display invariants (M6)", () => {
  const sections = [
    sec(1, { category: "passable", astandYfirbord: "GREIDFAERT" }),
    sec(2, { category: "passable", astandYfirbord: "GREIDFAERT" }),
    sec(3),
    sec(4),
    sec(5, { notices: [{ status: "expired", astand: "THOKA" }] }),
    sec(6, { category: "closed", astandYfirbord: "LOKAD" }),
    sec(7, { segmentDataAvailable: false, astandYfirbord: undefined }),
    sec(8, { category: "passable", astandYfirbord: "GREIDFAERT", export: { isStale: true } }),
    sec(9, { category: "passable", astandYfirbord: "GREIDFAERT" }),
  ];
  const r = groupRoadRuns({ geometry: geo(lineSlices([1, 2, 3, 4, 5, 6, 7, 8, 9])), data: dat(sections) });

  it("layer 1: every original section exactly once", () => {
    expect(flattenItems(r.items).map((s) => s.idButur).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("layer 2: default view contains exactly the flagged sections (no loss, no duplication) and need not equal the total", () => {
    const visible = flattenItems(visibleItemsForFlaggedView(r.items)).map((s) => s.idButur).sort((a, b) => a - b);
    const flagged = flaggedRoadSegments(sections).map((s) => s.idButur).sort((a, b) => a - b);
    expect(visible).toEqual(flagged);
    expect(visible).toEqual([3, 4, 5, 6, 7, 8]);
    expect(visible.length).toBeLessThan(sections.length);
  });

  it("layer 3: full view = every section once; groups are only containers", () => {
    expect(flattenItems(r.items)).toHaveLength(sections.length);
    expect(ids(r.items)).toEqual([[1, 2], [3, 4], 5, 6, 7, 8, 9]);
  });

  it("the flagged predicate does not hide closures, notices, missing data, unknown state or stale data", () => {
    const flagged = flaggedRoadSegments([
      sec(10, { category: "closed", astandYfirbord: "LOKAD" }),
      sec(11, { notices: [{ status: "expired" }] }),
      sec(12, { segmentDataAvailable: false }),
      sec(13, { category: "unknown_unclassified", astandYfirbord: "OTHEKKT" }),
      sec(14, { category: "passable", export: { isStale: true } }),
      sec(15, { category: "passable", registration: { isOld: true } }),
    ]);
    expect(flagged.map((s) => s.idButur)).toEqual([10, 11, 12, 13, 14, 15]);
  });

  it("a group whose members are NOT all flagged is never shown as a group in the flagged view (no reliance on a representative)", () => {
    const mixed = [{ kind: "group", id: "x", members: [sec(1), sec(2, { category: "closed" })] }];
    const out = visibleItemsForFlaggedView(mixed, (s) => s.idButur === 2);
    expect(ids(out)).toEqual([2]);
  });

  it("flagged and clear sections are never in one group", () => {
    for (const item of r.items) {
      if (item.kind !== "group") continue;
      const flags = new Set(item.members.map((m) => flaggedRoadSegments([m]).length === 1));
      expect(flags.size).toBe(1);
    }
  });
});

describe("countSectionsWithActiveNotices (Q4)", () => {
  it("counts distinct sections with >=1 status==='active' notice; expired/unknown never count", () => {
    const sections = [
      sec(1, { notices: [{ status: "active" }, { status: "active" }] }), // two notices, one section
      sec(2, { notices: [{ status: "expired" }] }),
      sec(3, { notices: [{ status: "mystery" }, { status: "active" }] }),
      sec(4),
      sec(5, { notices: undefined }),
    ];
    expect(countSectionsWithActiveNotices(sections)).toBe(2);
    expect(countSectionsWithActiveNotices(null)).toBe(0);
    expect(countSectionsWithActiveNotices([sec(2, { notices: [{ status: "expired" }] })])).toBe(0);
  });
});

// ---- real stored geometry (M8) ---------------------------------------------
function makeRes() {
  return { statusCode: 200, body: null, setHeader() {}, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; }, end() { return this; } };
}
async function realGeometry(query) {
  const res = makeRes();
  await handler({ method: "GET", url: "/api/winter-route-geometry", query }, res);
  expect(res.statusCode).toBe(200);
  return res.body;
}
function sectionsFromSlices(body, overrides = {}) {
  const idList = [];
  for (const s of body.slices) if (s.idbutur != null && !idList.includes(s.idbutur)) idList.push(s.idbutur);
  return idList.map((id) => sec(id, overrides[id] ?? {}));
}

describe("real stored geometry (M8)", () => {
  it("MERGE: Rauðavatn -> Akureyri -- real neighbouring sections with proven literal joints and equal condition group; an unknown-condition section between them separates", async () => {
    const body = await realGeometry({ from: "reykjavik-raudavatn", to: "akureyri" });
    const hafnarfjall = 804020037;
    const sections = sectionsFromSlices(body, { [hafnarfjall]: { segmentDataAvailable: false, astandYfirbord: undefined } });
    const r = groupRoadRuns({ geometry: body, data: { geometryId: body.geometryId, from: body.from, to: body.to, roadSections: sections } });
    expect(r.identityConfirmed).toBe(true);
    const groups = r.items.filter((i) => i.kind === "group");
    expect(groups.length).toBeGreaterThan(0);
    // Borgarnes-Baulan, Baulan-Norðurá, Holtavörðuheiði are consecutive and literally joined
    expect(groups.some((g) => [904040037, 904050037, 904060037].every((id, i) => g.members[i]?.idButur === id))).toBe(true);
    // the unknown-data section stays alone and no group spans it
    const idx = r.items.findIndex((i) => i.kind === "section" && i.section.idButur === hafnarfjall);
    expect(idx).toBeGreaterThan(0);
    // invariant: every section once
    expect(flattenItems(r.items)).toHaveLength(sections.length);
  });

  it("REFUSAL: Vík -> Grindavík -- same-condition neighbours across the measured 16.568 m gap (Miklabraut -> Hafnarfjarðarvegur) are NOT grouped", async () => {
    const body = await realGeometry({ from: "vik", to: "grindavik" });
    const sections = sectionsFromSlices(body);
    const r = groupRoadRuns({ geometry: body, data: { geometryId: body.geometryId, from: body.from, to: body.to, roadSections: sections } });
    expect(r.identityConfirmed).toBe(true);
    const together = r.items.some((i) => i.kind === "group" && i.members.some((m) => m.idButur === 903090037) && i.members.some((m) => m.idButur === 914500037));
    expect(together).toBe(false);
    // ...although both sections exist, are adjacent in driving order and have identical (all-equal) condition data
    const order = flattenItems(r.items).map((s) => s.idButur);
    expect(order.indexOf(914500037) - order.indexOf(903090037)).toBe(1);
    expect(flattenItems(r.items)).toHaveLength(sections.length);
  });

  it("REFUSAL: estimated connectors on the real Vík -> Grindavík route break grouping (no group contains sections from both sides of an estimated slice)", async () => {
    const body = await realGeometry({ from: "vik", to: "grindavik" });
    const sections = sectionsFromSlices(body);
    const r = groupRoadRuns({ geometry: body, data: { geometryId: body.geometryId, from: body.from, to: body.to, roadSections: sections } });
    const pos = new Map();
    body.slices.forEach((s, i) => { if (s.idbutur != null && !pos.has(s.idbutur)) pos.set(s.idbutur, i); });
    for (const item of r.items) {
      if (item.kind !== "group") continue;
      const idxs = item.members.map((m) => pos.get(m.idButur));
      const lo = Math.min(...idxs);
      const hi = Math.max(...idxs);
      const between = body.slices.slice(lo, hi + 1);
      expect(between.some((s) => s.estimated === true || s.idbutur == null)).toBe(false);
      expect(between.slice(1).every((s) => s.idbutur === between[0].idbutur || isLiteralJoin(s.joinGapM) || s.joinGapM === 0)).toBe(true);
    }
  });

  it("route identity: a payload for the reversed route (different geometry) never groups against the forward route's sections", async () => {
    const fwd = await realGeometry({ from: "reykjavik-raudavatn", to: "akureyri" });
    const sections = sectionsFromSlices(fwd);
    const wrong = { ...fwd, geometryId: "some-other-geometry" };
    const r = groupRoadRuns({ geometry: wrong, data: { geometryId: fwd.geometryId, from: fwd.from, to: fwd.to, roadSections: sections } });
    expect(r.identityConfirmed).toBe(false);
    expect(r.items.every((i) => i.kind === "section")).toBe(true);
  });
});

describe("open-group state vs route identity (A -> B -> A)", () => {
  const A = "a|b|geo-A";
  const B = "b|a|geo-B";
  it("toggling opens/closes within one identity", () => {
    let st = { identityKey: A, ids: [] };
    st = toggleOpenGroup(st, A, "g1");
    expect(openGroupIdsFor(st, A)).toEqual(["g1"]);
    st = toggleOpenGroup(st, A, "g2");
    expect(openGroupIdsFor(st, A)).toEqual(["g1", "g2"]);
    st = toggleOpenGroup(st, A, "g1");
    expect(openGroupIdsFor(st, A)).toEqual(["g2"]);
  });

  it("another identity sees nothing open, and reconciling replaces the stored state so A -> B -> A never revives A's open groups", () => {
    let st = toggleOpenGroup({ identityKey: A, ids: [] }, A, "g1");
    expect(openGroupIdsFor(st, B)).toEqual([]);
    st = reconcileOpenGroups(st, B); // what the component's effect does while B is shown
    expect(st).toEqual({ identityKey: B, ids: [] });
    expect(openGroupIdsFor(st, A)).toEqual([]); // back on A: closed
    st = reconcileOpenGroups(st, A);
    expect(st).toEqual({ identityKey: A, ids: [] });
  });

  it("documents WHY reconcile is required: a state that was never reconciled WOULD revive on A (key comparison alone is not enough)", () => {
    const st = toggleOpenGroup({ identityKey: A, ids: [] }, A, "g1");
    // B was shown but nothing replaced the state; returning to A finds the old ids again
    expect(openGroupIdsFor(st, A)).toEqual(["g1"]);
    // reconcile on identity change is what prevents that:
    expect(openGroupIdsFor(reconcileOpenGroups(reconcileOpenGroups(st, B), A), A)).toEqual([]);
  });

  it("reconcile keeps the same state object when identity is unchanged; toggling a different identity starts fresh", () => {
    const st = { identityKey: A, ids: ["g1"] };
    expect(reconcileOpenGroups(st, A)).toBe(st);
    expect(toggleOpenGroup(st, B, "g9")).toEqual({ identityKey: B, ids: ["g9"] });
  });

  it("bad input never throws", () => {
    expect(openGroupIdsFor(null, A)).toEqual([]);
    expect(openGroupIdsFor({ identityKey: A, ids: "x" }, A)).toEqual([]);
    expect(reconcileOpenGroups(undefined, A)).toEqual({ identityKey: A, ids: [] });
  });
});
