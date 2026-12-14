// docs/ai/tasks/ticket-513/customer-probe/fb07-probe.mjs
//
// #513 -- one bounded customer-host probe for FB-07. See
// approved-prompt-v1.md in this directory for the full binding scope.
// At most ONE real HTTP attempt total for this ticket, gated by --live
// plus an atomic marker file; everything else is a dry run. Modeled on
// docs/ai/tasks/ticket-484/customer-grid-check/customer_grid_probe.py
// (read as a template only, never executed) -- same one-shot/marker/
// sanitized-error pattern, re-expressed in Node so FB-07's lat/lon can be
// imported directly from the existing dependency-free points.js catalog
// instead of re-parsing or translating it into Python.
//
// Never logs/stores a raw error message, stack, HTTP body, request URL,
// API key, or coordinate. raw_retained is always false -- only a sanitized
// coverage matrix and SHA256 of the response body are kept.

import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs/promises";
import crypto from "node:crypto";
import readline from "node:readline";

import { FJALLABAK_RESEARCH_POINTS } from "../../../../../api/_lib/fjallabakResearch/points.js";

export const HOST = "https://customer-api.open-meteo.com/v1/forecast";
export const POINT_ID = "FB-07";

// Exact order, no adaptive change (approved-prompt-v1.md). sunshine_duration
// is deliberately NOT requested in this round -- see the approved prompt.
export const HOURLY_VARS = [
  "temperature_2m", "cloud_cover", "cloud_cover_low", "visibility",
  "snowfall", "snow_depth", "rain", "precipitation", "wind_speed_10m",
  "wind_gusts_10m", "is_day", "wind_direction_10m", "direct_radiation",
  "diffuse_radiation",
];

export const UNITS = {
  temperature_2m: "°C", cloud_cover: "%", cloud_cover_low: "%",
  visibility: "m", snowfall: "cm", snow_depth: "m", rain: "mm",
  precipitation: "mm", wind_speed_10m: "m/s", wind_gusts_10m: "m/s",
  is_day: "", wind_direction_10m: "°", direct_radiation: "W/m²",
  diffuse_radiation: "W/m²",
};

const EXPECTED_HOURS = 168;
const BODY_LIMIT = 2 * 1024 * 1024;
const TOTAL_TIMEOUT_MS = 30000;

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, "../../../../..");
export const MARKER_PATH = path.join(
  REPO_ROOT, ".local-artifacts/ticket-513/customer-probe/fb07-customer-probe-sent.marker"
);
export const OUTPUT_JSON_PATH = path.join(SCRIPT_DIR, "probe-output.json");
export const OUTPUT_REPORT_PATH = path.join(SCRIPT_DIR, "probe-report.md");

export function getApprovedPoint(id = POINT_ID) {
  const point = FJALLABAK_RESEARCH_POINTS.find((p) => p.id === id);
  if (!point) throw new Error("point_not_found");
  const { lat, lon } = point;
  if (
    typeof lat !== "number" || typeof lon !== "number" ||
    !Number.isFinite(lat) || !Number.isFinite(lon) ||
    lat < -90 || lat > 90 || lon < -180 || lon > 180
  ) {
    throw new Error("point_range");
  }
  return { id: point.id, lat, lon };
}

// Half-open-free, exact axis: four whole previous UTC days + today + next
// two forecast days = 168 consecutive hours, matching past_days=4 &
// forecast_days=3. Same construction as the #484 Python template's
// expected_times(), re-expressed in JS.
export function expectedTimeAxis(nowUtc) {
  const dayStartMs = Date.UTC(nowUtc.getUTCFullYear(), nowUtc.getUTCMonth(), nowUtc.getUTCDate());
  const startMs = dayStartMs - 4 * 24 * 3600 * 1000;
  const out = [];
  for (let i = 0; i < EXPECTED_HOURS; i++) {
    out.push(new Date(startMs + i * 3600 * 1000).toISOString().slice(0, 16));
  }
  return out;
}

export function isValidValue(name, value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return false;
  if (name === "is_day") return Number.isInteger(value) && (value === 0 || value === 1);
  if (name === "cloud_cover" || name === "cloud_cover_low") return value >= 0 && value <= 100;
  if (name === "wind_direction_10m") return value >= 0 && value <= 360;
  if (name === "temperature_2m") return true; // finite, negative allowed
  return value >= 0; // snowfall/snow_depth/rain/precipitation/speed/gust/visibility/radiation
}

