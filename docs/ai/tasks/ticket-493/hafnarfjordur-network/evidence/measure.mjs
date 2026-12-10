import fs from 'node:fs';
import assert from 'node:assert/strict';
import {WINTER_ROUTE_PLACES} from '../../../../../../src/lib/winterRoutePlaces.js';
import {resolveHafnarfjordurOptions,resolveHafnarfjordurGeometry} from '../../../../../../api/_lib/winterRoute/hafnarfjordurNetworkRoute.js';
import {loadHafnarfjordurRegionDataset} from '../../../../../../api/_lib/winterRoute/hafnarfjordurEndpoint.js';
import {loadKopavogurRegionDataset} from '../../../../../../api/_lib/winterRoute/kopavogurEndpoint.js';
const hg=loadHafnarfjordurRegionDataset().gaps.map(g=>g.gapM),kg=loadKopavogurRegionDataset().gap.gapM,ng=loadKopavogurRegionDataset().northGap.gapM;let northRoutes=0;
const rows=[],directions=[];let maxGapKm=0,maxSeamM=0,maxComponents=0;
for(const p of WINTER_ROUTE_PLACES.filter(p=>!['hafnarfjordur','vik'].includes(p.id)))for(const [from,to]of [['hafnarfjordur',p.id],[p.id,'hafnarfjordur']]){
 const o=resolveHafnarfjordurOptions(from,to);assert(o.ok&&o.offered.length,`${from}>${to}`);
 const min=o.candidates.get(o.default).lengthM;
 directions.push({from,to,default:o.default,offered:o.offered,candidates:[...o.candidates].map(([id,g])=>({id,lengthM:g.lengthM,offered:o.offered.includes(id),overMinM:g.lengthM-min}))});
 const base=(p.id==='kopavogur'?hg:[...hg,kg]).slice();
 for(const option of o.offered){const g=resolveHafnarfjordurGeometry(from,to,option,o);assert(g.ok&&g.pointIds.includes('hafnarfjordur-town-route')&&(!(from==='kirkjubaejarklaustur'||to==='kirkjubaejarklaustur')||!g.pointIds.includes('nupsstadur-route')));
 assert.equal(from==='hafnarfjordur'?g.pointIds[0]:g.pointIds.at(-1),'hafnarfjordur-town-route');
 assert.equal(g.pointIds.includes('kopavogur-town-route'),p.id==='kopavogur');
 const big=[];for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b){const d=Math.hypot(a.x-b.x,a.y-b.y);if(d>.005)big.push(d);else maxSeamM=Math.max(maxSeamM,d);}}
 const north=g.coordinates.slice(1).filter((c,i)=>Math.abs(Math.hypot(c.x-g.coordinates[i].x,c.y-g.coordinates[i].y)-ng)<.001).length;assert(north<=1&&(from==='hafnarfjordur'||north===0));northRoutes+=north;const expected=(north?[...base,ng]:base).slice().sort((a,b)=>a-b);
 const gs=g.coordinates.slice(1).map((c,i)=>Math.hypot(c.x-g.coordinates[i].x,c.y-g.coordinates[i].y)).filter(d=>expected.some(e=>Math.abs(d-e)<.001)).sort((a,b)=>a-b);
 assert.equal(gs.length,expected.length,`${from}>${to} ${option} gap segments`);
 big.sort((a,b)=>a-b);assert.equal(big.length,expected.length,`slice seams ${from}>${to} ${option}`);big.forEach((d,i)=>assert(Math.abs(d-expected[i])<.001));
 const sum=g.allSlices.reduce((n,s)=>n+s.lengthM,0);assert(Math.abs(g.lengthM-sum-expected.reduce((a,b)=>a+b,0))<.01,'length');
 maxComponents=Math.max(maxComponents,g.components.length);
 const chain=g.pointIds.map(id=>g.pointChainageKm[id]);for(let i=1;i<chain.length;i++)maxGapKm=Math.max(maxGapKm,chain[i]-chain[i-1]);
 rows.push({from,to,option,geometryId:g.geometryId,lengthM:g.lengthM,idButur:g.idButurList,components:g.components.length,pointIds:g.pointIds});}
}
assert.equal(directions.length,104);
fs.writeFileSync(new URL('./matrix.json',import.meta.url),JSON.stringify({directions,rows,maxGapKm,maxSeamM,authorizedGapsM:{hafnarfjordur:hg,kopavogur:kg,northRamp:ng},routesWithNorthRampGap:northRoutes,maxComponents},null,2)+'\n');
console.log('directions',directions.length,'rows',rows.length,'maxGapKm',maxGapKm.toFixed(2),'maxLiteralSeamM',maxSeamM,'gaps',hg,kg,ng,'routesWithNorthRampGap',northRoutes,'maxComponents',maxComponents);
