// docs/ai/tasks/ticket-513/customer-probe/fb07-probe.test.mjs
//
// Native-runtime (bare `node`, never Vitest/Vite) offline tests for
// fb07-probe.mjs, run BEFORE the one real live attempt is ever used.
// Everything here uses synthetic coordinates/keys/bodies and a fake
// transport injected via fetchImpl -- no network call, no real marker
// file, no real output path is ever touched.

import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import {
  run, analyzeCoverage, expectedTimeAxis, isValidValue, classifyStatus,
  cleanKey, resolveKeyFromEnv, checkAndCreateMarker, getApprovedPoint,
  HOURLY_VARS, UNITS, HOST,
} from "./fb07-probe.mjs";

let passed = 0, failed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`PASS | ${name}`);
  } catch (err) {
    failed++;
    console.log(`FAIL | ${name}`);
    console.log(`      ${err.message}`);
  }
}
async function atest(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`PASS | ${name}`);
  } catch (err) {
    failed++;
    console.log(`FAIL | ${name}`);
    console.log(`      ${err.message}`);
  }
}

// ---------------------------------------------------------------------
// Fixed request-plan constants (N2/N4 of approved-prompt-v1.md)
// ---------------------------------------------------------------------

test("hourly variable list is the exact frozen order, 14 variables, no sunshine_duration", () => {
  assert.deepEqual(HOURLY_VARS, [
    "temperature_2m", "cloud_cover", "cloud_cover_low", "visibility",
    "snowfall", "snow_depth", "rain", "precipitation", "wind_speed_10m",
    "wind_gusts_10m", "is_day", "wind_direction_10m", "direct_radiation",
    "diffuse_radiation",
  ]);
  assert.equal(HOURLY_VARS.length, 14);
  assert.ok(!HOURLY_VARS.includes("sunshine_duration"));
});

test("host is the customer host, never the public host", () => {
  assert.equal(HOST, "https://customer-api.open-meteo.com/v1/forecast");
});

test("units table matches the approved prompt for every variable", () => {
  assert.deepEqual(UNITS, {
    temperature_2m: "°C", cloud_cover: "%", cloud_cover_low: "%",
    visibility: "m", snowfall: "cm", snow_depth: "m", rain: "mm",
    precipitation: "mm", wind_speed_10m: "m/s", wind_gusts_10m: "m/s",
    is_day: "", wind_direction_10m: "°", direct_radiation: "W/m²",
    diffuse_radiation: "W/m²",
  });
});

// ---------------------------------------------------------------------
// FB-07 point lookup (dependency-free points.js, approved public coords)
// ---------------------------------------------------------------------

test("FB-07 point resolves to finite, in-range lat/lon from the approved catalog", () => {
  const point = getApprovedPoint("FB-07");
  assert.equal(point.id, "FB-07");
  assert.ok(Number.isFinite(point.lat) && point.lat >= -90 && point.lat <= 90);
  assert.ok(Number.isFinite(point.lon) && point.lon >= -180 && point.lon <= 180);
});

test("an unknown point id throws point_not_found", () => {
  assert.throws(() => getApprovedPoint("FB-99"), /point_not_found/);
});

// ---------------------------------------------------------------------
// expectedTimeAxis -- 168-hour window anchored 4 days before "today"
// ---------------------------------------------------------------------

test("expectedTimeAxis returns exactly 168 consecutive hourly timestamps starting 4 days back", () => {
  const now = new Date(Date.UTC(2026, 11, 14, 17, 30, 0));
  const axis = expectedTimeAxis(now);
  assert.equal(axis.length, 168);
  assert.equal(axis[0], "2026-12-10T00:00");
  assert.equal(axis[23], "2026-12-10T23:00");
  assert.equal(axis[167], "2026-12-16T23:00");
});

// ---------------------------------------------------------------------
// isValidValue -- type/range rules per variable
// ---------------------------------------------------------------------

test("isValidValue rejects non-numbers, NaN, booleans, and strings uniformly", () => {
  assert.equal(isValidValue("temperature_2m", true), false);
  assert.equal(isValidValue("temperature_2m", "1"), false);
  assert.equal(isValidValue("temperature_2m", NaN), false);
  assert.equal(isValidValue("temperature_2m", Infinity), false);
});

