// #493: retained Road 75 approach from the approved Sauðárkrókur point.
import { loadSkagastrondRegionDataset } from "./skagastrondRegionDataset.js";
import crypto from "node:crypto";
import { loadSaudarkrokurRegionDataset } from "./saudarkrokurRegionDataset.js";
import { blonduosForecastPoint } from "./blonduosEndpoint.js";
import { isValidBlonduosOption } from "./blonduosNetworkRoute.js";
import { composeRetainedRingCandidates, loadHvammstangiNetworkRegion } from "./hvammstangiNetworkRoute.js";
import { composeGeometryPath } from "./geometryComposition.js";
import { SNAEFELLSNES_NETWORK_IDS, loadSnaefellsnesNetworkContext, finalizeRetainedNetworkGeometry, snaefellsnesForecastPoints } from "./snaefellsnesNetworkRoute.js";

const hash = value => crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 32);
export function isSaudarkrokurPair(from, to) {
  const other = from === "saudarkrokur" ? to : to === "saudarkrokur" ? from : null;
  return ["skagastrond", "blonduos", "hvammstangi", "sudavik", "bolungarvik", "thingeyri", "bildudalur", "reykholar", "drangsnes"].includes(other) || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export const isValidSaudarkrokurOption = isValidBlonduosOption;
export function saudarkrokurEndpoint() { return loadSaudarkrokurRegionDataset().endpoint; }

function contextRegion(approach) {
  const base = loadHvammstangiNetworkRegion(approach), skaga = loadSkagastrondRegionDataset(), local = loadSaudarkrokurRegionDataset(), point = blonduosForecastPoint();
  return { ...local, lines: [...base.lines, ...skaga.lines, ...local.lines], points: [...base.points, ...skaga.points, point, ...local.points],
    nameEnOverrides: { ...base.nameEnOverrides, ...local.nameEnOverrides },
    regionVersion: hash({ base: base.regionVersion, local: local.regionVersion, skaga: skaga.regionVersion, point }),
  };
}
export function saudarkrokurJunction(ring) {
  const local = loadSaudarkrokurRegionDataset().junction;
  const vertex = ring.lines.find(l => l.sourceId === 2734).vertices[0];
  const other = ring.lines.find(l => l.sourceId === 2477).vertices[1];
  const gapM = Math.hypot(local.x - vertex.x, local.y - vertex.y);
  if (vertex.x !== other.x || vertex.y !== other.y || gapM > .005) throw new Error("saudarkrokur_junction_gap");
  return { local, ring: vertex, gapM };
}
export function resolveSaudarkrokurOptions(from, to) {
  if (!isSaudarkrokurPair(from, to)) return { ok: false, reason: "unsupported_pair" };
  const ds = loadSnaefellsnesNetworkContext(contextRegion()), local = loadSaudarkrokurRegionDataset();
  const junction = saudarkrokurJunction(ds.ring), forward = from === "saudarkrokur", other = forward ? to : from;
  const raw = composeGeometryPath({ crs: "EPSG:3057", tier: 0, lines: local.lines, from: forward ? local.endpoint : junction.local, to: forward ? junction.local : local.endpoint });
  if (raw.status !== "geometry_only") return { ok: false, reason: raw.reason };
  const localLeg = { tier: 0, result: { ...raw, linesById: new Map(local.lines.map(l => [l.sourceId, l])) } };
  const { candidates, offered } = composeRetainedRingCandidates({ ds, junction, localLeg, forward, other, contextForApproach: contextRegion });
  return { ok: true, ds, candidates, offered, default: offered[0] ?? null, datasetVersion: ds.ring.datasetVersion,
    snaefellsnesRegionVersion: ds.version, saudarkrokurVersion: hash({ version: ds.version, junction }),
  };
}
export function resolveSaudarkrokurGeometry(from, to, option) {
  const opts = resolveSaudarkrokurOptions(from, to);
  if (!opts.ok) return opts;
  if (!isValidSaudarkrokurOption(option)) return { ok: false, reason: "invalid_option" };
  if (!opts.offered.includes(option)) return { ok: false, reason: "option_outside_distance_limit" };
  const g = finalizeRetainedNetworkGeometry(from, to, option, opts);
  return { ...g, saudarkrokurVersion: opts.saudarkrokurVersion,
    geometryId: hash({ base: g.geometryId, endpoint: opts.saudarkrokurVersion }),
    junctionVersion: `saudarkrokur-2717-2734v0:${option}:v1`,
  };
}
export function saudarkrokurForecastPoints(ids) { return snaefellsnesForecastPoints(ids, contextRegion()); }
