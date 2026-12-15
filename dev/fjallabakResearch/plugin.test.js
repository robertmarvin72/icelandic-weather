// dev/fjallabakResearch/plugin.test.js
//
// Ticket #512, M1/C4 -- DEV's private two-point manifest/verification-
// budget flow is explicitly UNCHANGED by the ten-point catalog expansion:
// in verify mode, only FB-07/FB-08 (the manifest's own two points) are
// ever allowed; any NEW id (one of the other eight, now public in
// production) must be rejected before any marker write or upstream
// fetch, exactly the same way an already-unknown id was always rejected.
// This is a regression test proving EXISTING behaviour, not a code
// change -- the plugin's `/weather` handler already checks requested ids
// against the manifest's own two known ids before touching auth/budget/
// upstream at all (see plugin.js).
//
// C4 (correction round 2): the first version of this file depended on
// the REAL, git-ignored `.local-artifacts/ticket-507/points-manifest.json`
// -- Jonesy demonstrated that on a clean checkout (no such file, e.g. CI)
// the manifest read itself fails first (`manifest_unavailable`, 404)
// before the id check is ever reached, so the test asserted the WRONG
// thing in that environment (`expected 404 to be 400`). Both `./manifest.js`
// and `./verificationBudget.js` are now mocked with entirely synthetic
// data -- this file never reads any real path, in any environment, and
// a verification-budget "marker write" is simply a mocked function call
// that can be asserted on directly (no real fs write is possible here).
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fjallabakResearchPlugin } from "./plugin.js";

const SYNTHETIC_MANIFEST_POINTS = [
  { id: "FB-07", lat: 1.1, lon: -2.2, ele: 300 },
  { id: "FB-08", lat: 3.3, lon: -4.4, ele: 400 },
];

vi.mock("./manifest.js", () => ({
  loadManifest: vi.fn(() => ({ ok: true, points: SYNTHETIC_MANIFEST_POINTS })),
}));

const hasAttempted = vi.fn(() => false);
const recordAttempt = vi.fn(() => true);

vi.mock("./verificationBudget.js", () => ({
  createVerificationBudget: vi.fn(() => ({ hasAttempted, recordAttempt })),
}));

function captureMiddleware() {
  let captured = null;
  const fakeServer = {
    middlewares: {
      use(_mountPath, handler) {
        captured = handler;
      },
    },
  };
  fjallabakResearchPlugin().configureServer(fakeServer);
  return captured;
}

function makeReq(url) {
  return { method: "GET", url };
}

function makeRes() {
  return {
    statusCode: null,
    headers: {},
    body: null,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    end(payload) {
      this.body = payload;
    },
  };
}

const ORIGINAL_VERIFY = process.env.FJALLABAK_RESEARCH_VERIFY;
const ORIGINAL_KEY = process.env.OPEN_METEO_API_KEY;
const ORIGINAL_FETCH = global.fetch;

beforeEach(() => {
  vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("unexpected test network"));
});

afterEach(() => {
  if (ORIGINAL_VERIFY === undefined) delete process.env.FJALLABAK_RESEARCH_VERIFY;
  else process.env.FJALLABAK_RESEARCH_VERIFY = ORIGINAL_VERIFY;
  if (ORIGINAL_KEY === undefined) delete process.env.OPEN_METEO_API_KEY;
  else process.env.OPEN_METEO_API_KEY = ORIGINAL_KEY;
  hasAttempted.mockClear();
  recordAttempt.mockClear();
  vi.restoreAllMocks();
  // A couple of tests below replace `global.fetch` directly with a plain
  // `vi.fn(...)` (not a `vi.spyOn`), which `vi.restoreAllMocks()` does not
  // undo -- without this, that mock's call history leaks into the NEXT
  // test's `vi.spyOn(globalThis, "fetch")`, which otherwise wraps the
  // SAME already-replaced function instead of a fresh one.
  global.fetch = ORIGINAL_FETCH;
});