export function classifyStatus(status) {
  if (status >= 300 && status < 400) return "redirect_not_followed";
  if (status >= 400 && status < 500) return "http_client_error";
  if (status >= 500) return "http_server_error";
  return "http_unexpected_status";
}

export function cleanKey(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.replace(/^[ \t]+|[ \t]+$/g, "");
  if (!trimmed) return null;
  if (trimmed.includes('"') || trimmed.includes("'")) return null;
  for (const ch of trimmed) {
    const code = ch.codePointAt(0);
    if (code >= 128) return null; // non-ASCII
    if (/\s/.test(ch)) return null; // any internal whitespace
    if (code < 32 || code === 127) return null; // control chars
  }
  return trimmed;
}

export function resolveKeyFromEnv(env = process.env) {
  const raw = env.OPEN_METEO_API_KEY;
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  return trimmed ? trimmed : null;
}

function muteableInterface() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  const originalWrite = rl._writeToOutput.bind(rl);
  rl._writeToOutput = function (chunk) {
    if (!this.muted) originalWrite(chunk);
  };
  return rl;
}

function askHidden(rl, prompt) {
  return new Promise((resolve) => {
    process.stdout.write(prompt);
    rl.muted = true;
    rl.question("", (answer) => {
      rl.muted = false;
      resolve(answer);
    });
  });
}

// Owner-run-only: never invoked by an unmanned CC process (process.stdin.isTTY
// is false there, so this returns null immediately). Never accepts the key
// via CLI argument, piped stdin, environment file, or any logged value.
export async function promptForKeyTwice() {
  if (!process.stdin.isTTY) return null;
  const rl = muteableInterface();
  try {
    const first = await askHidden(rl, "Open-Meteo customer API key: ");
    process.stdout.write("\n");
    const second = await askHidden(rl, "Confirm key: ");
    process.stdout.write("\n");
    const a = cleanKey(first);
    const b = cleanKey(second);
    if (a === null || b === null || a !== b) return null;
    return a;
  } finally {
    rl.close();
  }
}

export async function checkAndCreateMarker(markerPath) {
  try {
    await fs.mkdir(path.dirname(markerPath), { recursive: true });
    await fs.writeFile(markerPath, JSON.stringify({ attempt_at_utc: new Date().toISOString() }), { flag: "wx" });
    return { created: true };
  } catch (err) {
    if (err && err.code === "EEXIST") return { created: false, reason: "marker_already_present" };
    return { created: false, reason: "marker_create_failed" };
  }
}

