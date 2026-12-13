import { describe, it, expect } from "vitest";
import { loadManifest } from "./manifest.js";

function fakeFs(content) {
  return { readFileSync: () => content };
}

describe("loadManifest", () => {
  it("accepts a well-formed two-point manifest", () => {
    const content = JSON.stringify([
      { id: "FB-07", lat: 1.1, lon: -2.2, ele: 300 },
      { id: "FB-08", lat: 3.3, lon: -4.4, ele: 400 },
    ]);
    const result = loadManifest("ignored-path.json", fakeFs(content));
    expect(result.ok).toBe(true);
    expect(result.points).toHaveLength(2);
  });

  it("rejects a missing/unreadable file", () => {
    const result = loadManifest("ignored-path.json", {
      readFileSync: () => {
        throw new Error("ENOENT");
      },
    });
    expect(result.ok).toBe(false);
    expect(result.reason).toBe("manifest_unreadable");
  });

  it("rejects invalid JSON", () => {
    const result = loadManifest("ignored-path.json", fakeFs("not json"));
    expect(result.ok).toBe(false);
    expect(result.reason).toBe("manifest_invalid_json");
  });

  it("rejects a wrong point count (not exactly two)", () => {
    const content = JSON.stringify([{ id: "FB-07", lat: 1, lon: 2, ele: 3 }]);
    const result = loadManifest("ignored-path.json", fakeFs(content));
    expect(result.ok).toBe(false);
    expect(result.reason).toBe("manifest_wrong_shape");
  });

  it("rejects a point missing a required field", () => {
    const content = JSON.stringify([
      { id: "FB-07", lat: 1, lon: 2 }, // missing ele
      { id: "FB-08", lat: 3, lon: 4, ele: 5 },
    ]);
    const result = loadManifest("ignored-path.json", fakeFs(content));
    expect(result.ok).toBe(false);
    expect(result.reason).toBe("manifest_wrong_shape");
  });

  it("rejects duplicate ids", () => {
    const content = JSON.stringify([
      { id: "FB-07", lat: 1, lon: 2, ele: 3 },
      { id: "FB-07", lat: 3, lon: 4, ele: 5 },
    ]);
    const result = loadManifest("ignored-path.json", fakeFs(content));
    expect(result.ok).toBe(false);
    expect(result.reason).toBe("manifest_duplicate_ids");
  });

  it("rejects a non-finite coordinate value", () => {
    const content = JSON.stringify([
      { id: "FB-07", lat: Number.NaN, lon: 2, ele: 3 },
      { id: "FB-08", lat: 3, lon: 4, ele: 5 },
    ]);
    const result = loadManifest("ignored-path.json", fakeFs(content));
    expect(result.ok).toBe(false);
  });
});