test("temperature_2m allows negative values", () => {
  assert.equal(isValidValue("temperature_2m", -14.3), true);
});

test("cloud_cover/cloud_cover_low must be within 0..100", () => {
  assert.equal(isValidValue("cloud_cover", 100), true);
  assert.equal(isValidValue("cloud_cover", 101), false);
  assert.equal(isValidValue("cloud_cover", -1), false);
});

test("is_day must be the integer 0 or 1, not a boolean or 0.5", () => {
  assert.equal(isValidValue("is_day", 0), true);
  assert.equal(isValidValue("is_day", 1), true);
  assert.equal(isValidValue("is_day", 0.5), false);
  assert.equal(isValidValue("is_day", true), false);
});

test("wind_direction_10m allows the full 0..360 range, including exactly 360", () => {
  assert.equal(isValidValue("wind_direction_10m", 0), true);
  assert.equal(isValidValue("wind_direction_10m", 360), true);
  assert.equal(isValidValue("wind_direction_10m", 361), false);
  assert.equal(isValidValue("wind_direction_10m", -1), false);
});

test("non-temperature variables (snowfall/rain/wind/radiation/visibility) reject negatives", () => {
  assert.equal(isValidValue("snowfall", -0.1), false);
  assert.equal(isValidValue("direct_radiation", -5), false);
  assert.equal(isValidValue("direct_radiation", 0), true);
});

// ---------------------------------------------------------------------
// analyzeCoverage -- full matrix, synthetic data only
// ---------------------------------------------------------------------

function buildGoodHourly(now) {
  const axis = expectedTimeAxis(now);
  const hourly = { time: axis };
  for (const name of HOURLY_VARS) {
    hourly[name] = axis.map((_, i) => {
      if (name === "is_day") return i % 24 < 12 ? 1 : 0;
      if (name === "wind_direction_10m") return (i * 10) % 360;
      if (name === "temperature_2m") return -5 + (i % 10);
      if (name === "direct_radiation" || name === "diffuse_radiation") return i % 24 < 12 ? 50 : 0;
      return 0;
    });
  }
  return hourly;
}

test("a complete, correctly-unit'd 14x168 response is PASS", () => {
  const now = new Date(Date.UTC(2026, 11, 14, 12, 0, 0));
  const data = { utc_offset_seconds: 0, hourly: buildGoodHourly(now), hourly_units: { ...UNITS } };
  const out = analyzeCoverage(data, now);
  assert.equal(out.verdict, "PASS");
  assert.equal(out.exact_168_utc_hour_axis, true);
  assert.equal(out.utc_offset_zero, true);
  assert.equal(out.coverage.length, 14);
  for (const c of out.coverage) {
    assert.equal(c.count, 168);
    assert.equal(c.valid, 168);
    assert.equal(c.unit_ok, true);
    assert.equal(c.missing_slots, 0);
  }
});

test("a missing variable (not present at all) is PARTIAL with present=false, missing_slots=168", () => {
  const now = new Date(Date.UTC(2026, 11, 14, 12, 0, 0));
  const hourly = buildGoodHourly(now);
  delete hourly.direct_radiation;
  const data = { utc_offset_seconds: 0, hourly, hourly_units: { ...UNITS } };
  const out = analyzeCoverage(data, now);
  assert.equal(out.verdict, "PARTIAL");
  const entry = out.coverage.find((c) => c.variable === "direct_radiation");
  assert.equal(entry.present, false);
  assert.equal(entry.missing_slots, 168);
});

test("a null slot is excluded from valid/invalid and counted as null, never coerced", () => {
  const now = new Date(Date.UTC(2026, 11, 14, 12, 0, 0));
  const hourly = buildGoodHourly(now);
  hourly.rain[5] = null;
  const data = { utc_offset_seconds: 0, hourly, hourly_units: { ...UNITS } };
  const out = analyzeCoverage(data, now);
  const entry = out.coverage.find((c) => c.variable === "rain");
  assert.equal(entry.null, 1);
  assert.equal(entry.valid, 167);
  assert.equal(entry.invalid, 0);
  assert.equal(out.verdict, "PARTIAL");
});

