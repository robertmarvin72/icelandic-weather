import fs from 'node:fs';
import assert from 'node:assert/strict';
import {SNAEFELLSNES_NETWORK_IDS as network} from '../../../../../../api/_lib/winterRoute/snaefellsnesNetworkRoute.js';
import {siglufjordurEndpoint} from '../../../../../../api/_lib/winterRoute/siglufjordurNetworkRoute.js';
import {resolveSiglufjordurOptions as opts,resolveSiglufjordurGeometry as geo} from '../../../../../../api/_lib/winterRoute/siglufjordurNetworkRoute.js';
const rows=[];
for(const other of [...network,'sudavik','bolungarvik','thingeyri','bildudalur','reykholar','drangsnes','hvammstangi','blonduos','skagastrond','saudarkrokur','varmahlid'])for(const [from,to]of[['siglufjordur',other],[other,'siglufjordur']]){
 const o=opts(from,to);assert(o.offered.length);
 for(const option of o.offered){
  const g=geo(from,to,option);assert(g.ok);let maxSliceGapM=0,measured=0;
  for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b){measured++;maxSliceGapM=Math.max(maxSliceGapM,Math.hypot(a.x-b.x,a.y-b.y));}}
  assert(measured>0&&maxSliceGapM<=.005);
  const chainage=g.pointIds.map(id=>g.pointChainageKm[id]);
  rows.push({from,to,option,default:o.default,geometryId:g.geometryId,lengthM:g.lengthM,pointIds:g.pointIds,maxSliceGapM,maxForecastGapKm:Math.max(0,...chainage.slice(1).map((v,i)=>v-chainage[i]))});
 }
}
const result={directions:new Set(rows.map(r=>`${r.from}|${r.to}`)).size,compositions:rows.length,endpoint:siglufjordurEndpoint(),pointId:'siglufjordur-route',maxSliceGapM:Math.max(...rows.map(r=>r.maxSliceGapM)),maxForecastGapKm:Math.max(...rows.map(r=>r.maxForecastGapKm)),maxPointCount:Math.max(...rows.map(r=>r.pointIds.length)),rows};
assert(result.directions===54);
fs.writeFileSync(new URL('./matrix.json',import.meta.url),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,rows:undefined}));
