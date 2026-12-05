import fs from 'node:fs';
import assert from 'node:assert/strict';
import {SNAEFELLSNES_NETWORK_IDS as all,isSnaefellsnesPair,resolveSnaefellsnesOptions as opts,resolveSnaefellsnesGeometry as geo} from '../../../../../../api/_lib/winterRoute/snaefellsnesNetworkRoute.js';
const rows=[];
for(const from of all)for(const to of all){
 if(!isSnaefellsnesPair(from,to))continue;
 const o=opts(from,to);assert(o.offered.length);
 for(const option of o.offered){
  const g=geo(from,to,option);assert(g.ok);
  let maxSliceGapM=0,measured=0;
  for(let i=1;i<g.allSlices.length;i++){
   const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;
   if(a&&b){maxSliceGapM=Math.max(maxSliceGapM,Math.hypot(a.x-b.x,a.y-b.y));measured++;}
  }assert(maxSliceGapM<=.005);assert(measured>0);
  const chainage=g.pointIds.map(id=>g.pointChainageKm[id]);
  const maxForecastGapKm=Math.max(0,...chainage.slice(1).map((v,i)=>v-chainage[i]));
  rows.push({from,to,option,default:o.default,lengthM:g.lengthM,geometryId:g.geometryId,pointIds:g.pointIds,maxForecastGapKm,maxSliceGapM,measured});
 }
}
const result={directions:new Set(rows.map(r=>`${r.from}|${r.to}`)).size,compositions:rows.length,maxSliceGapM:Math.max(...rows.map(r=>r.maxSliceGapM)),maxForecastGapKm:Math.max(...rows.map(r=>r.maxForecastGapKm)),rows};
assert(result.directions===84);
fs.writeFileSync(new URL('./matrix.json',import.meta.url),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({...result,rows:undefined}));
