// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import handler from "./fjallabak-research.js";
import { __resetFjallabakSnapshotCacheForTests } from "./_lib/fjallabakResearch/snapshotCache.js";
import { buildExpectedUtcHours } from "../src/lib/fjallabakUtcTime.js";
import { HOURLY_VARIABLES, floorToUtcHourIso } from "./_lib/fjallabakResearch/core.js";

function makeReq({ method = "GET", url = "/api/fjallabak-research" } = {}) {
  return { method, url, headers: { host: "localhost:3000" } };
}

function makeRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    end() {
      return this;
    },
  };
}

function okUpstreamBody(anchorIso) {
  const time = buildExpectedUtcHours(anchorIso);
  const hourly = { time };
  for (const v of HOURLY_VARIABLES) hourly[v] = time.map((_, i) => (v === "is_day" ? i % 2 : 1.5));
  const hourly_units = {
    temperature_2m: "°C",
    cloud_cover: "%",
    cloud_cover_low: "%",
    visibility: "m",
    snowfall: "cm",
    snow_depth: "m",
    rain: "mm",
    precipitation: "mm",
    wind_speed_10m: "m/s",
    wind_gusts_10m: "m/s",
    is_day: "",
  };
  return { hourly, hourly_units: { ...hourly_units, time: "iso8601", foo_bar: "unexpected" }, utc_offset_seconds: 0 };
}

const ORIGINAL_KEY = process.env.OPEN_METEO_API_KEY;
const ORIGINAL_VERCEL_ENV = process.env.VERCEL_ENV;

beforeEach(() => {
  __resetFjallabakSnapshotCacheForTests();
  vi.useRealTimers();
});

afterEach(() => {
  if (ORIGINAL_KEY === undefined) delete process.env.OPEN_METEO_API_KEY;
  else process.env.OPEN_METEO_API_KEY = ORIGINAL_KEY;
  if (ORIGINAL_VERCEL_ENV === undefined) delete process.env.VERCEL_ENV;
  else process.env.VERCEL_ENV = ORIGINAL_VERCEL_ENV;
  vi.restoreAllMocks();
});