describe("fjallabakResearchPlugin -- /weather, verify mode, M1 regression (synthetic manifest, no real fs)", () => {
  it("verify mode: one of the NEW eight production ids (FB-01), requested alone, is rejected with 400 unknown_id, 0 upstream calls, 0 verification-budget marker writes", async () => {
    process.env.FJALLABAK_RESEARCH_VERIFY = "1";
    delete process.env.OPEN_METEO_API_KEY; // irrelevant here -- rejection happens before auth is even read
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const handler = captureMiddleware();
    const res = makeRes();
    await handler(makeReq("/weather?ids=FB-01,FB-02"), res);

    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body)).toEqual({ error: "unknown_id" });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(hasAttempted).not.toHaveBeenCalled();
    expect(recordAttempt).not.toHaveBeenCalled(); // a real marker write would go through here -- never reached
  });

  it("verify mode: FB-01 mixed with a genuinely known manifest id (FB-07) is STILL rejected -- every requested id must be known, not just one", async () => {
    process.env.FJALLABAK_RESEARCH_VERIFY = "1";
    delete process.env.OPEN_METEO_API_KEY;
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const handler = captureMiddleware();
    const res = makeRes();
    await handler(makeReq("/weather?ids=FB-07,FB-01"), res);

    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body)).toEqual({ error: "unknown_id" });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(recordAttempt).not.toHaveBeenCalled();
  });

  it("verify mode: a brand-new id with no production meaning at all (FB-99) is rejected the same way", async () => {
    process.env.FJALLABAK_RESEARCH_VERIFY = "1";
    delete process.env.OPEN_METEO_API_KEY;
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const handler = captureMiddleware();
    const res = makeRes();
    await handler(makeReq("/weather?ids=FB-07,FB-99"), res);

    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body)).toEqual({ error: "unknown_id" });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(recordAttempt).not.toHaveBeenCalled();
  });

  it("verify mode: the manifest's own two known ids (FB-07/FB-08) are accepted and DO reach the verification budget (key_missing never reaches the budget check at all, so a confirmed key is used here, with fetch itself mocked -- never a real network call)", async () => {
    process.env.FJALLABAK_RESEARCH_VERIFY = "1";
    process.env.OPEN_METEO_API_KEY = "sentinel-fake-key";
    global.fetch = vi.fn(async () => ({ ok: false, status: 500 })); // never a real network call

    const handler = captureMiddleware();
    const res = makeRes();
    await handler(makeReq("/weather?ids=FB-07,FB-08"), res);

    expect(res.statusCode).toBe(200);
    expect(global.fetch).toHaveBeenCalledTimes(2); // one synthetic call per known id, both FAIL (status 500), never real
    expect(hasAttempted).toHaveBeenCalledTimes(2); // one check per known id -- budget IS reached here, unlike the unknown-id cases above
    expect(recordAttempt).toHaveBeenCalledTimes(2);
  });

  it("non-verify (ordinary demo) mode: the same unknown-id rejection still happens before any upstream call", async () => {
    delete process.env.FJALLABAK_RESEARCH_VERIFY;
    delete process.env.OPEN_METEO_API_KEY;
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const handler = captureMiddleware();
    const res = makeRes();
    await handler(makeReq("/weather?ids=FB-07,FB-99"), res);

    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body)).toEqual({ error: "unknown_id" });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(hasAttempted).not.toHaveBeenCalled(); // not verify mode anyway, but confirms it's never reached
  });
});


describe("normal local demo production parity", () => {
  it("returns all ten public points without private manifest or network", async () => {
    delete process.env.FJALLABAK_RESEARCH_VERIFY;
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const res = makeRes();
    await captureMiddleware()(makeReq("/points"), res);
    const points = JSON.parse(res.body).points;
    expect(points).toHaveLength(10);
    expect(points.map((p) => p.id)).toContain("FB-01");
    expect(points.map((p) => p.id)).toContain("FB-10");
    expect(points.every((p) => !Object.hasOwn(p, "ele"))).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(recordAttempt).not.toHaveBeenCalled();
  });

  it("forwards just the selected canonical pair to the fixed production API without a local key", async () => {
    delete process.env.FJALLABAK_RESEARCH_VERIFY;
    delete process.env.OPEN_METEO_API_KEY;
    const body = { anchor: "2026-12-15T12:00:00Z", results: [{ id: "FB-01", status: "ok" }, { id: "FB-10", status: "ok" }] };
    global.fetch = vi.fn(async () => ({ ok: true, json: async () => body }));
    const res = makeRes();
    await captureMiddleware()(makeReq("/weather?ids=FB-10,FB-01"), res);
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body)).toEqual(body);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toBe("https://www.eltumvedrid.is/api/fjallabak-research?ids=FB-01%2CFB-10");
    expect(options.redirect).toBe("error");
    expect(recordAttempt).not.toHaveBeenCalled();
  });

  it("rejects extra parameters and duplicate or unknown ids before forwarding", async () => {
    delete process.env.FJALLABAK_RESEARCH_VERIFY;
    global.fetch = vi.fn();
    for (const query of ["ids=FB-01,FB-10&url=https://example.com", "ids=FB-01,FB-01", "ids=FB-99,FB-01", "ids=FB-01,FB-10&ids=FB-07,FB-08"]) {
      const res = makeRes();
      await captureMiddleware()(makeReq(`/weather?${query}`), res);
      expect(res.statusCode).toBe(400);
    }
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("reports remote errors without exposing the remote exception", async () => {
    delete process.env.FJALLABAK_RESEARCH_VERIFY;
    global.fetch = vi.fn(async () => { throw new Error("sensitive exception"); });
    const res = makeRes();
    await captureMiddleware()(makeReq("/weather?ids=FB-01,FB-10"), res);
    expect(res.statusCode).toBe(502);
    expect(JSON.parse(res.body)).toEqual({ error: "weather_unavailable" });
    expect(res.body).not.toContain("sensitive");
  });
});
