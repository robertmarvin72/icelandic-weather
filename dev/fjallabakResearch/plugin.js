// Local Fjallabak demo adapter (owner-approved #514 follow-up).
// Normal npm run dev returns the ten public points and forwards only the
// selected pair to the fixed production API, sharing its customer auth/cache.
// No local key is needed; this is not a direct public Open-Meteo fallback.
// Explicit FJALLABAK_RESEARCH_VERIFY mode retains the private two-point
// manifest, process-only key and persisted budget; no new IDs gain attempts.
// apply:serve keeps this middleware out of production builds.

import { FJALLABAK_RESEARCH_POINTS } from "../../api/_lib/fjallabakResearch/points.js";
import { canonicalPairKey } from "../../src/lib/fjallabakPair.js";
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
  let budget;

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

        // Owner-approved local production parity (#514 follow-up): normal
        // demo uses the public catalog and production data/cache. The private
        // manifest and persisted verification allowance remain verify-only.
        if (!process.env.FJALLABAK_RESEARCH_VERIFY) {
          if (url.pathname === "/points" || url.pathname === "") {
            sendJson(res, 200, { points: FJALLABAK_RESEARCH_POINTS });
            return;
          }
          if (url.pathname !== "/weather") {
            sendJson(res, 404, { error: "not_found" });
            return;
          }
          const entries = [...url.searchParams.entries()];
          const ids = (url.searchParams.get("ids") || "").split(",");
          const known = new Set(FJALLABAK_RESEARCH_POINTS.map((p) => p.id));
          if (entries.length !== 1 || entries[0][0] !== "ids" || ids.length !== 2 || ids[0] === ids[1] || ids.some((id) => !known.has(id))) {
            sendJson(res, 400, { error: "unknown_id" });
            return;
          }
          const query = new URLSearchParams({ ids: canonicalPairKey(...ids).split("|").join(",") });
          // No local credential needed: fixed same-product production API,
          // never a direct public-provider fallback or arbitrary proxy.
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 15000);
          try {
            const response = await fetch(`https://www.eltumvedrid.is/api/fjallabak-research?${query}`, { signal: controller.signal, redirect: "error" });
            if (!response.ok) throw new Error("unavailable");
            const body = await response.json();
            if (!Array.isArray(body.results) || body.results.length !== 2 || !body.anchor || body.results.some((r) => !ids.includes(r.id))) throw new Error("invalid_response");
            sendJson(res, 200, body);
          } catch {
            sendJson(res, 502, { error: "weather_unavailable" });
          } finally {
            clearTimeout(timer);
          }
          return;
        }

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
          budget ??= createVerificationBudget({ dir: VERIFICATION_DIR });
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
