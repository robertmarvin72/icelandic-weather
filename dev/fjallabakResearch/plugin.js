// dev/fjallabakResearch/plugin.js
//
// Ticket #507, D1 -- Vite dev-only middleware for the Fjallabak research
// prototype. `apply: "serve"` keeps this ENTIRELY out of `vite build`
// (confirmed by the build/dist scan in cc-report.md) -- it only exists
// while `vite dev`/`npm run dev` is running. Mounted at `/__research/
// fjallabak/...`, deliberately outside the existing `/api` proxy paths
// (vite.config.js sends `/api/forecast` to the public host and `/api/*`
// to a separate Vercel dev server -- neither is the right data path for
// this research flow, see docs/ai/tasks/ticket-507/approved-prompt-v1.md).
//
// G1: customer-only + process-env-only. The key is read exclusively via
// `resolveOpenMeteoAuth()` (api/_lib/openMeteoAuth.js, the SAME helper
// api/forecast.js uses) evaluated against `process.env` at request time --
// never `loadEnv`/`dotenv`/`.env*` files. This module requires BOTH
// `host === OPEN_METEO_CUSTOMER_HOST` AND a non-blank `apiKey`; anything
// else (missing key, or the helper's own public-host fallback, or its
// Production fail-closed branch) is treated uniformly as `key_missing` --
// zero upstream requests, no public-host fallback is ever used here.
//
// D2: the persisted verification budget (verificationBudget.js) only
// engages when `process.env.FJALLABAK_RESEARCH_VERIFY` is truthy -- set
// only by whoever starts this dev-server process, never by any client
// request (no header/query can toggle it). Ordinary owner demo use
// (flag unset) relies solely on the per-process in-memory cache in
// core.js -- no permanent marker, no cross-restart cap.
//
// #511, K5(iii): the shared validation/fetch core (core.js) now lives in
// api/_lib/fjallabakResearch/ so that the new production endpoint
// (api/fjallabak-research.js) and this DEV-only plugin import the exact
// SAME logic, never a duplicate. This is DEV importing FROM api/_lib,
// which is fine -- the reverse (production importing dev/) is forbidden
// and does not happen anywhere in this codebase. DEV's own private
// manifest flow, verification budget and process-lifetime anchor below
// are all unchanged by this move.

import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveOpenMeteoAuth } from "../../api/_lib/openMeteoAuth.js";
import { loadManifest } from "./manifest.js";
import { createVerificationBudget } from "./verificationBudget.js";
import { confirmCustomerAuth, createWeatherCache, fetchPointWeather, getOrCreateAnchorIso } from "../../api/_lib/fjallabakResearch/core.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MANIFEST_PATH = path.join(__dirname, "..", "..", ".local-artifacts", "ticket-507", "points-manifest.json");
const VERIFICATION_DIR = path.join(__dirname, "..", "..", ".local-artifacts", "ticket-507");
const BASE_PATH = "/__research/fjallabak";

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

export function fjallabakResearchPlugin() {
  const cache = createWeatherCache();
  const budget = createVerificationBudget({ dir: VERIFICATION_DIR });

  return {
    name: "fjallabak-research-dev",
    apply: "serve", // never active for `vite build` -- D1/D4

    configureServer(server) {
      server.middlewares.use(BASE_PATH, async (req, res) => {
        if (req.method !== "GET") {
          sendJson(res, 405, { error: "method_not_allowed" });
          return;
        }

        const url = new URL(req.url, "http://localhost");

        if (url.pathname === "/points" || url.pathname === "") {
          const manifest = loadManifest(MANIFEST_PATH);
          if (!manifest.ok) {
            // Sanitized: reason code only, never the manifest path/contents.
            console.error("fjallabak-research-dev: manifest unavailable", { reason: manifest.reason });
            sendJson(res, 404, { error: "manifest_unavailable" });
            return;
          }
          sendJson(res, 200, { points: manifest.points });
          return;
        }

        if (url.pathname === "/weather") {
          const manifest = loadManifest(MANIFEST_PATH);
          if (!manifest.ok) {
            sendJson(res, 404, { error: "manifest_unavailable" });
            return;
          }

          const idsParam = url.searchParams.get("ids") || "";
          const requestedIds = idsParam.split(",").map((s) => s.trim()).filter(Boolean);
          const knownIds = new Map(manifest.points.map((p) => [p.id, p]));

          if (requestedIds.length === 0 || requestedIds.some((id) => !knownIds.has(id))) {
            sendJson(res, 400, { error: "unknown_id" });
            return;
          }

          const auth = confirmCustomerAuth(resolveOpenMeteoAuth());
          const verify = Boolean(process.env.FJALLABAK_RESEARCH_VERIFY);
          const anchorIso = getOrCreateAnchorIso();

          const results = await Promise.all(
            requestedIds.map((id) => {
              const point = knownIds.get(id);
              return fetchPointWeather({
                id,
                lat: point.lat,
                lon: point.lon,
                auth,
                verify,
                budget,
                cache,
                fetchImpl: fetch,
                anchorIso,
              });
            })
          );

          sendJson(res, 200, { anchor: anchorIso, results });
          return;
        }

        sendJson(res, 404, { error: "not_found" });
      });
    },
  };
}