test("a boolean/string/NaN slot is excluded from valid, counted as invalid, never coerced", () => {
  const now = new Date(Date.UTC(2026, 11, 14, 12, 0, 0));
  const hourly = buildGoodHourly(now);
  hourly.wind_speed_10m[0] = true;
  hourly.wind_speed_10m[1] = "3.5";
  hourly.wind_speed_10m[2] = NaN;
  const data = { utc_offset_seconds: 0, hourly, hourly_units: { ...UNITS } };
  const out = analyzeCoverage(data, now);
  const entry = out.coverage.find((c) => c.variable === "wind_speed_10m");
  assert.equal(entry.invalid, 3);
  assert.equal(entry.null, 0);
  assert.equal(entry.valid, 165);
});

test("a wrong declared unit marks unit_ok=false and forces PARTIAL even if values are valid", () => {
  const now = new Date(Date.UTC(2026, 11, 14, 12, 0, 0));
  const hourly = buildGoodHourly(now);
  const units = { ...UNITS, rain: "inch" };
  const data = { utc_offset_seconds: 0, hourly, hourly_units: units };
  const out = analyzeCoverage(data, now);
  const entry = out.coverage.find((c) => c.variable === "rain");
  assert.equal(entry.unit_ok, false);
  assert.equal(out.verdict, "PARTIAL");
});

test("a duplicated timestamp breaks the exact-axis check", () => {
  const now = new Date(Date.UTC(2026, 11, 14, 12, 0, 0));
  const hourly = buildGoodHourly(now);
  hourly.time[1] = hourly.time[0];
  const data = { utc_offset_seconds: 0, hourly, hourly_units: { ...UNITS } };
  const out = analyzeCoverage(data, now);
  assert.equal(out.exact_168_utc_hour_axis, false);
  assert.equal(out.verdict, "PARTIAL");
});

test("a missing hour (167-length axis) breaks the exact-axis check", () => {
  const now = new Date(Date.UTC(2026, 11, 14, 12, 0, 0));
  const hourly = buildGoodHourly(now);
  hourly.time.splice(10, 1);
  const data = { utc_offset_seconds: 0, hourly, hourly_units: { ...UNITS } };
  const out = analyzeCoverage(data, now);
  assert.equal(out.exact_168_utc_hour_axis, false);
  assert.equal(out.time_count, 167);
});

test("a non-hour-spaced or malformed timestamp breaks the exact-axis check", () => {
  const now = new Date(Date.UTC(2026, 11, 14, 12, 0, 0));
  const hourly = buildGoodHourly(now);
  hourly.time[50] = "not-a-real-timestamp";
  const data = { utc_offset_seconds: 0, hourly, hourly_units: { ...UNITS } };
  const out = analyzeCoverage(data, now);
  assert.equal(out.exact_168_utc_hour_axis, false);
});

test("a nonzero utc_offset_seconds forces PARTIAL even with a perfect axis", () => {
  const now = new Date(Date.UTC(2026, 11, 14, 12, 0, 0));
  const hourly = buildGoodHourly(now);
  const data = { utc_offset_seconds: 3600, hourly, hourly_units: { ...UNITS } };
  const out = analyzeCoverage(data, now);
  assert.equal(out.utc_offset_zero, false);
  assert.equal(out.verdict, "PARTIAL");
});

test("missing hourly/hourly_units schema is FAIL, not PARTIAL", () => {
  const out = analyzeCoverage({ utc_offset_seconds: 0 }, new Date());
  assert.equal(out.verdict, "FAIL");
  assert.equal(out.error_class, "missing_hourly_schema");
});

test("an explicit API error payload is FAIL", () => {
  const out = analyzeCoverage({ error: true, reason: "synthetic" }, new Date());
  assert.equal(out.verdict, "FAIL");
  assert.equal(out.error_class, "api_or_schema_error");
});

