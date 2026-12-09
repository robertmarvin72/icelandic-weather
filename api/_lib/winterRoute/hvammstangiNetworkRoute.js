// #493: a retained Road 72 approach onto the existing directed Ring Road.
import { loadSkagastrondRegionDataset } from "./skagastrondRegionDataset.js";
import crypto from "node:crypto";
import { blonduosEndpoint } from "./blonduosEndpoint.js";
import { loadHvammstangiRegionDataset } from "./hvammstangiRegionDataset.js";
import { loadBolungarvikRegionDataset } from "./bolungarvikRegionDataset.js";
import { loadThingeyriRegionDataset } from "./thingeyriRegionDataset.js";
import { loadBildudalurRegionDataset } from "./bildudalurRegionDataset.js";
import { loadReykholarRegionDataset } from "./reykholarRegionDataset.js";
import { loadDrangsnesRegionDataset } from "./drangsnesRegionDataset.js";
import { sudavikEndpoint } from "./sudavikNetworkRoute.js";
import { composeGeometryPath } from "./geometryComposition.js";
import { composeSouthViaNCut, composeNorthViaNCut, composeRingLegToPoint } from "./ringNCutOption.js";
import { composeAkranesApproachToPoint } from "./akranesNetworkRoute.js";
import { borgarnesEndpointPoint } from "./borgarnesEndpoint.js";
import { RING_PLACE_IDS, WESTFJORDS_PLACE_IDS } from "./mixedRingWestfjordsRoute.js";
import { SNAEFELLSNES_NETWORK_IDS, SNAEFELLSNES_PLACE_IDS, loadSnaefellsnesNetworkContext, composeSnaefellsnesLocalLeg, assembleSnaefellsnesLegs, finalizeRetainedNetworkGeometry, snaefellsnesForecastPoints } from "./snaefellsnesNetworkRoute.js";

