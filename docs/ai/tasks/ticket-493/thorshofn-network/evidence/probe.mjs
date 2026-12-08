import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {loadKopaskerRegionDataset} from '../../../../../../api/_lib/winterRoute/kopaskerRegionDataset.js';
import {loadRaufarhofnRegionDataset} from '../../../../../../api/_lib/winterRoute/raufarhofnNetworkRoute.js';
import {loadHusavikRegionDataset} from '../../../../../../api/_lib/winterRoute/husavikRegionDataset.js';
import {loadGeometryDataset} from '../../../../../../api/_lib/winterRoute/geometryDataset.js';
import {composeGeometryPath} from '../../../../../../api/_lib/winterRoute/geometryComposition.js';
import {composeSouthViaNCut,composeNorthViaNCut} from '../../../../../../api/_lib/winterRoute/ringNCutOption.js';
import {assembleSnaefellsnesLegs} from '../../../../../../api/_lib/winterRoute/snaefellsnesNetworkRoute.js';
const region=loadKopaskerRegionDataset(),ring=loadGeometryDataset();
const sourceRaw=fs.readFileSync(region.source.file),sha256=crypto.createHash('sha256').update(sourceRaw).digest('hex');assert.equal(sha256,region.source.sha256);
const owner=JSON.parse(sourceRaw),west=owner.features.find(f=>f.properties.IDFERILL===3508),east=owner.features.find(f=>f.properties.IDFERILL===3259);
assert.deepEqual(west.geometry.coordinates.at(-1),east.geometry.coordinates[0]);
const line=region.lines.find(l=>l.sourceId===3508),v=line.vertices.at(-1),also=region.lines.find(l=>l.sourceId===3259).vertices[0];assert.deepEqual(v,also);
const endpoint={placeId:'thorshofn',x:v.x,y:v.y},departures=[];
for(const [name,blockedSourceId]of [['west85',3259],['east85',3508]]){
 const lines=region.lines.filter(l=>l.sourceId!==blockedSourceId),routes=[];
 for(const [other,target]of [['raufarhofn',loadRaufarhofnRegionDataset().endpoint],['kopasker',region.endpoint],['husavik',loadHusavikRegionDataset().endpoint],...Object.entries(region.approaches).map(([id,a])=>[id,region.lines.find(l=>l.sourceId===a.sourceId).vertices[a.vertexIndex]])]){
  for(const reverse of [false,true]){const g=composeGeometryPath({crs:region.crs,tier:0,lines,from:reverse?target:endpoint,to:reverse?endpoint:target});routes.push({from:reverse?other:'thorshofn',to:reverse?'thorshofn':other,status:g.status,reason:g.reason,lengthM:g.lengthM,sourceIds:g.slices?.map(s=>s.sourceId)});}
 }
 departures.push({name,blockedSourceId,routes});
}
const ringSamples=[];
for(const other of ['egilsstadir','seydisfjordur','reykjavik-raudavatn','selfoss'])for(const reverse of [false,true]){
 const candidates=[];
 for(const departure of departures){const lines=region.lines.filter(l=>l.sourceId!==departure.blockedSourceId);
 for(const [approach,a]of Object.entries(region.approaches)){
  const local=region.lines.find(l=>l.sourceId===a.sourceId).vertices[a.vertexIndex],r=ring.lines.find(l=>l.sourceId===a.ringSourceId).vertices[a.ringVertexIndex];assert(Math.hypot(local.x-r.x,local.y-r.y)<=.005);
  const path=composeGeometryPath({crs:region.crs,tier:0,lines,from:reverse?local:endpoint,to:reverse?endpoint:local});if(path.status!=='geometry_only')continue;
  const leg={tier:0,result:{...path,linesById:new Map(lines.map(l=>[l.sourceId,l]))}};
  for(const [policy,fn]of [['uncut',composeSouthViaNCut],['n-cut',composeNorthViaNCut]]){
   const rg=fn(reverse?other:r,reverse?r:other,ring);if(rg.status!=='geometry_only')continue;
   const rl={tier:2,result:rg},g=assembleSnaefellsnesLegs(reverse?[rl,leg]:[leg,rl]);if(g)candidates.push({departure:departure.name,approach,policy,lengthM:g.lengthM});
  }
 }}candidates.sort((a,b)=>a.lengthM-b.lengthM);assert(candidates.length);ringSamples.push({from:reverse?other:'thorshofn',to:reverse?'thorshofn':other,candidates,offered:candidates.filter(g=>g.lengthM<=candidates[0].lengthM+100000)});
}
const selections=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections;
if(selections.thorshofn){assert.equal(selections.thorshofn.source.idferill,3508);assert.equal(selections.thorshofn.wgs84.latitude,66.19231148);assert.equal(selections.thorshofn.wgs84.longitude,-15.32679644);}
const report={status:selections.thorshofn?'OWNER_APPROVED_RETAINED_APPROACH':'CANDIDATE_NOT_OWNER_APPROVED',source:{file:region.source.file,sha256},candidate:{sourceId:3508,objectid:west.properties.OBJECTID,vertexIndex:line.vertices.length-1,tier:0,idbutur:west.properties.IDBUTUR,wgs84:west.geometry.coordinates.at(-1),nativeXY:endpoint,nativeZ:null,also:{sourceId:3259,objectid:east.properties.OBJECTID,vertexIndex:0,gapM:0}},departures,ringSamples,limitations:['Owner selection stored separately in selections.thorshofn; initial probe preceded that approval','Selected candidate is a native road85 junction south of town; no claim to town centre or869 junction','Local sample paths only, not70 API pairs or global100km alternatives','No new external acquisition or runtime change']};
fs.writeFileSync(new URL('./probe-output.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({candidate:report.candidate,departures:departures.map(d=>({name:d.name,routes:d.routes.filter(r=>r.from==='thorshofn').map(r=>({to:r.to,km:r.lengthM/1000}))}))},null,2));