test("all-168-zero radiation is a flag, not an automatic FAIL (structural availability only)", () => {
  const now = new Date(Date.UTC(2026, 11, 14, 12, 0, 0));
  const hourly = buildGoodHourly(now);
  hourly.direct_radiation = hourly.direct_radiation.map(() => 0);
  hourly.diffuse_radiation = hourly.diffuse_radiation.map(() => 0);
  const data = { utc_offset_seconds: 0, hourly, hourly_units: { ...UNITS } };
  const out = analyzeCoverage(data, now);
  assert.equal(out.all_zero_radiation.direct_radiation, true);
  assert.equal(out.all_zero_radiation.diffuse_radiation, true);
  assert.equal(out.verdict, "PASS"); // still structurally complete/valid
});

test("a constant wind direction across all hours sets constant_direction=true", () => {
  const now = new Date(Date.UTC(2026, 11, 14, 12, 0, 0));
  const hourly = buildGoodHourly(now);
  hourly.wind_direction_10m = hourly.wind_direction_10m.map(() => 90);
  const data = { utc_offset_seconds: 0, hourly, hourly_units: { ...UNITS } };
  const out = analyzeCoverage(data, now);
  assert.equal(out.constant_direction, true);
});

test("an exact 360 direction value is flagged as circular-equivalent, never clipped to 0", () => {
  const now = new Date(Date.UTC(2026, 11, 14, 12, 0, 0));
  const hourly = buildGoodHourly(now);
  hourly.wind_direction_10m[3] = 360;
  const data = { utc_offset_seconds: 0, hourly, hourly_units: { ...UNITS } };
  const out = analyzeCoverage(data, now);
  const entry = out.coverage.find((c) => c.variable === "wind_direction_10m");
  assert.equal(entry.circular_360_count, 1);
  assert.equal(entry.valid, 168); // 360 itself still counts as valid, not discarded
});

// ---------------------------------------------------------------------
// classifyStatus / cleanKey / resolveKeyFromEnv
// ---------------------------------------------------------------------

test("classifyStatus buckets status codes into fixed sanitized categories", () => {
  assert.equal(classifyStatus(302), "redirect_not_followed");
  assert.equal(classifyStatus(400), "http_client_error");
  assert.equal(classifyStatus(429), "http_client_error");
  assert.equal(classifyStatus(500), "http_server_error");
  assert.equal(classifyStatus(503), "http_server_error");
});

test("cleanKey trims outer whitespace, rejects quotes/control/internal-whitespace/non-ASCII", () => {
  assert.equal(cleanKey("  abc123  "), "abc123");
  assert.equal(cleanKey(""), null);
  assert.equal(cleanKey("   "), null);
  assert.equal(cleanKey("ab c"), null);
  assert.equal(cleanKey("ab\tc"), null);
  assert.equal(cleanKey("café"), null);
  assert.equal(cleanKey("ab\x07c"), null);
  assert.equal(cleanKey('ab"c'), null);
});

test("resolveKeyFromEnv treats whitespace-only or missing as absent, never as a valid key", () => {
  assert.equal(resolveKeyFromEnv({}), null);
  assert.equal(resolveKeyFromEnv({ OPEN_METEO_API_KEY: "   " }), null);
  assert.equal(resolveKeyFromEnv({ OPEN_METEO_API_KEY: " real-looking-value " }), "real-looking-value");
});

// ---------------------------------------------------------------------
// checkAndCreateMarker -- atomic exclusive-create, never real paths
// ---------------------------------------------------------------------

