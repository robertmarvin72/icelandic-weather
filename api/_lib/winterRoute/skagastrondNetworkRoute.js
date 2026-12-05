// #493: only the retained western 74/73 approach; no guessed eastern bridge.
import crypto from "node:crypto";
import { loadSkagastrondRegionDataset } from "./skagastrondRegionDataset.js";
import { blonduosForecastPoint } from "./blonduosEndpoint.js";
import { isValidBlonduosOption } from "./blonduosNetworkRoute.js";
import { composeRetainedRingCandidates, loadHvammstangiNetworkRegion } from "./hvammstangiNetworkRoute.js";
import { composeGeometryPath } from "./geometryComposition.js";
import { SNAEFELLSNES_NETWORK_IDS, loadSnaefellsnesNetworkContext, finalizeRetainedNetworkGeometry, snaefellsnesForecastPoints } from "./snaefellsnesNetworkRoute.js";

const hash = value => crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 32);
export function isSkagastrondPair(from, to) {
  const other = from === "skagastrond" ? to : to === "skagastrond" ? from : null;
  return ["blonduos", "hvammstangi", "sudavik", "bolungarvik", "thingeyri", "bildudalur", "reykholar", "drangsnes"].includes(other) || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export const isValidSkagastrondOption = isValidBlonduosOption;
export function skagastrondEndpoint() { return loadSkagastrondRegionDataset().endpoint; }

function contextRegion(approach) {
  const base = loadHvammstangiNetworkRegion(approach), local = loadSkagastrondRegionDataset(), point = blonduosForecastPoint();
  return { ...local, lines: [...base.lines, ...local.lines], points: [...base.points, point, ...local.points],
    nameEnOverrides: { ...base.nameEnOverrides, ...local.nameEnOverrides },
    regionVersion: hash({ base: base.regionVersion, local: local.regionVersion, point }),
  };
}
export function skagastrondJunction(ring) {
  const local = loadSkagastrondRegionDataset().junction;
  const vertex = ring.lines.find(l => l.sourceId === 2423).vertices[1];
  const other = ring.lines.find(l => l.sourceId === 2456).vertices[0];
  const gapM = Math.hypot(local.x - vertex.x, local.y - vertex.y);
  if (vertex.x !== other.x || vertex.y !== other.y || gapM > .005) throw new Error("skagastrond_junction_gap");
  return { local, ring: vertex, gapM };
}
export function resolveSkagastrondOptions(from, to) {
  if (!isSkagastrondPair(from, to)) return { ok: false, reason: "unsupported_pair" };
  const ds = loadSnaefellsnesNetworkContext(contextRegion()), local = loadSkagastrondRegionDataset();
  const junction = skagastrondJunction(ds.ring), forward = from === "skagastrond", other = forward ? to : from;
  const raw = composeGeometryPath({ crs: "EPSG:3057", tier: 0, lines: local.lines, from: forward ? local.endpoint : junction.local, to: forward ? junction.local : local.endpoint });
  if (raw.status !== "geometry_only") return { ok: false, reason: raw.reason };
  const localLeg = { tier: 0, result: { ...raw, linesById: new Map(local.lines.map(l => [l.sourceId, l])) } };
  const { candidates, offered } = composeRetainedRingCandidates({ ds, junction, localLeg, forward, other, contextForApproach: contextRegion });
  return { ok: true, ds, candidates, offered, default: offered[0] ?? null, datasetVersion: ds.ring.datasetVersion,
    snaefellsnesRegionVersion: ds.version, skagastrondVersion: hash({ version: ds.version, junction }),
  };
}
export function resolveSkagastrondGeometry(from, to, option) {
  const opts = resolveSkagastrondOptions(from, to);
  if (!opts.ok) return opts;
  if (!isValidSkagastrondOption(option)) return { ok: false, reason: "invalid_option" };
  if (!opts.offered.includes(option)) return { ok: false, reason: "option_outside_distance_limit" };
  const g = finalizeRetainedNetworkGeometry(from, to, option, opts);
  return { ...g, skagastrondVersion: opts.skagastrondVersion,
    geometryId: hash({ base: g.geometryId, endpoint: opts.skagastrondVersion }),
    junctionVersion: `skagastrond-2421-2423v1:${option}:v1`,
  };
}
export function skagastrondForecastPoints(ids) { return snaefellsnesForecastPoints(ids, contextRegion()); }
