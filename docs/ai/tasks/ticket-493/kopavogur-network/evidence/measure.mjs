import fs from 'node:fs';
import assert from 'node:assert/strict';
import {WINTER_ROUTE_PLACES} from '../../../../../../src/lib/winterRoutePlaces.js';
import {resolveKopavogurOptions,resolveKopavogurGeometry} from '../../../../../../api/_lib/winterRoute/kopavogurNetworkRoute.js';
import {loadKopavogurRegionDataset} from '../../../../../../api/_lib/winterRoute/kopavogurEndpoint.js';
const gapM=loadKopavogurRegionDataset().gap.gapM,ngM=loadKopavogurRegionDataset().northGap.gapM;let northRoutes=0;
const rows=[],directions=[];let maxGapKm=0,maxSeamM=0,gapRoutes=0,maxAuthorizedGapM=0;
for(const p of WINTER_ROUTE_PLACES.filter(p=>!['kopavogur','vik','hafnarfjordur'].includes(p.id)))for(const [from,to]of [['kopavogur',p.id],[p.id,'kopavogur']]){
 const o=resolveKopavogurOptions(from,to);assert(o.ok&&o.offered.length,`${from}>${to}`);
 const min=o.candidates.get(o.default).lengthM;
 directions.push({from,to,default:o.default,offered:o.offered,candidates:[...o.candidates].map(([id,g])=>({id,lengthM:g.lengthM,offered:o.offered.includes(id),overMinM:g.lengthM-min}))});
 for(const option of o.offered){const g=resolveKopavogurGeometry(from,to,option,o);assert(g.ok&&g.pointIds.includes('kopavogur-town-route')&&(!(from==='kirkjubaejarklaustur'||to==='kirkjubaejarklaustur')||!g.pointIds.includes('nupsstadur-route')));
 assert.equal(from==='kopavogur'?g.pointIds[0]:g.pointIds.at(-1),'kopavogur-town-route');
 // seams: every consecutive slice junction must be literal (<=5 mm) except the ONE owner-authorized 2827/2861 gap
 let big=[];for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b){const d=Math.hypot(a.x-b.x,a.y-b.y);if(d>.005)big.push(d);else maxSeamM=Math.max(maxSeamM,d);}}
 // coordinate-level check independent of slice fields
 const jumps=[];for(let i=1;i<g.coordinates.length;i++){const d=Math.hypot(g.coordinates[i].x-g.coordinates[i-1].x,g.coordinates[i].y-g.coordinates[i-1].y);if(d>30)jumps.push(d);}
 const gapSegments=g.coordinates.slice(1).filter((c,i)=>Math.abs(Math.hypot(c.x-g.coordinates[i].x,c.y-g.coordinates[i].y)-gapM)<.001).length;
 assert.equal(gapSegments,1,`${from}>${to} ${option} gap segments`);gapRoutes++;
 const north=g.coordinates.slice(1).filter((c,i)=>Math.abs(Math.hypot(c.x-g.coordinates[i].x,c.y-g.coordinates[i].y)-ngM)<.001).length;assert(north<=1&&(from==='kopavogur'||north===0));northRoutes+=north;
 assert.equal(big.length,1+north,`slice seams ${from}>${to} ${option}`);big.sort((a,b)=>a-b);const exp=(north?[gapM,ngM]:[gapM]).sort((a,b)=>a-b);big.forEach((d,i)=>assert(Math.abs(d-exp[i])<.001));maxAuthorizedGapM=Math.max(maxAuthorizedGapM,big.at(-1));
 const chain=g.pointIds.map(id=>g.pointChainageKm[id]);for(let i=1;i<chain.length;i++)maxGapKm=Math.max(maxGapKm,chain[i]-chain[i-1]);
 rows.push({from,to,option,geometryId:g.geometryId,lengthM:g.lengthM,idButur:g.idButurList,components:g.components.length,pointIds:g.pointIds});}
}
assert.equal(directions.length,102);
fs.writeFileSync(new URL('./matrix.json',import.meta.url),JSON.stringify({directions,rows,maxGapKm,maxSeamM,authorizedGapM:gapM,routesWithExactlyOneAuthorizedGap:gapRoutes,northRampGapM:ngM,routesWithNorthRampGap:northRoutes},null,2)+'\n');
console.log('directions',directions.length,'rows',rows.length,'maxGapKm',maxGapKm.toFixed(2),'maxLiteralSeamM',maxSeamM,'authorizedGapM',gapM,'routesWithGap',gapRoutes,'routesWithNorthRampGap',northRoutes,'maxComponents',Math.max(...rows.map(r=>r.components)));
