import fs from 'node:fs';
import assert from 'node:assert/strict';

const cases = [
  ['reykjavik-raudavatn', 'vik'],
  ['vik', 'reykjavik-raudavatn'],
  ['bolungarvik', 'djupivogur', 'djupivogur:akureyri:via-hrutafjordur:n-cut'],
  ['djupivogur', 'bildudalur', 'djupivogur:akureyri:halfdan:via-baulan:n-cut'],
];
const results = [];
for (const [from, to, option] of cases) {
  try {
    const query = new URLSearchParams({from, to, ...(option ? {option} : {})});
    const base = 'http://localhost:5173/api/winter-route-';
    const gr = await fetch(base + 'geometry?' + query, {signal: AbortSignal.timeout(20000)});
    const g = await gr.json();
    assert.equal(gr.status, 200);
    assert.equal(g.status, 'geometry_only');
    query.set('option', g.selectedOption);
    query.set('geometryId', g.geometryId);
    const dr = await fetch(base + 'data?' + query, {signal: AbortSignal.timeout(35000)});
    const d = await dr.json();
    const row = {from, to, option: g.selectedOption, geometryStatus: gr.status,
      dataStatus: dr.status, lengthM: g.lengthM, forecast: d.forecast?.available,
      forecastReason: d.forecast?.reason, road: d.roadMeta?.available,
      points: d.forecast?.points?.length};
    assert.equal(dr.status, 200);
    assert.equal(row.forecast, true);
    assert.equal(row.road, true);
    if (from === 'vik' || to === 'vik') assert(d.forecast.points.some(p => p.id === 'vik-town-route'));
    results.push({...row, pass: true});
  } catch (e) {
    results.push({from, to, pass: false, error: e.code ?? e.name});
  }
}
fs.writeFileSync(new URL('./local-results.json', import.meta.url), JSON.stringify(results, null, 2) + '\n');
console.log(JSON.stringify(results));
if (results.some(r => !r.pass)) process.exitCode = 1;