await atest("checkAndCreateMarker creates the marker once and refuses a second create", async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "fb07-probe-marker-"));
  try {
    const markerPath = path.join(tmpDir, "nested", "marker.json");
    const first = await checkAndCreateMarker(markerPath);
    assert.equal(first.created, true);
    const second = await checkAndCreateMarker(markerPath);
    assert.equal(second.created, false);
    assert.equal(second.reason, "marker_already_present");
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------
// run() -- full orchestration with a fake transport, never real network
// ---------------------------------------------------------------------

function fakeResponseFromText(status, bodyText) {
  const buf = Buffer.from(bodyText, "utf8");
  let sent = false;
  return {
    status,
    body: {
      getReader() {
        return {
          read: async () => {
            if (sent) return { done: true, value: undefined };
            sent = true;
            return { done: false, value: buf };
          },
          cancel: async () => {},
        };
      },
    },
    arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
  };
}

function fakeResponseFromChunks(status, chunks) {
  let i = 0;
  return {
    status,
    body: {
      getReader() {
        return {
          read: async () => {
            if (i >= chunks.length) return { done: true, value: undefined };
            return { done: false, value: chunks[i++] };
          },
          cancel: async () => {},
        };
      },
    },
  };
}

async function withTmpPaths(fn) {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "fb07-probe-run-"));
  try {
    await fn({
      markerPath: path.join(tmpDir, "marker.json"),
      outputJsonPath: path.join(tmpDir, "probe-output.json"),
      outputReportPath: path.join(tmpDir, "probe-report.md"),
    });
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

await atest("run() with live=false is a DRY_RUN, 0 calls, no fetch invoked", async () => {
  let fetchCalls = 0;
  await withTmpPaths(async (paths) => {
    const result = await run({ live: false, fetchImpl: async () => { fetchCalls++; }, ...paths });
    assert.equal(result.verdict, "DRY_RUN");
    assert.equal(result.calls, 0);
  });
  assert.equal(fetchCalls, 0);
});

await atest("run() with live=true, no key in env, promptKey=false is BLOCKED, 0 calls", async () => {
  let fetchCalls = 0;
  await withTmpPaths(async (paths) => {
    const result = await run({ live: true, promptKey: false, env: {}, fetchImpl: async () => { fetchCalls++; }, ...paths });
    assert.equal(result.verdict, "BLOCKED");
    assert.equal(result.error_class, "key_gate_not_satisfied");
    assert.equal(result.calls, 0);
  });
  assert.equal(fetchCalls, 0);
});

await atest("run() refuses to call out when a marker already exists -- 0 extra calls", async () => {
  let fetchCalls = 0;
  await withTmpPaths(async (paths) => {
    await fs.writeFile(paths.markerPath, JSON.stringify({ attempt_at_utc: "pre-existing" }));
    const result = await run({
      live: true, promptKey: false, env: { OPEN_METEO_API_KEY: "synthetic-test-value-not-real" },
      fetchImpl: async () => { fetchCalls++; return fakeResponseFromText(200, "{}"); },
      ...paths,
    });
    assert.equal(result.verdict, "BLOCKED");
    assert.equal(result.error_class, "marker_already_present");
    assert.equal(result.calls, 0);
  });
  assert.equal(fetchCalls, 0);
});

await atest("run() makes exactly 1 call and reports PASS for a full, valid synthetic body", async () => {
  let fetchCalls = 0;
  const now = new Date(Date.UTC(2026, 11, 14, 12, 0, 0));
  await withTmpPaths(async (paths) => {
    const hourly = buildGoodHourly(now);
    const body = JSON.stringify({ utc_offset_seconds: 0, latitude: 63.9, longitude: -19.1, hourly, hourly_units: { ...UNITS } });
    const result = await run({
      live: true, promptKey: false, env: { OPEN_METEO_API_KEY: "synthetic-test-value-not-real" },
      nowUtc: () => now,
      fetchImpl: async (url, opts) => { fetchCalls++; assert.ok(opts.signal); return fakeResponseFromText(200, body); },
      ...paths,
    });
    assert.equal(result.calls, 1);
    assert.equal(result.verdict, "PASS");
    assert.equal(result.http_status, 200);
    assert.ok(result.response_sha256);
    const written = JSON.parse(await fs.readFile(paths.outputJsonPath, "utf8"));
    assert.equal(written.verdict, "PASS");
  });
  assert.equal(fetchCalls, 1);
});

await atest("run() classifies a 500 response as FAIL/http_server_error, exactly 1 call, never retried", async () => {
  let fetchCalls = 0;
  await withTmpPaths(async (paths) => {
    const result = await run({
      live: true, promptKey: false, env: { OPEN_METEO_API_KEY: "synthetic-test-value-not-real" },
      fetchImpl: async () => { fetchCalls++; return { status: 500, body: null, arrayBuffer: async () => new ArrayBuffer(0) }; },
      ...paths,
    });
    assert.equal(result.verdict, "FAIL");
    assert.equal(result.error_class, "http_server_error");
    assert.equal(result.calls, 1);
  });
  assert.equal(fetchCalls, 1);
});

await atest("run() classifies a 429 response as FAIL/http_client_error", async () => {
  await withTmpPaths(async (paths) => {
    const result = await run({
      live: true, promptKey: false, env: { OPEN_METEO_API_KEY: "synthetic-test-value-not-real" },
      fetchImpl: async () => ({ status: 429, body: null, arrayBuffer: async () => new ArrayBuffer(0) }),
      ...paths,
    });
    assert.equal(result.verdict, "FAIL");
    assert.equal(result.error_class, "http_client_error");
  });
});

await atest("run() never auto-follows a redirect; a 3xx is classified and stopped", async () => {
  let fetchCalls = 0;
  await withTmpPaths(async (paths) => {
    const result = await run({
      live: true, promptKey: false, env: { OPEN_METEO_API_KEY: "synthetic-test-value-not-real" },
      fetchImpl: async (url, opts) => { fetchCalls++; assert.equal(opts.redirect, "manual"); return { status: 302, body: null, arrayBuffer: async () => new ArrayBuffer(0) }; },
      ...paths,
    });
    assert.equal(result.verdict, "FAIL");
    assert.equal(result.error_class, "redirect_not_followed");
  });
  assert.equal(fetchCalls, 1);
});

await atest("run() classifies an unparseable body as FAIL/invalid_json", async () => {
  await withTmpPaths(async (paths) => {
    const result = await run({
      live: true, promptKey: false, env: { OPEN_METEO_API_KEY: "synthetic-test-value-not-real" },
      fetchImpl: async () => fakeResponseFromText(200, "not-json{{{"),
      ...paths,
    });
    assert.equal(result.verdict, "FAIL");
    assert.equal(result.error_class, "invalid_json");
  });
});

await atest("run() enforces the 2MiB body cap and classifies it as response_size_exceeded", async () => {
  await withTmpPaths(async (paths) => {
    const bigChunk = Buffer.alloc(1024 * 1024 + 10, 0x41);
    const result = await run({
      live: true, promptKey: false, env: { OPEN_METEO_API_KEY: "synthetic-test-value-not-real" },
      fetchImpl: async () => fakeResponseFromChunks(200, [bigChunk, bigChunk]),
      ...paths,
    });
    assert.equal(result.verdict, "FAIL");
    assert.equal(result.error_class, "response_size_exceeded");
  });
});

await atest("run() classifies a thrown AbortError as FAIL/network_timeout", async () => {
  await withTmpPaths(async (paths) => {
    const result = await run({
      live: true, promptKey: false, env: { OPEN_METEO_API_KEY: "synthetic-test-value-not-real" },
      fetchImpl: async () => { const e = new Error("synthetic abort, not a real network event"); e.name = "AbortError"; throw e; },
      ...paths,
    });
    assert.equal(result.verdict, "FAIL");
    assert.equal(result.error_class, "network_timeout");
    assert.equal(result.calls, 1);
  });
});

await atest("run() never includes the key, coordinates, or request URL in its sanitized output", async () => {
  await withTmpPaths(async (paths) => {
    const now = new Date(Date.UTC(2026, 11, 14, 12, 0, 0));
    const hourly = buildGoodHourly(now);
    const body = JSON.stringify({ utc_offset_seconds: 0, hourly, hourly_units: { ...UNITS } });
    const result = await run({
      live: true, promptKey: false, env: { OPEN_METEO_API_KEY: "synthetic-test-value-not-real-12345" },
      nowUtc: () => now,
      fetchImpl: async () => fakeResponseFromText(200, body),
      ...paths,
    });
    const dumped = JSON.stringify(result);
    assert.ok(!dumped.includes("synthetic-test-value-not-real-12345"));
    assert.ok(!dumped.includes("apikey"));
    assert.ok(!dumped.includes(HOST + "?"));
    assert.equal(result.raw_retained, false);
  });
});

console.log(`\n${passed}/${passed + failed} tests passed.`);
if (failed > 0) process.exitCode = 1;