async function readLimitedBody(response, maxBytes, signal) {
  if (!response.body || typeof response.body.getReader !== "function") {
    const buf = Buffer.from(await response.arrayBuffer());
    if (buf.length > maxBytes) throw new Error("response_size_exceeded");
    return buf;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    if (signal?.aborted) {
      const e = new Error("aborted"); e.name = "AbortError"; throw e;
    }
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error("response_size_exceeded");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

export function analyzeCoverage(data, nowUtc) {
  if (!data || typeof data !== "object" || data.error) {
    return { verdict: "FAIL", error_class: "api_or_schema_error" };
  }
  const hourly = data.hourly;
  const units = data.hourly_units;
  if (!hourly || typeof hourly !== "object" || !units || typeof units !== "object") {
    return { verdict: "FAIL", error_class: "missing_hourly_schema" };
  }
  const times = hourly.time;
  const expected = expectedTimeAxis(nowUtc);
  const timeOk = Array.isArray(times) && times.length === expected.length &&
    times.every((t, i) => t === expected[i]);
  const offsetOk = data.utc_offset_seconds === 0;

  const coverage = [];
  let haveDirect = false, allZeroDirect = false;
  let haveDiffuse = false, allZeroDiffuse = false;
  let directionValues = [];

  for (const name of HOURLY_VARS) {
    const unit = UNITS[name];
    const valuesRaw = hourly[name];
    const present = Array.isArray(valuesRaw);
    const values = present ? valuesRaw : [];
    let nullCount = 0, validCount = 0, circular360Count = 0;
    for (const v of values) {
      if (v === null) { nullCount++; continue; }
      if (isValidValue(name, v)) {
        validCount++;
        if (name === "wind_direction_10m" && v === 360) circular360Count++;
      }
    }
    const invalidCount = values.length - nullCount - validCount;
    const unitOk = units[name] === unit;
    const entry = {
      variable: name,
      present,
      count: values.length,
      valid: validCount,
      null: nullCount,
      invalid: invalidCount,
      missing_slots: Math.max(0, EXPECTED_HOURS - values.length),
      actual_unit: unitOk ? unit : (typeof units[name] === "string" ? units[name] : "MISSING"),
      unit_ok: unitOk,
      coverage: values.length > 0 ? Number((validCount / EXPECTED_HOURS).toFixed(4)) : 0,
    };
    if (name === "wind_direction_10m") {
      entry.circular_360_count = circular360Count; // flagged, never clipped
      directionValues = values.filter((v) => typeof v === "number" && Number.isFinite(v));
    }
    if (name === "direct_radiation") {
      haveDirect = present && values.length > 0;
      allZeroDirect = haveDirect && values.every((v) => v === 0);
    }
    if (name === "diffuse_radiation") {
      haveDiffuse = present && values.length > 0;
      allZeroDiffuse = haveDiffuse && values.every((v) => v === 0);
    }
    coverage.push(entry);
  }

  const constantDirection = directionValues.length > 1 &&
    directionValues.every((v) => v === directionValues[0]);

  const complete = coverage.every((c) =>
    c.present && c.count === EXPECTED_HOURS && c.valid === EXPECTED_HOURS && c.unit_ok
  );

  return {
    verdict: complete && timeOk && offsetOk ? "PASS" : "PARTIAL",
    exact_168_utc_hour_axis: timeOk,
    utc_offset_zero: offsetOk,
    time_count: Array.isArray(times) ? times.length : 0,
    coverage,
    // Observation-only flags (N4): never auto-FAIL on these. HTTP 200 with a
    // full, correctly-unit'd axis of 168 valid zeros proves structural
    // availability, not meteorological truth/representativeness.
    all_zero_radiation: {
      direct_radiation: haveDirect ? allZeroDirect : "unknown",
      diffuse_radiation: haveDiffuse ? allZeroDiffuse : "unknown",
    },
    constant_direction: directionValues.length > 1 ? constantDirection : "unknown",
    model_run: "UNKNOWN",
    model_freshness: "UNKNOWN",
  };
}

function renderReport(final) {
  const lines = [
    "# #513 customer-probe -- probe-report.md",
    "",
    `point_id: ${final.point_id}`,
    `host_path (no query): ${final.host_path}`,
    `mode: ${final.mode}`,
    `calls: ${final.calls}`,
    `verdict: ${final.verdict}`,
    `error_class: ${final.error_class ?? "none"}`,
    `http_status: ${final.http_status ?? "n/a"}`,
    `requested_at_utc: ${final.requested_at_utc ?? "n/a"}`,
    `fetched_at_utc: ${final.fetched_at_utc ?? "n/a"}`,
    `utc_day_changed: ${final.utc_day_changed ?? "n/a"}`,
    `response_sha256: ${final.response_sha256 ?? "n/a"}`,
    `exact_168_utc_hour_axis: ${final.exact_168_utc_hour_axis ?? "n/a"}`,
    `utc_offset_zero: ${final.utc_offset_zero ?? "n/a"}`,
    `all_zero_radiation: ${JSON.stringify(final.all_zero_radiation ?? null)}`,
    `constant_direction: ${final.constant_direction ?? "n/a"}`,
    `raw_retained: ${final.raw_retained}`,
    "",
    "See probe-output.json for the full sanitized per-variable coverage matrix.",
    "No raw coordinate, key, request URL, or raw response body is recorded anywhere.",
    "",
  ];
  return lines.join("\n");
}

export async function run({
  live = false,
  promptKey = false,
  env = process.env,
  markerPath = MARKER_PATH,
  outputJsonPath = OUTPUT_JSON_PATH,
  outputReportPath = OUTPUT_REPORT_PATH,
  fetchImpl = globalThis.fetch,
  nowUtc = () => new Date(),
  getKeyInteractive = promptForKeyTwice,
} = {}) {
  const base = {
    point_id: POINT_ID,
    host_path: HOST,
    hourly_vars: HOURLY_VARS,
    calls: 0,
    mode: "fb07_customer_probe",
    raw_retained: false,
  };

  let point;
  try {
    point = getApprovedPoint(POINT_ID);
  } catch {
    return { ...base, verdict: "BLOCKED", error_class: "point_validation" };
  }

  if (!live) {
    return { ...base, verdict: "DRY_RUN", input_valid: true, variables: HOURLY_VARS.length };
  }

  let key = resolveKeyFromEnv(env);
  if (!key && promptKey) {
    key = await getKeyInteractive();
  }
  if (!key) {
    return { ...base, verdict: "BLOCKED", error_class: "key_gate_not_satisfied" };
  }

  const markerResult = await checkAndCreateMarker(markerPath);
  if (!markerResult.created) {
    key = null;
    return { ...base, verdict: "BLOCKED", error_class: markerResult.reason };
  }

  const requestedAt = nowUtc();
  const params = new URLSearchParams({
    latitude: String(point.lat),
    longitude: String(point.lon),
    hourly: HOURLY_VARS.join(","),
    past_days: "4",
    forecast_days: "3",
    timezone: "GMT",
    timeformat: "iso8601",
    temperature_unit: "celsius",
    wind_speed_unit: "ms",
    precipitation_unit: "mm",
    apikey: key,
  });
  const url = `${HOST}?${params.toString()}`;
  key = null; // never retained past this point

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TOTAL_TIMEOUT_MS);
  const final = { ...base, calls: 1, requested_at_utc: requestedAt.toISOString() };
  try {
    const response = await fetchImpl(url, { signal: controller.signal, redirect: "manual" });
    if (response.status >= 300 && response.status < 400) {
      final.verdict = "FAIL";
      final.error_class = "redirect_not_followed";
      final.http_status = response.status;
    } else if (response.status !== 200) {
      final.verdict = "FAIL";
      final.error_class = classifyStatus(response.status);
      final.http_status = response.status;
    } else {
      const raw = await readLimitedBody(response, BODY_LIMIT, controller.signal);
      final.http_status = 200;
      final.response_sha256 = crypto.createHash("sha256").update(raw).digest("hex");
      let data = null;
      try {
        data = JSON.parse(raw.toString("utf8"));
      } catch {
        final.verdict = "FAIL";
        final.error_class = "invalid_json";
      }
      if (data) {
        const fetchedAt = nowUtc();
        Object.assign(final, analyzeCoverage(data, requestedAt));
        final.fetched_at_utc = fetchedAt.toISOString();
        final.utc_day_changed = requestedAt.getUTCDate() !== fetchedAt.getUTCDate();
      }
    }
  } catch (err) {
    final.verdict = "FAIL";
    final.error_class = err && err.name === "AbortError" ? "network_timeout" :
      (err && err.message === "response_size_exceeded" ? "response_size_exceeded" : "network_or_local_error");
  } finally {
    clearTimeout(timer);
  }
  if (!final.verdict) {
    final.verdict = "FAIL";
    final.error_class = "unexpected_local_error";
  }
  try {
    await fs.writeFile(outputJsonPath, JSON.stringify(final, null, 2), "utf8");
    await fs.writeFile(outputReportPath, renderReport(final), "utf8");
  } catch {
    final.summary_write_error = true;
  }
  return final;
}

const isMain = (() => {
  try {
    const modulePath = fileURLToPath(import.meta.url);
    const entryPath = path.resolve(process.argv[1] ?? "");
    return process.platform === "win32"
      ? modulePath.toLowerCase() === entryPath.toLowerCase()
      : modulePath === entryPath;
  } catch {
    return false;
  }
})();

if (isMain) {
  const args = process.argv.slice(2);
  const live = args.includes("--live");
  const promptKey = args.includes("--prompt-key");
  run({ live, promptKey }).then((result) => {
    console.log(JSON.stringify({
      point_id: result.point_id, verdict: result.verdict, calls: result.calls,
      error_class: result.error_class ?? null,
    }));
    if (result.verdict === "FAIL" || result.verdict === "BLOCKED") process.exitCode = 1;
  }).catch(() => {
    console.log(JSON.stringify({ verdict: "FAIL", error_class: "local_error" }));
    process.exitCode = 1;
  });
}
