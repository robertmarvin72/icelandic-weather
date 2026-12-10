import fs from 'node:fs';
import assert from 'node:assert/strict';
import {WINTER_ROUTE_PLACES} from '../../../../../../src/lib/winterRoutePlaces.js';
import {resolveVikOptions,resolveVikGeometry} from '../../../../../../api/_lib/winterRoute/vikNetworkRoute.js';
import {loadKopavogurRegionDataset} from '../../../../../../api/_lib/winterRoute/kopavogurEndpoint.js';
import {loadHafnarfjordurRegionDataset} from '../../../../../../api/_lib/winterRoute/hafnarfjordurEndpoint.js';
const rows=[],directions=[];let maxGapKm=0,maxSeamM=0,gapRoutes=0;
const kd=loadKopavogurRegionDataset(),allowed=[kd.gap.gapM,kd.northGap.gapM,...loadHafnarfjordurRegionDataset().gaps.map(g=>g.gapM)];
for(const p of WINTER_ROUTE_PLACES.filter(p=>p.id!=='vik'))for(const [from,to]of [['vik',p.id],[p.id,'vik']]){
 const o=resolveVikOptions(from,to);assert(o.ok&&o.offered.length,`${from}>${to}`);
 const min=o.candidates.get(o.default).lengthM;
 directions.push({from,to,default:o.default,offered:o.offered,candidates:[...o.candidates].map(([id,g])=>({id,lengthM:g.lengthM,offered:o.offered.includes(id),overMinM:g.lengthM-min}))});
 for(const option of o.offered){const g=resolveVikGeometry(from,to,option,o);assert(g.ok&&g.pointIds.includes('vik-town-route')&&(!(from==='kirkjubaejarklaustur'||to==='kirkjubaejarklaustur')||!g.pointIds.includes('nupsstadur-route')),`${from}>${to} ${option}`);
 assert.equal(from==='vik'?g.pointIds[0]:g.pointIds.at(-1),'vik-town-route');
 let gaps=0;
 for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b){const d=Math.hypot(a.x-b.x,a.y-b.y);if(d>.005){gaps++;assert(allowed.some(n=>Math.abs(n-d)<.001),`unexpected seam ${d} ${from}>${to}`);}else maxSeamM=Math.max(maxSeamM,d);}}
 if(gaps)gapRoutes++;
 const chain=g.pointIds.map(id=>g.pointChainageKm[id]);for(let i=1;i<chain.length;i++)maxGapKm=Math.max(maxGapKm,chain[i]-chain[i-1]);
 rows.push({from,to,option,geometryId:g.geometryId,lengthM:g.lengthM,idButur:g.idButurList,components:g.components.length,pointIds:g.pointIds});}
}
assert.equal(directions.length,112);assert(maxSeamM<=.005);
fs.writeFileSync(new URL('./matrix.json',import.meta.url),JSON.stringify({directions,rows,maxGapKm,maxSeamM},null,2)+'\n');
console.log('directions',directions.length,'rows',rows.length,'maxGapKm',maxGapKm.toFixed(2),'maxSeamM',maxSeamM,'routesWithAuthorizedGap',gapRoutes,'maxComponents',Math.max(...rows.map(r=>r.components)));
