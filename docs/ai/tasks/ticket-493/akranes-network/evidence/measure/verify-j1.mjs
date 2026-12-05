// Offline M1 reproduction: reintroduce ONLY the old J1 vertex/version in
// an in-memory module. Never mutate the production file to run red/green.
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "../../../../../../..");
const modulePath = path.join(root, "api/_lib/winterRoute/akranesNetworkRoute.js");
const current = await import(pathToFileURL(modulePath).href);
const source = fs.readFileSync(modulePath, "utf8");
assert(source.includes('j1Tier2: tier2Vertex(tier2, 42573, 4)'));
const oldSource = source
  .replace('j1Tier2: tier2Vertex(tier2, 42573, 4)', 'j1Tier2: tier2Vertex(tier2, 42573, "last")')
  .replace('42573,vertex4]:v2', '42573,vertex4]:v1')
  .replace(/from "(\.\/[^\"]+)"/g, (_, relative) =>
    `from "${pathToFileURL(path.resolve(path.dirname(modulePath), relative)).href}"`);
const old = await import(`data:text/javascript;base64,${Buffer.from(oldSource).toString("base64")}`);
const destinations = [...current.AKRANES_RING_PLACE_IDS,
  "budardalur", "flokalundur", "isafjordur", "holmavik", "patreksfjordur", "talknafjordur"];
const rows = [];
function gapReport(g) {
  const gaps = [];
  for (let i = 1; i < g.allSlices.length; i++) {
    const a = g.allSlices[i - 1].toXY, b = g.allSlices[i].fromXY;
    if (a && b) gaps.push(Math.hypot(a.x - b.x, a.y - b.y));
  }
  assert(gaps.length > 0);
  return { measured: gaps.length, maxM: Math.max(...gaps) };
}
for (const dest of destinations) {
  for (const [from, to] of [["akranes", dest], [dest, "akranes"]]) {
    const beforeOpts = old.resolveAkranesNetworkOptions(from, to);
    const afterOpts = current.resolveAkranesNetworkOptions(from, to);
    assert.deepEqual(afterOpts.offered, beforeOpts.offered);
    assert.equal(afterOpts.default, beforeOpts.default);
    for (const option of afterOpts.offered) {
      const before = old.resolveAkranesNetworkGeometry(from, to, option);
      const after = current.resolveAkranesNetworkGeometry(from, to, option);
      const beforeGap = gapReport(before), afterGap = gapReport(after);
      const j1 = after.junctionVersion.startsWith("akranes-j1:");
      assert(afterGap.maxM <= 0.005);
      assert.equal(beforeGap.maxM > 0.005, j1);
      assert.deepEqual(after.pointIds, before.pointIds);
      assert.equal(after.datasetVersion, before.datasetVersion);
      if (!j1) {
        // Compare complete serializable geometry, not rounded sample values.
        assert.equal(JSON.stringify(after), JSON.stringify(before));
      } else {
        assert.notEqual(after.geometryId, before.geometryId);
        assert(after.junctionVersion.endsWith(":v2"));
        const counts = after.legSliceCounts;
        const index = from === "akranes" ? counts[0] : counts.reduce((a, b) => a + b, 0) - counts.at(-1);
        const vertex = from === "akranes" ? after.allSlices[index].fromXY : after.allSlices[index - 1].toXY;
        assert.equal(vertex.x, 359107.4);
        assert.equal(vertex.y, 426128.2);
      }
      rows.push({ from, to, option, j1, beforeM: before.lengthM, afterM: after.lengthM,
        deltaM: after.lengthM - before.lengthM, beforeGap, afterGap,
        geometryIdChanged: after.geometryId !== before.geometryId });
    }
  }
}
assert.equal(rows.length, 34);
assert.equal(rows.filter(r => r.j1).length, 6);
const result = { provenance: "Old bug reconstructed in memory; production file unchanged. Not a historical pre-fix test run.",
  compositions: rows.length, redBefore: rows.filter(r => r.beforeGap.maxM > 0.005).length,
  greenAfter: rows.filter(r => r.afterGap.maxM <= 0.005).length,
  unchangedJ2Compositions: rows.filter(r => !r.j1).length, rows };
fs.writeFileSync(path.join(import.meta.dirname, "verify-j1-output.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ ...result, rows: rows.filter(r => r.j1) }, null, 2));
