// #493: two retained approaches; filter their complete routes against one minimum.
import crypto from "node:crypto";
import { loadSiglufjordurRegionDataset } from "./siglufjordurRegionDataset.js";
import { loadSkagastrondRegionDataset } from "./skagastrondRegionDataset.js";
import { loadSaudarkrokurRegionDataset } from "./saudarkrokurRegionDataset.js";
import { varmahlidEndpoint, varmahlidForecastPoint } from "./varmahlidEndpoint.js";
import { blonduosForecastPoint } from "./blonduosEndpoint.js";
import { isValidBlonduosOption } from "./blonduosNetworkRoute.js";
import { composeRetainedRingCandidates, loadHvammstangiNetworkRegion } from "./hvammstangiNetworkRoute.js";
import { composeGeometryPath } from "./geometryComposition.js";
import { composeSouthViaNCut, composeNorthViaNCut } from "./ringNCutOption.js";
import { SNAEFELLSNES_NETWORK_IDS, loadSnaefellsnesNetworkContext, assembleSnaefellsnesLegs, finalizeRetainedNetworkGeometry, snaefellsnesForecastPoints } from "./snaefellsnesNetworkRoute.js";

const hash = value => crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 32);
export function isSiglufjordurPair(from, to) {
  const other = from === "siglufjordur" ? to : to === "siglufjordur" ? from : null;
  return ["varmahlid", "saudarkrokur", "skagastrond", "blonduos", "hvammstangi", "sudavik", "bolungarvik", "thingeyri", "bildudalur", "reykholar", "drangsnes"].includes(other) || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export function isValidSiglufjordurOption(option) {
  return typeof option === "string" && ["west76:", "east82:"].some(prefix => option.startsWith(prefix) && isValidBlonduosOption(option.slice(prefix.length)));
}
export function siglufjordurEndpoint() { return loadSiglufjordurRegionDataset().endpoint; }

function contextRegion(approach) {
  const base = loadHvammstangiNetworkRegion(approach), skaga = loadSkagastrondRegionDataset(), saud = loadSaudarkrokurRegionDataset(), local = loadSiglufjordurRegionDataset();
  const points = [blonduosForecastPoint(), varmahlidForecastPoint()];
  return { ...local, lines: [...base.lines, ...skaga.lines, ...saud.lines, ...local.lines],
    points: [...base.points, ...skaga.points, ...saud.points, ...local.points, ...points],
    nameEnOverrides: { ...base.nameEnOverrides, ...local.nameEnOverrides },
    regionVersion: hash({ base: base.regionVersion, skaga: skaga.regionVersion, saud: saud.regionVersion, local: local.regionVersion, points }),
  };
}
export function siglufjordurJunction(ring, approach) {
  const region = loadSiglufjordurRegionDataset(), a = region.approaches[approach];
  const local = region.lines.find(l => l.sourceId === a.sourceId).vertices[a.vertexIndex];
  const vertex = ring.lines.find(l => l.sourceId === a.ringSourceId).vertices[a.ringVertexIndex];
  const other = ring.lines.find(l => l.sourceId === a.alsoRingSourceId).vertices[a.alsoRingVertexIndex];
  const gapM = Math.hypot(local.x - vertex.x, local.y - vertex.y);
  if (vertex.x !== other.x || vertex.y !== other.y || gapM > .005) throw new Error("siglufjordur_junction_gap");
  return { local, ring: vertex, gapM };
}
function localLeg(region, from, to) {
  const g = composeGeometryPath({ crs: "EPSG:3057", tier: 0, lines: region.lines, from, to });
  return g.status === "geometry_only" ? { tier: 0, result: { ...g, linesById: new Map(region.lines.map(l => [l.sourceId, l])) } } : null;
}
export function resolveSiglufjordurOptions(from, to) {
  if (!isSiglufjordurPair(from, to)) return { ok: false, reason: "unsupported_pair" };
  const region = loadSiglufjordurRegionDataset(), ds = loadSnaefellsnesNetworkContext(contextRegion());
  return composeSiglufjordurRetainedEndpoint(from, to, region, ds, contextRegion);
}

// Bounded reuse for the retained Ólafsfjörður endpoint; old caller keeps its context/identity.
export function composeSiglufjordurRetainedEndpoint(from, to, region, ds, contextForApproach, retainedRingTarget = null) {
  const forward = from === region.endpoint.placeId, other = forward ? to : from, candidates = new Map();
  const add = (id, g) => { if (g && (!candidates.has(id) || g.lengthM < candidates.get(id).lengthM)) candidates.set(id, g); };
  for (const approach of ["west76", "east82"]) {
    const junction = siglufjordurJunction(ds.ring, approach);
    const leg = localLeg(region, forward ? region.endpoint : junction.local, forward ? junction.local : region.endpoint);
    if (!leg) return { ok: false, reason: "approach_unavailable" };
    if (retainedRingTarget || other === "varmahlid" || other === "saudarkrokur") {
      const target = retainedRingTarget ?? varmahlidEndpoint(ds.ring), saud = loadSaudarkrokurRegionDataset();
      for (const [suffix, fn] of [["direct", composeSouthViaNCut], ["via-holtavorduheidi", composeNorthViaNCut]]) {
        const g = forward ? fn(junction.ring, target, ds.ring) : fn(target, junction.ring, ds.ring);
        if (g.status !== "geometry_only") continue;
        let legs = forward ? [leg, { tier: 2, result: g }] : [{ tier: 2, result: g }, leg];
        if (other === "saudarkrokur") {
          const remote = localLeg(saud, forward ? saud.junction : saud.endpoint, forward ? saud.endpoint : saud.junction);
          if (!remote) continue;
          legs = forward ? [...legs, remote] : [remote, ...legs];
        }
        add(`${approach}:${suffix}`, assembleSnaefellsnesLegs(legs));
      }
    } else {
      const result = composeRetainedRingCandidates({ ds, junction, localLeg: leg, forward, other, contextForApproach });
      // Use ALL candidates: the approach-local distance filter is not the global rule.
      for (const [id, g] of result.candidates) add(`${approach}:${id}`, g);
    }
  }
  if (other === "saudarkrokur") {
    const saud = loadSaudarkrokurRegionDataset(), local = { lines: [...region.lines, ...saud.lines] };
    const leg = localLeg(local, forward ? region.endpoint : saud.endpoint, forward ? saud.endpoint : region.endpoint);
    if (leg) add("west76:direct", assembleSnaefellsnesLegs([leg]));
  }
  const sorted = [...candidates].sort((a, b) => a[1].lengthM - b[1].lengthM || a[0].localeCompare(b[0])), offered = [], seen = new Set();
  for (const [id, g] of sorted) {
    if (g.lengthM > sorted[0][1].lengthM + 100000) continue;
    const fingerprint = hash(g.coordinates.map(v => [v.x, v.y]));
    if (!seen.has(fingerprint)) { seen.add(fingerprint); offered.push(id); }
  }
  return { ok: true, ds, candidates, offered, default: offered[0] ?? null, datasetVersion: ds.ring.datasetVersion,
    snaefellsnesRegionVersion: ds.version, siglufjordurVersion: hash({ version: ds.version, approaches: region.approaches }),
  };
}
export function resolveSiglufjordurGeometry(from, to, option) {
  const opts = resolveSiglufjordurOptions(from, to);
  if (!opts.ok) return opts;
  if (!isValidSiglufjordurOption(option)) return { ok: false, reason: "invalid_option" };
  if (!opts.offered.includes(option)) return { ok: false, reason: "option_outside_distance_limit" };
  const g = finalizeRetainedNetworkGeometry(from, to, option, opts);
  return { ...g, siglufjordurVersion: opts.siglufjordurVersion,
    geometryId: hash({ base: g.geometryId, endpoint: opts.siglufjordurVersion }), junctionVersion: `siglufjordur-76-82:${option}:v1` };
}
export function siglufjordurForecastPoints(ids) { return snaefellsnesForecastPoints(ids, contextRegion()); }

export { contextRegion as loadSiglufjordurNetworkRegion };
