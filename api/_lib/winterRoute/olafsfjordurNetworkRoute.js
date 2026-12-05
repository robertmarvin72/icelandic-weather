// #493: one retained urban leg, reusing both Siglufjörður approaches.
import crypto from "node:crypto";
import { loadOlafsfjordurRegionDataset } from "./olafsfjordurRegionDataset.js";
import { siglufjordurEndpoint, isValidSiglufjordurOption, loadSiglufjordurNetworkRegion, composeSiglufjordurRetainedEndpoint } from "./siglufjordurNetworkRoute.js";
import { composeGeometryPath } from "./geometryComposition.js";
import { SNAEFELLSNES_NETWORK_IDS, loadSnaefellsnesNetworkContext, assembleSnaefellsnesLegs, finalizeRetainedNetworkGeometry, snaefellsnesForecastPoints } from "./snaefellsnesNetworkRoute.js";

const hash = value => crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 32);
export function isOlafsfjordurPair(from, to) {
  const other = from === "olafsfjordur" ? to : to === "olafsfjordur" ? from : null;
  return ["siglufjordur", "varmahlid", "saudarkrokur", "skagastrond", "blonduos", "hvammstangi", "sudavik", "bolungarvik", "thingeyri", "bildudalur", "reykholar", "drangsnes"].includes(other) || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export function isValidOlafsfjordurOption(option) { return option === "hedinsfjordur" || (typeof option === "string" && option.startsWith("olaf:") && isValidSiglufjordurOption(option.slice(5))); }
export function olafsfjordurEndpoint() { return loadOlafsfjordurRegionDataset().endpoint; }

function contextRegion(approach) {
  const base = loadSiglufjordurNetworkRegion(approach), local = loadOlafsfjordurRegionDataset();
  const line = local.lines.find(l => l.sourceId === 15361), point = local.points.find(p => p.id === "olafsfjordur-route");
  return { ...base, lines: [...base.lines, line], points: [...base.points, point],
    regionVersion: hash({ base: base.regionVersion, local: local.regionVersion }) };
}
export function resolveOlafsfjordurOptions(from, to) {
  if (!isOlafsfjordurPair(from, to)) return { ok: false, reason: "unsupported_pair" };
  const region = loadOlafsfjordurRegionDataset(), ds = loadSnaefellsnesNetworkContext(contextRegion());
  let opts;
  if (from === "siglufjordur" || to === "siglufjordur") {
    const forward = from === "olafsfjordur", target = siglufjordurEndpoint();
    const raw = composeGeometryPath({ crs: "EPSG:3057", tier: 0, lines: region.lines,
      from: forward ? region.endpoint : target, to: forward ? target : region.endpoint });
    if (raw.status !== "geometry_only") return { ok: false, reason: raw.reason };
    const g = assembleSnaefellsnesLegs([{ tier: 0, result: { ...raw, linesById: new Map(region.lines.map(l => [l.sourceId, l])) } }]);
    opts = { ok: true, ds, candidates: new Map([["hedinsfjordur", g]]), offered: ["hedinsfjordur"], default: "hedinsfjordur",
      datasetVersion: ds.ring.datasetVersion, snaefellsnesRegionVersion: ds.version };
  } else {
    const base = composeSiglufjordurRetainedEndpoint(from, to, region, ds, contextRegion);
    if (!base.ok) return base;
    opts = { ...base, candidates: new Map([...base.candidates].map(([id,g]) => [`olaf:${id}`,g])),
      offered: base.offered.map(id => `olaf:${id}`), default: base.default ? `olaf:${base.default}` : null };
  }
  return { ...opts, olafsfjordurVersion: hash({ version: ds.version, endpoint: region.endpoint }) };
}
export function resolveOlafsfjordurGeometry(from, to, option) {
  const opts = resolveOlafsfjordurOptions(from, to);
  if (!opts.ok) return opts;
  if (!isValidOlafsfjordurOption(option)) return { ok: false, reason: "invalid_option" };
  if (!opts.offered.includes(option)) return { ok: false, reason: "option_outside_distance_limit" };
  const g = finalizeRetainedNetworkGeometry(from, to, option, opts);
  return { ...g, olafsfjordurVersion: opts.olafsfjordurVersion,
    geometryId: hash({ base: g.geometryId, endpoint: opts.olafsfjordurVersion }), junctionVersion: `olafsfjordur-15361:${option}:v1` };
}
export function olafsfjordurForecastPoints(ids) { return snaefellsnesForecastPoints(ids, contextRegion()); }