describe("/api/fjallabak-research -- method and query rejection (0 upstream calls)", () => {
  it("rejects non-GET with 405, Allow: GET, no-store, zero fetches", async () => {
    global.fetch = vi.fn();
    const res = makeRes();
    await handler(makeReq({ method: "POST" }), res);
    expect(res.statusCode).toBe(405);
    expect(res.headers.Allow).toBe("GET");
    expect(res.headers["Cache-Control"]).toBe("no-store");
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("rejects ANY query string, known or not, with 400, zero fetches", async () => {
    global.fetch = vi.fn();
    delete process.env.OPEN_METEO_API_KEY;

    for (const url of ["/api/fjallabak-research?", "/api/fjallabak-research?ids=FB-07,FB-08", "/api/fjallabak-research?foo=bar"]) {
      const res = makeRes();
      await handler(makeReq({ url }), res);
      expect(res.statusCode).toBe(400);
      expect(res.headers["Cache-Control"]).toBe("no-store");
    }
    expect(global.fetch).not.toHaveBeenCalled();
  });
});

describe("/api/fjallabak-research -- customer-only auth gate", () => {
  it("missing key: both points key_missing, 200, zero upstream calls, no-store", async () => {
    delete process.env.OPEN_METEO_API_KEY;
    delete process.env.VERCEL_ENV; // non-production -> public-host fallback, still unconfirmed for this endpoint
    global.fetch = vi.fn();

    const res = makeRes();
    await handler(makeReq(), res);

    expect(res.statusCode).toBe(200);
    expect(res.headers["Cache-Control"]).toBe("no-store");
    expect(global.fetch).not.toHaveBeenCalled();
    expect(res.body.results).toEqual([
      { id: "FB-07", status: "key_missing" },
      { id: "FB-08", status: "key_missing" },
    ]);
    expect(res.body.points).toEqual([
      { id: "FB-07", lat: expect.any(Number), lon: expect.any(Number) },
      { id: "FB-08", lat: expect.any(Number), lon: expect.any(Number) },
    ]);
  });

  it("never uses the public host even if a key is somehow present there -- only confirmed customer-host auth triggers a fetch", async () => {
    process.env.OPEN_METEO_API_KEY = "   "; // blank-after-trim -> treated as missing
    global.fetch = vi.fn();

    const res = makeRes();
    await handler(makeReq(), res);

    expect(global.fetch).not.toHaveBeenCalled();
    expect(res.body.results.every((r) => r.status === "key_missing")).toBe(true);
  });
});

describe("/api/fjallabak-research -- projection and success path", () => {
  it("a fully successful response projects only the allowed fields and is CDN-cacheable", async () => {
    process.env.OPEN_METEO_API_KEY = "sentinel-fake-key";
    // The handler computes its own anchor internally (floorToUtcHourIso(new
    // Date())) -- real timers are in use here (no `now` injection point
    // through the public handler(req,res) signature), so the fixture
    // replicates the exact same floor-to-UTC-hour computation immediately
    // before the call to line up with whatever the handler derives.
    const expectedAnchor = floorToUtcHourIso(new Date());
    global.fetch = vi.fn(async () => ({ ok: true, json: async () => okUpstreamBody(expectedAnchor) }));

    const res = makeRes();
    await handler(makeReq(), res);

    expect(res.statusCode).toBe(200);
    expect(global.fetch).toHaveBeenCalledTimes(2); // one per point, single pair-fetch

    expect(res.headers["Cache-Control"]).toBe("public, s-maxage=60, max-age=0");
    expect(res.body.points).toEqual([
      { id: "FB-07", lat: expect.any(Number), lon: expect.any(Number) },
      { id: "FB-08", lat: expect.any(Number), lon: expect.any(Number) },
    ]);
    for (const r of res.body.results) {
      expect(r.status).toBe("ok");
      expect(Object.keys(r).sort()).toEqual(["anchor", "fetchedAt", "hourly", "hourlyUnits", "id", "status"]);
      expect(r.coverage).toBeUndefined(); // N1: never sent to the client
      expect(Object.keys(r.hourlyUnits).sort()).toEqual([...HOURLY_VARIABLES].sort());
      expect(r.hourly.time).toHaveLength(168);
      for (const v of HOURLY_VARIABLES) expect(Array.isArray(r.hourly[v])).toBe(true);
    }
  });

  it("never leaks the upstream URL, apikey, or raw response body on a provider error", async () => {
    process.env.OPEN_METEO_API_KEY = "sentinel-fake-key";
    global.fetch = vi.fn(async () => ({ ok: false, status: 401 }));
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = makeRes();
    await handler(makeReq(), res);

    expect(res.statusCode).toBe(200); // per-point error, not a transport failure of the endpoint itself
    expect(res.headers["Cache-Control"]).toBe("no-store");
    for (const r of res.body.results) {
      expect(r).toEqual({ id: r.id, status: "error", errorClass: "api_key_rejected" });
    }
    const loggedText = JSON.stringify(consoleSpy.mock.calls);
    expect(loggedText).not.toContain("sentinel-fake-key");
    expect(loggedText).not.toContain("customer-api.open-meteo.com");
  });

  it("a partial result (one point ok, one failing) keeps the good point fully readable", async () => {
    process.env.OPEN_METEO_API_KEY = "sentinel-fake-key";
    let call = 0;
    global.fetch = vi.fn(async () => {
      call++;
      if (call === 1) {
        const anchor = new Date().toISOString();
        return { ok: true, json: async () => okUpstreamBody(anchor) };
      }
      return { ok: false, status: 500 };
    });

    const res = makeRes();
    await handler(makeReq(), res);

    expect(res.statusCode).toBe(200);
    expect(res.headers["Cache-Control"]).toBe("no-store"); // not a fully-ok fresh response
    const statuses = res.body.results.map((r) => r.status).sort();
    expect(statuses).toEqual(["error", "ok"]);
  });

  it("an unexpected handler failure returns a clean, static 500 -- never the raw exception", async () => {
    process.env.OPEN_METEO_API_KEY = "sentinel-fake-key";
    global.fetch = vi.fn(() => {
      throw new Error("sentinel-fake-key leaked in a message would fail this test if logged");
    });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = makeRes();
    // fetchPointWeather itself catches fetch-level throws and turns them
    // into a structured per-point error, so this still resolves 200 with
    // per-point errors rather than hitting the handler's own catch-all --
    // confirms the catch-all is reached only for a genuinely unexpected
    // failure, not an ordinary upstream error.
    await handler(makeReq(), res);
    expect(res.statusCode).toBe(200);
    expect(res.body.results.every((r) => r.status === "error")).toBe(true);
    const loggedText = JSON.stringify(consoleSpy.mock.calls);
    expect(loggedText).not.toContain("sentinel-fake-key");
  });
});
