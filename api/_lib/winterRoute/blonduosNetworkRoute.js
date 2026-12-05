// #493: a ring vertex needs no new road or synthetic zero-length approach.
import crypto from "node:crypto";
import { blonduosEndpoint, blonduosForecastPoint } from "./blonduosEndpoint.js";
import { composeRetainedRingCandidates, loadHvammstangiNetworkRegion } from "./hvammstangiNetworkRoute.js";
import { SNAEFELLSNES_NETWORK_IDS, loadSnaefellsnesNetworkContext, finalizeRetainedNetworkGeometry, snaefellsnesForecastPoints } from "./snaefellsnesNetworkRoute.js";

const OPTIONS = ["direct", "via-holtavorduheidi", "via-akureyri", "via-vegamot", "via-skogarstrond", "via-baulan", "via-hrutafjordur", "halfdan:via-baulan", "halfdan:via-hrutafjordur", "airport63:via-baulan", "airport63:via-hrutafjordur"];
const hash = value => crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 32);
export function isBlonduosPair(from, to) {
  const other = from === "blonduos" ? to : to === "blonduos" ? from : null;
  return ["hvammstangi", "sudavik", "bolungarvik", "thingeyri", "bildudalur", "reykholar", "drangsnes"].includes(other) || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export function isValidBlonduosOption(option) { return OPTIONS.includes(option); }

function contextRegion(approach) {
  const base = loadHvammstangiNetworkRegion(approach), point = blonduosForecastPoint();
  return { ...base, points: [...base.points, point], regionVersion: hash({ base: base.regionVersion, point }) };
}
export function resolveBlonduosOptions(from, to) {
  if (!isBlonduosPair(from, to)) return { ok: false, reason: "unsupported_pair" };
  const ds = loadSnaefellsnesNetworkContext(contextRegion()), endpoint = blonduosEndpoint(ds.ring);
  const forward = from === "blonduos", other = forward ? to : from;
  const { candidates, offered } = composeRetainedRingCandidates({ ds, junction: { ring: endpoint }, forward, other, contextForApproach: contextRegion });
  return { ok: true, ds, candidates, offered, default: offered[0] ?? null,
    datasetVersion: ds.ring.datasetVersion, snaefellsnesRegionVersion: ds.version,
    blonduosVersion: hash({ endpoint, version: ds.version, datasetVersion: ds.ring.datasetVersion }),
  };
}
export function resolveBlonduosGeometry(from, to, option) {
  const opts = resolveBlonduosOptions(from, to);
  if (!opts.ok) return opts;
  if (!isValidBlonduosOption(option)) return { ok: false, reason: "invalid_option" };
  if (!opts.offered.includes(option)) return { ok: false, reason: "option_outside_distance_limit" };
  const g = finalizeRetainedNetworkGeometry(from, to, option, opts);
  return { ...g, blonduosVersion: opts.blonduosVersion,
    geometryId: hash({ base: g.geometryId, endpoint: opts.blonduosVersion }),
    junctionVersion: `blonduos-2593v1:${option}:v1`,
  };
}
export function blonduosForecastPoints(ids) { return snaefellsnesForecastPoints(ids, contextRegion()); }
