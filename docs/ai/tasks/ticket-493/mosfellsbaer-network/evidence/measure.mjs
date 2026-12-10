import fs from 'node:fs';
import assert from 'node:assert/strict';
import {WINTER_ROUTE_PLACES} from '../../../../../../src/lib/winterRoutePlaces.js';
import {resolveMosfellsbaerOptions,resolveMosfellsbaerGeometry} from '../../../../../../api/_lib/winterRoute/mosfellsbaerNetworkRoute.js';
const rows=[],directions=[];let maxGapKm=0,maxSeamM=0;
for(const p of WINTER_ROUTE_PLACES.filter(p=>!['mosfellsbaer','vik'].includes(p.id)))for(const [from,to]of [['mosfellsbaer',p.id],[p.id,'mosfellsbaer']]){
 const o=resolveMosfellsbaerOptions(from,to);assert(o.ok&&o.offered.length);
 const min=o.candidates.get(o.default).lengthM;
 directions.push({from,to,default:o.default,offered:o.offered,candidates:[...o.candidates].map(([id,g])=>({id,lengthM:g.lengthM,offered:o.offered.includes(id),overMinM:g.lengthM-min}))});
 for(const option of o.offered){const g=resolveMosfellsbaerGeometry(from,to,option,o);assert(g.ok&&g.pointIds.includes('mosfellsbaer-town-route')&&(!(from==='kirkjubaejarklaustur'||to==='kirkjubaejarklaustur')||!g.pointIds.includes('nupsstadur-route')));
 assert.equal(from==='mosfellsbaer'?g.pointIds[0]:g.pointIds.at(-1),'mosfellsbaer-town-route');
 for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b)maxSeamM=Math.max(maxSeamM,Math.hypot(a.x-b.x,a.y-b.y));}
 const chain=g.pointIds.map(id=>g.pointChainageKm[id]);for(let i=1;i<chain.length;i++)maxGapKm=Math.max(maxGapKm,chain[i]-chain[i-1]);
 rows.push({from,to,option,geometryId:g.geometryId,lengthM:g.lengthM,idButur:g.idButurList,components:g.components.length,pointIds:g.pointIds});}
}
assert.equal(directions.length,100);assert(maxSeamM<=.005);
fs.writeFileSync(new URL('./matrix.json',import.meta.url),JSON.stringify({directions,rows,maxGapKm,maxSeamM},null,2)+'\n');
console.log('directions',directions.length,'rows',rows.length,'maxGapKm',maxGapKm.toFixed(2),'maxSeamM',maxSeamM,'maxComponents',Math.max(...rows.map(r=>r.components)));
