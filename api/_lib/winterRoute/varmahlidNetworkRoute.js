// #493: ring endpoint, with the existing Road 75 leg for Sauðárkrókur.
import crypto from "node:crypto";
import { varmahlidEndpoint, varmahlidForecastPoint } from "./varmahlidEndpoint.js";
import { blonduosForecastPoint } from "./blonduosEndpoint.js";
import { isValidBlonduosOption } from "./blonduosNetworkRoute.js";
import { loadSkagastrondRegionDataset } from "./skagastrondRegionDataset.js";
import { loadSaudarkrokurRegionDataset } from "./saudarkrokurRegionDataset.js";
import { composeRetainedRingCandidates, loadHvammstangiNetworkRegion } from "./hvammstangiNetworkRoute.js";
import { composeGeometryPath } from "./geometryComposition.js";
import { SNAEFELLSNES_NETWORK_IDS, loadSnaefellsnesNetworkContext, assembleSnaefellsnesLegs, finalizeRetainedNetworkGeometry, snaefellsnesForecastPoints } from "./snaefellsnesNetworkRoute.js";

const hash = value => crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 32);
export function isVarmahlidPair(from, to) {
  const other = from === "varmahlid" ? to : to === "varmahlid" ? from : null;
  return ["saudarkrokur", "skagastrond", "blonduos", "hvammstangi", "sudavik", "bolungarvik", "thingeyri", "bildudalur", "reykholar", "drangsnes"].includes(other) || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export const isValidVarmahlidOption = isValidBlonduosOption;

function contextRegion(approach, localOnly = false) {
  const base = loadHvammstangiNetworkRegion(approach), skaga = loadSkagastrondRegionDataset(), saud = loadSaudarkrokurRegionDataset();
  const points = [blonduosForecastPoint(), varmahlidForecastPoint(localOnly)];
  return { ...base, lines: [...base.lines, ...skaga.lines, ...saud.lines],
    points: [...base.points, ...skaga.points, ...saud.points, ...points],
    nameEnOverrides: { ...base.nameEnOverrides, ...skaga.nameEnOverrides, ...saud.nameEnOverrides },
    regionVersion: hash({ base: base.regionVersion, skaga: skaga.regionVersion, saud: saud.regionVersion, points }),
  };
}
export function resolveVarmahlidOptions(from, to) {
  if (!isVarmahlidPair(from, to)) return { ok: false, reason: "unsupported_pair" };
  const forward = from === "varmahlid", other = forward ? to : from, localOnly = other === "saudarkrokur";
  const ds = loadSnaefellsnesNetworkContext(contextRegion(undefined, localOnly)), endpoint = varmahlidEndpoint(ds.ring);
  let candidates, offered;
  if (localOnly) {
    const local = loadSaudarkrokurRegionDataset();
    const raw = composeGeometryPath({ crs: "EPSG:3057", tier: 0, lines: local.lines,
      from: forward ? local.junction : local.endpoint, to: forward ? local.endpoint : local.junction });
    if (raw.status !== "geometry_only") return { ok: false, reason: raw.reason };
    const g = assembleSnaefellsnesLegs([{ tier: 0, result: { ...raw, linesById: new Map(local.lines.map(l => [l.sourceId, l])) } }]);
    candidates = new Map([["direct", g]]); offered = ["direct"];
  } else ({ candidates, offered } = composeRetainedRingCandidates({ ds, junction: { ring: endpoint }, forward, other, contextForApproach: contextRegion }));
  return { ok: true, ds, candidates, offered, default: offered[0] ?? null,
    datasetVersion: ds.ring.datasetVersion, snaefellsnesRegionVersion: ds.version,
    varmahlidVersion: hash({ endpoint, version: ds.version, datasetVersion: ds.ring.datasetVersion }),
  };
}
export function resolveVarmahlidGeometry(from, to, option) {
  const opts = resolveVarmahlidOptions(from, to);
  if (!opts.ok) return opts;
  if (!isValidVarmahlidOption(option)) return { ok: false, reason: "invalid_option" };
  if (!opts.offered.includes(option)) return { ok: false, reason: "option_outside_distance_limit" };
  const g = finalizeRetainedNetworkGeometry(from, to, option, opts);
  return { ...g, varmahlidVersion: opts.varmahlidVersion,
    geometryId: hash({ base: g.geometryId, endpoint: opts.varmahlidVersion }),
    junctionVersion: `varmahlid-2477v1:${option}:v1`,
  };
}
export function varmahlidForecastPoints(ids, localOnly = false) { return snaefellsnesForecastPoints(ids, contextRegion(undefined, localOnly)); }
