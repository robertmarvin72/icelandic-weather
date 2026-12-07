// #493: retained Dalvík vertex; no new road, town pivot or global point pool.
import crypto from "node:crypto";
import { dalvikEndpoint, dalvikForecastPoint } from "./dalvikEndpoint.js";
import { loadOlafsfjordurRegionDataset } from "./olafsfjordurRegionDataset.js";
import { siglufjordurEndpoint, isValidSiglufjordurOption, loadSiglufjordurNetworkRegion, composeSiglufjordurRetainedEndpoint } from "./siglufjordurNetworkRoute.js";
import { composeGeometryPath } from "./geometryComposition.js";
import { SNAEFELLSNES_NETWORK_IDS, loadSnaefellsnesNetworkContext, assembleSnaefellsnesLegs, finalizeRetainedNetworkGeometry, snaefellsnesForecastPoints } from "./snaefellsnesNetworkRoute.js";

const hash = value => crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 32);
export function isDalvikPair(from, to) {
  const other = from === "dalvik" ? to : to === "dalvik" ? from : null;
  return ["olafsfjordur", "siglufjordur", "varmahlid", "saudarkrokur", "skagastrond", "blonduos", "hvammstangi", "sudavik", "bolungarvik", "thingeyri", "bildudalur", "reykholar", "drangsnes"].includes(other) || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export function isValidDalvikOption(option) {
  return option === "mulagong" || option === "mulagong-hedinsfjordur" ||
    (typeof option === "string" && option.startsWith("dalvik:") && isValidSiglufjordurOption(option.slice(7)));
}
function contextRegion(approach) {
  const base = loadSiglufjordurNetworkRegion(approach), local = loadOlafsfjordurRegionDataset(), point = dalvikForecastPoint();
  const line = local.lines.find(l => l.sourceId === 15361), olafPoint = local.points.find(p => p.id === "olafsfjordur-route");
  return { ...base, lines: [...base.lines, line], points: [...base.points, olafPoint, point],
    regionVersion: hash({ base: base.regionVersion, local: local.regionVersion, point }) };
}
export function resolveDalvikOptions(from, to) {
  if (!isDalvikPair(from, to)) return { ok: false, reason: "unsupported_pair" };
  const retained = loadOlafsfjordurRegionDataset(), endpoint = dalvikEndpoint(retained), region = { ...retained, endpoint };
  const ds = loadSnaefellsnesNetworkContext(contextRegion()), other = from === "dalvik" ? to : from;
  let opts;
  if (other === "siglufjordur" || other === "olafsfjordur") {
    const forward = from === "dalvik", target = other === "siglufjordur" ? siglufjordurEndpoint() : retained.endpoint;
    const raw = composeGeometryPath({ crs: "EPSG:3057", tier: 0, lines: region.lines,
      from: forward ? endpoint : target, to: forward ? target : endpoint });
    if (raw.status !== "geometry_only") return { ok: false, reason: raw.reason };
    const g = assembleSnaefellsnesLegs([{ tier: 0, result: { ...raw, linesById: new Map(region.lines.map(l => [l.sourceId, l])) } }]);
    const id = other === "siglufjordur" ? "mulagong-hedinsfjordur" : "mulagong";
    opts = { ok: true, ds, candidates: new Map([[id, g]]), offered: [id], default: id,
      datasetVersion: ds.ring.datasetVersion, snaefellsnesRegionVersion: ds.version };
  } else {
    const base = composeSiglufjordurRetainedEndpoint(from, to, region, ds, contextRegion);
    if (!base.ok) return base;
    opts = { ...base, candidates: new Map([...base.candidates].map(([id, g]) => [`dalvik:${id}`, g])),
      offered: base.offered.map(id => `dalvik:${id}`), default: base.default ? `dalvik:${base.default}` : null };
  }
  return { ...opts, dalvikVersion: hash({ version: ds.version, endpoint }) };
}
export function resolveDalvikGeometry(from, to, option) {
  const opts = resolveDalvikOptions(from, to);
  if (!opts.ok) return opts;
  if (!isValidDalvikOption(option)) return { ok: false, reason: "invalid_option" };
  if (!opts.offered.includes(option)) return { ok: false, reason: "option_outside_distance_limit" };
  const g = finalizeRetainedNetworkGeometry(from, to, option, opts);
  return { ...g, dalvikVersion: opts.dalvikVersion, geometryId: hash({ base: g.geometryId, endpoint: opts.dalvikVersion }),
    junctionVersion: `dalvik-3567v0:${option}:v1` };
}
export function dalvikForecastPoints(ids) { return snaefellsnesForecastPoints(ids, contextRegion()); }

// Bounded context reuse for the selected Akureyri ring endpoint.
export { contextRegion as loadDalvikNetworkRegion };
