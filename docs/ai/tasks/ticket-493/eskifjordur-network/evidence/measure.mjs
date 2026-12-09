import fs from 'node:fs';
import assert from 'node:assert/strict';
import {WINTER_ROUTE_PLACES} from '../../../../../../src/lib/winterRoutePlaces.js';
import {resolveEskifjordurOptions,resolveEskifjordurGeometry} from '../../../../../../api/_lib/winterRoute/eskifjordurNetworkRoute.js';
const rows=[],directions=[];let maxGapKm=0,maxSeamM=0;
for(const p of WINTER_ROUTE_PLACES.filter(p=>!['eskifjordur','vik'].includes(p.id)))for(const [from,to]of [['eskifjordur',p.id],[p.id,'eskifjordur']]){
 const o=resolveEskifjordurOptions(from,to);assert(o.ok&&o.offered.length);directions.push({from,to,default:o.default,offered:o.offered});
 for(const option of o.offered){const g=resolveEskifjordurGeometry(from,to,option,o);assert(g.ok&&g.pointIds.includes('eskifjordur-route'));
 for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b)maxSeamM=Math.max(maxSeamM,Math.hypot(a.x-b.x,a.y-b.y));}
 const chain=g.pointIds.map(id=>g.pointChainageKm[id]);for(let i=1;i<chain.length;i++)maxGapKm=Math.max(maxGapKm,chain[i]-chain[i-1]);
 rows.push({from,to,option,geometryId:g.geometryId,lengthM:g.lengthM,pointIds:g.pointIds});}
}
assert.equal(directions.length,76);assert(maxSeamM<=.005);
fs.writeFileSync(new URL('./matrix.json',import.meta.url),JSON.stringify({directions,rows,maxGapKm,maxSeamM},null,2)+'\n');
