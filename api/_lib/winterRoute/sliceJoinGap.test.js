// @vitest-environment node
import { describe, it, expect } from "vitest";
import { computeJoinGapsM } from "./sliceJoinGap.js";

// Fake line table: each slice's `sourceId` indexes a vertex list; `direction`
// reverses it, like expandSliceVertices does in the real handler.
function expanderFor(lines) {
  return (slice) => {
    const verts = lines[slice.sourceId];
    if (!verts) throw new Error("no line");
    return slice.direction === "reverse" ? [...verts].reverse() : verts;
  };
}
const s = (sourceId, direction = "forward") => ({ sourceId, direction });

describe("computeJoinGapsM (ticket #508 joinGapM contract)", () => {
  it("first slice is always null; empty input gives []", () => {
    expect(computeJoinGapsM([], () => [])).toEqual([]);
    const lines = { 1: [{ x: 0, y: 0 }, { x: 10, y: 0 }] };
    expect(computeJoinGapsM([s(1)], expanderFor(lines))).toEqual([null]);
  });

  it("literal shared endpoint gives exactly 0 (a measurement, not a snap)", () => {
    const lines = { 1: [{ x: 0, y: 0 }, { x: 10, y: 0 }], 2: [{ x: 10, y: 0 }, { x: 20, y: 5 }] };
    expect(computeJoinGapsM([s(1), s(2)], expanderFor(lines))).toEqual([null, 0]);
  });

  it("returns the measured distance unmodified: no rounding, no snapping of small values", () => {
    const lines = {
      1: [{ x: 0, y: 0 }, { x: 10, y: 0 }],
      2: [{ x: 10.004, y: 0 }, { x: 20, y: 0 }], // 4 mm: still reported as 0.004 (not 0)
      3: [{ x: 20.006, y: 0 }, { x: 30, y: 0 }], // 6 mm
      4: [{ x: 30 + 16.5678555, y: 0 }, { x: 99, y: 0 }], // owner-authorised-style gap
    };
    const out = computeJoinGapsM([s(1), s(2), s(3), s(4)], expanderFor(lines));
    expect(out[0]).toBeNull();
    expect(out[1]).toBeCloseTo(0.004, 9);
    expect(out[1]).not.toBe(0);
    expect(out[2]).toBeCloseTo(0.006, 9);
    expect(out[3]).toBeCloseTo(16.5678555, 9);
  });

  it("is direction-aware on both slices (reverse start/end swap)", () => {
    const lines = {
      1: [{ x: 0, y: 0 }, { x: 10, y: 0 }],
      2: [{ x: 50, y: 0 }, { x: 10, y: 0 }], // traversed reverse -> starts at 10,0
      3: [{ x: 0, y: 7 }, { x: 50, y: 0 }], // forward: starts 0,7 (3-4-5-ish: far from 50,0 end of 2 reversed? ends at 50,0)
    };
    const out = computeJoinGapsM([s(1), s(2, "reverse"), s(3)], expanderFor(lines));
    expect(out[1]).toBe(0);
    // slice 2 (reverse) ends at (50,0); slice 3 starts at (0,7)
    expect(out[2]).toBeCloseTo(Math.hypot(50, 7), 9);
  });

  it("is null (never 0) when either side is an estimated connector (sourceId < 0)", () => {
    const lines = { 1: [{ x: 0, y: 0 }, { x: 1, y: 0 }], "-1": [{ x: 1, y: 0 }, { x: 2, y: 0 }], 2: [{ x: 2, y: 0 }, { x: 3, y: 0 }] };
    expect(computeJoinGapsM([s(1), s(-1), s(2)], expanderFor(lines))).toEqual([null, null, null]);
  });

  it("is null when vertices are missing, empty, throw, or non-finite", () => {
    const base = { 1: [{ x: 0, y: 0 }, { x: 1, y: 0 }] };
    const cases = {
      missingLine: { ...base },
      emptyVerts: { ...base, 2: [] },
      nanX: { ...base, 2: [{ x: NaN, y: 0 }, { x: 5, y: 0 }] },
      infY: { ...base, 2: [{ x: 1, y: Infinity }, { x: 5, y: 0 }] },
      stringXY: { ...base, 2: [{ x: "1", y: "0" }, { x: 5, y: 0 }] },
      nullVertex: { ...base, 2: [null, { x: 5, y: 0 }] },
    };
    for (const [name, lines] of Object.entries(cases)) {
      const out = computeJoinGapsM([s(1), s(2)], expanderFor(lines));
      expect(out, name).toEqual([null, null]);
    }
  });

  it("a bad middle slice makes both of its boundaries null but leaves the rest measured", () => {
    const lines = {
      1: [{ x: 0, y: 0 }, { x: 1, y: 0 }],
      3: [{ x: 1, y: 0 }, { x: 2, y: 0 }],
      4: [{ x: 2, y: 0 }, { x: 3, y: 0 }],
    };
    const out = computeJoinGapsM([s(1), s(2), s(3), s(4)], expanderFor(lines)); // 2 has no line
    expect(out).toEqual([null, null, null, 0]);
  });
});