const NEW_WF_IDS = ["sudavik", "bolungarvik", "thingeyri", "bildudalur", "reykholar", "drangsnes"];
const OPTIONS = ["via-holtavorduheidi", "via-akureyri", "via-vegamot", "via-skogarstrond", "via-baulan", "via-hrutafjordur", "halfdan:via-baulan", "halfdan:via-hrutafjordur", "airport63:via-baulan", "airport63:via-hrutafjordur"];
const hash = value => crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 32);
export function isHvammstangiPair(from, to) {
  const other = from === "hvammstangi" ? to : to === "hvammstangi" ? from : null;
  return NEW_WF_IDS.includes(other) || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export function isValidHvammstangiOption(option) { return OPTIONS.includes(option); }
export function hvammstangiEndpoint() { return loadHvammstangiRegionDataset().endpoint; }

function contextRegion(approach) {
  const local = loadHvammstangiRegionDataset();
  const additions = [loadBolungarvikRegionDataset(), loadThingeyriRegionDataset(), loadBildudalurRegionDataset(), loadReykholarRegionDataset(), loadDrangsnesRegionDataset()];
  return { ...local,
    lines: [...local.lines, ...additions.flatMap(d => d.lines)].filter(l => l.sourceId !== (approach === "halfdan" ? 3111 : approach === "airport63" ? 2088 : null)),
    points: [...local.points, ...additions.flatMap(d => d.points)],
    nameEnOverrides: Object.assign({}, ...additions.map(d => d.nameEnOverrides), local.nameEnOverrides),
    regionVersion: hash({ local: local.regionVersion, additions: additions.map(d => d.regionVersion), approach }),
  };
}

// Keep the two retained precision representations; never snap either graph.
export function hvammstangiJunction(ring) {
  const local = loadHvammstangiRegionDataset().junction;
  const vertex = ring.lines.find(l => l.sourceId === 3584).vertices[0];
  const other = ring.lines.find(l => l.sourceId === 3825).vertices[3];
  const gapM = Math.hypot(local.x - vertex.x, local.y - vertex.y);
  if (vertex.x !== other.x || vertex.y !== other.y || gapM > .005) throw new Error("hvammstangi_junction_gap");
  return { local, ring: vertex, gapM };
}

export function resolveHvammstangiOptions(from, to) {
  if (!isHvammstangiPair(from, to)) return { ok: false, reason: "unsupported_pair" };
  const region = contextRegion(), ds = loadSnaefellsnesNetworkContext(region);
  const junction = hvammstangiJunction(ds.ring), endpoint = region.endpoint;
  const forward = from === "hvammstangi", other = forward ? to : from;
  const localRaw = composeGeometryPath({ crs: "EPSG:3057", tier: 0, lines: loadHvammstangiRegionDataset().lines, from: forward ? endpoint : junction.local, to: forward ? junction.local : endpoint });
  if (localRaw.status !== "geometry_only") return { ok: false, reason: localRaw.reason };
  const localLeg = { tier: 0, result: { ...localRaw, linesById: new Map(region.lines.map(l => [l.sourceId, l])) } };
  const { candidates, offered } = composeRetainedRingCandidates({ ds, junction, localLeg, forward, other, contextForApproach: contextRegion });
  return { ok: true, ds, candidates, offered, default: offered[0] ?? null, datasetVersion: ds.ring.datasetVersion, snaefellsnesRegionVersion: ds.version, hvammstangiVersion: hash({ version: ds.version, junction }) };
}

// Small raw-ring-point reuse surface. Existing caller retains its own versions/identity.
export function composeRetainedRingCandidates({ ds, junction, localLeg = null, forward, other, contextForApproach, bothRingDirections = false }) {
  const candidates = new Map();
  function add(id, remaining) {
    if (remaining.some(l => !l)) return;
    const g = assembleSnaefellsnesLegs(forward ? [...(localLeg ? [localLeg] : []), ...remaining] : [...remaining, ...(localLeg ? [localLeg] : [])]);
    if (g && (!candidates.has(id) || g.lengthM < candidates.get(id).lengthM)) candidates.set(id, g);
  }
  if (RING_PLACE_IDS.has(other) || other === "akranes" || other === "hvammstangi" || other === "blonduos" || other === "skagastrond") {
    for (const option of ["south", "north"]) {
      // N-cut names describe the old cut policy, not compass directions here.
      const id = option === "north" ? "via-holtavorduheidi" : "via-akureyri";
      if (other === "akranes") {
        const g = composeAkranesApproachToPoint(junction.ring, !forward, option);
        if (g.ok) add(id, g.legs);
      } else {
        const hv = other === "hvammstangi" ? loadHvammstangiRegionDataset() : other === "skagastrond" ? loadSkagastrondRegionDataset() : null;
        const hvJunction = other === "skagastrond" ? { local: hv.junction, ring: ds.ring.lines.find(l=>l.sourceId===2423).vertices[1] } : hv ? hvammstangiJunction(ds.ring) : null;
        if (hvJunction && Math.hypot(hvJunction.local.x-hvJunction.ring.x,hvJunction.local.y-hvJunction.ring.y) > .005) throw new Error("retained_target_junction_gap");
        const target = hv ? hvJunction.ring : other === "blonduos" ? blonduosEndpoint(ds.ring) : other === "borgarnes" ? borgarnesEndpointPoint(ds.ring) : other;
        const fn = option === "south" ? composeSouthViaNCut : composeNorthViaNCut;
        const g = forward ? fn(junction.ring, target, ds.ring) : fn(target, junction.ring, ds.ring);
        if (g.status !== "geometry_only") continue;
        const ringLeg = { tier: 2, result: g };
        if (hv) {
          const raw = composeGeometryPath({ crs: "EPSG:3057", tier: 0, lines: hv.lines, from: forward ? hvJunction.local : hv.endpoint, to: forward ? hv.endpoint : hvJunction.local });
          if (raw.status !== "geometry_only") continue;
          const hvLeg = { tier: 0, result: { ...raw, linesById: new Map(hv.lines.map(l => [l.sourceId, l])) } };
          // This short northern pair traverses neither Akureyri nor Holtavörðuheiði.
          const actualId = option === "south" ? "direct" : id;
          add(actualId, forward ? [ringLeg, hvLeg] : [hvLeg, ringLeg]);
        } else add(other === "blonduos" && option === "south" ? "direct" : id, [ringLeg]);
      }
    }
  } else {
    const isSnaef = SNAEFELLSNES_PLACE_IDS.has(other);
    for (const approach of other === "bildudalur" ? ["halfdan", "airport63"] : [undefined]) {
      const branch = approach ? loadSnaefellsnesNetworkContext(contextForApproach(approach)) : ds;
      const targets = { sudavik: sudavikEndpoint(), bolungarvik: loadBolungarvikRegionDataset().endpoint, thingeyri: loadThingeyriRegionDataset().endpoint, bildudalur: loadBildudalurRegionDataset().endpoint, reykholar: loadReykholarRegionDataset().endpoint, drangsnes: loadDrangsnesRegionDataset().endpoint };
      const target = isSnaef ? ds.region.endpoints[other] : WESTFJORDS_PLACE_IDS.has(other) ? ds.wf.endpoints[other] : targets[other];
      // Existing anchors: Vegamót, Bröttubrekka/Baulan, Hrútafjörður.
      for (const [index, anchor] of ds.anchors.entries()) {
        if (!isSnaef && index === 0) continue;
        const corridor = isSnaef ? index === 0 ? "via-vegamot" : "via-skogarstrond" : index === 1 ? "via-baulan" : "via-hrutafjordur";
        // Opt-in for the new Fáskrúðsfjörður source: retain both complete corridors.
        for (const [policy,fn] of bothRingDirections ? [["uncut",composeSouthViaNCut],["n-cut",composeNorthViaNCut]] : [[null,composeRingLegToPoint]]) {
          const ring = forward ? fn(junction.ring, anchor.ring, ds.ring) : fn(anchor.ring, junction.ring, ds.ring);
          if (ring.status !== "geometry_only") continue;
          const leg = composeSnaefellsnesLocalLeg(branch, forward ? anchor.local : target, forward ? target : anchor.local);
          const ringLeg = { tier: 2, result: ring };
          const id = approach ? `${approach}:${corridor}` : corridor;
          add(policy ? `${id}:${policy}` : id, forward ? [ringLeg, leg] : [leg, ringLeg]);
        }
      }
    }
  }
  const sorted = [...candidates].sort((a, b) => a[1].lengthM - b[1].lengthM || a[0].localeCompare(b[0]));
  const seen = new Set(), offered = [];
  for (const [id, g] of sorted) {
    if (g.lengthM > sorted[0][1].lengthM + 100000) continue;
    const fingerprint = hash(g.coordinates.map(v => [v.x, v.y]));
    if (seen.has(fingerprint)) continue;
    seen.add(fingerprint); offered.push(id);
  }
  return { candidates, offered };
}

export function resolveHvammstangiGeometry(from, to, option) {
  const opts = resolveHvammstangiOptions(from, to);
  if (!opts.ok) return opts;
  if (!isValidHvammstangiOption(option)) return { ok: false, reason: "invalid_option" };
  if (!opts.offered.includes(option)) return { ok: false, reason: "option_outside_distance_limit" };
  const g = finalizeRetainedNetworkGeometry(from, to, option, opts);
  return { ...g, hvammstangiVersion: opts.hvammstangiVersion, geometryId: hash({ base: g.geometryId, endpoint: opts.hvammstangiVersion }), junctionVersion: `hvammstangi-3586-3584v0:${option}:v1` };
}
export function hvammstangiForecastPoints(ids) { return snaefellsnesForecastPoints(ids, contextRegion()); }

export { contextRegion as loadHvammstangiNetworkRegion };
