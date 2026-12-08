import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';
import {loadKopaskerRegionDataset} from '../../../../../../api/_lib/winterRoute/kopaskerRegionDataset.js';
import {loadRaufarhofnRegionDataset} from '../../../../../../api/_lib/winterRoute/raufarhofnNetworkRoute.js';
import {loadThorshofnRegionDataset} from '../../../../../../api/_lib/winterRoute/thorshofnNetworkRoute.js';
import {loadHusavikRegionDataset} from '../../../../../../api/_lib/winterRoute/husavikRegionDataset.js';
import {loadGeometryDataset} from '../../../../../../api/_lib/winterRoute/geometryDataset.js';
import {composeGeometryPath} from '../../../../../../api/_lib/winterRoute/geometryComposition.js';
import {composeSouthViaNCut,composeNorthViaNCut} from '../../../../../../api/_lib/winterRoute/ringNCutOption.js';
import {assembleSnaefellsnesLegs} from '../../../../../../api/_lib/winterRoute/snaefellsnesNetworkRoute.js';
const region=loadKopaskerRegionDataset(),ring=loadGeometryDataset(),selected=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.vopnafjordur;
assert.equal(selected.source.idferill,3707);assert.equal(selected.source.stored_field,'end');
const sourceRaw=fs.readFileSync(region.source.file),sha256=crypto.createHash('sha256').update(sourceRaw).digest('hex');assert.equal(sha256,region.source.sha256);const owner=JSON.parse(sourceRaw);
const chosen=owner.features.find(f=>f.properties.IDFERILL===3707),west=owner.features.find(f=>f.properties.IDFERILL===3671),south=owner.features.find(f=>f.properties.IDFERILL===3182);
assert.deepEqual(chosen.geometry.coordinates.at(-1),west.geometry.coordinates.at(-1));assert.deepEqual(chosen.geometry.coordinates.at(-1),south.geometry.coordinates[0]);
assert.deepEqual(chosen.geometry.coordinates.at(-1).slice(0,2),[selected.wgs84.longitude,selected.wgs84.latitude]);
const sourceCandidate=JSON.parse(fs.readFileSync('server_data/winter-route-approach-analysis.json')).place_results.vopnafjordur.candidates.find(c=>c.idferill===3707),rawFile='docs/ai/tasks/ticket-500/acquisition/samples/'+sourceCandidate.raw_source_file,raw=fs.readFileSync(rawFile);
assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),sourceCandidate.raw_source_sha256);const acquired=JSON.parse(raw).features.find(f=>f.properties.IDFERILL===3707&&f.properties.OBJECTID===5587&&f.properties.NAKVAEMNIFERLIS===-1);assert(acquired);assert.deepEqual(acquired.geometry.coordinates.at(-1),chosen.geometry.coordinates.at(-1));
const v=region.lines.find(l=>l.sourceId===3182).vertices[0],also=region.lines.find(l=>l.sourceId===3671).vertices.at(-1);assert.deepEqual(v,also);assert.equal(v.z,32.8899);
const endpoint={placeId:'vopnafjordur',x:v.x,y:v.y},targets=[['thorshofn',loadThorshofnRegionDataset().endpoint],['raufarhofn',loadRaufarhofnRegionDataset().endpoint],['kopasker',region.endpoint],['husavik',loadHusavikRegionDataset().endpoint]],departures=[],samples=[];
function localPaths(blocked,from,to){const result=[],seen=new Set();for(const cut of [null,3260,3168,3169,3706,2443]){const lines=region.lines.filter(l=>![blocked,cut].includes(l.sourceId)),g=composeGeometryPath({crs:region.crs,tier:0,lines,from,to});if(g.status!=='geometry_only')continue;const key=JSON.stringify(g.slices.map(s=>[s.sourceId,s.fromIndex,s.toIndex]));if(seen.has(key))continue;seen.add(key);result.push({tier:0,result:{...g,linesById:new Map(lines.map(l=>[l.sourceId,l]))}});}return result;}
for(const [name,blockedSourceId]of [['via-thorshofn85',3182],['via-vopnafjardarheidi85',3671]]){
 const localSamples=[];
 for(const [other,target]of targets)for(const reverse of [false,true]){const paths=localPaths(blockedSourceId,reverse?target:endpoint,reverse?endpoint:target);localSamples.push({from:reverse?other:'vopnafjordur',to:reverse?'vopnafjordur':other,paths:paths.map(l=>({lengthM:l.result.lengthM,sourceIds:l.result.slices.map(s=>s.sourceId)}))});}
 const junctions=[];for(const [approach,a]of Object.entries(region.approaches)){const local=region.lines.find(l=>l.sourceId===a.sourceId).vertices[a.vertexIndex],r=ring.lines.find(l=>l.sourceId===a.ringSourceId).vertices[a.ringVertexIndex],gapM=Math.hypot(local.x-r.x,local.y-r.y);assert(gapM<=.005);junctions.push({approach,local,ring:r,gapM,lengthsM:localPaths(blockedSourceId,endpoint,local).map(l=>l.result.lengthM)});}
 departures.push({name,blockedSourceId,localSamples,junctions});
}
for(const other of ['egilsstadir','seydisfjordur','reykjavik-raudavatn','selfoss'])for(const reverse of [false,true]){
 const candidates=[];
 for(const departure of departures)for(const j of departure.junctions)for(const l of localPaths(departure.blockedSourceId,reverse?j.local:endpoint,reverse?endpoint:j.local))for(const [policy,fn]of [['uncut',composeSouthViaNCut],['n-cut',composeNorthViaNCut]]){
 const rg=fn(reverse?other:j.ring,reverse?j.ring:other,ring);if(rg.status!=='geometry_only')continue;const rl={tier:2,result:rg},g=assembleSnaefellsnesLegs(reverse?[rl,l]:[l,rl]);if(g)candidates.push({departure:departure.name,approach:j.approach,melrakkasletta:l.result.slices.some(s=>s.sourceId===2443),policy,lengthM:g.lengthM});
 }candidates.sort((a,b)=>a.lengthM-b.lengthM);assert(candidates.length);samples.push({from:reverse?other:'vopnafjordur',to:reverse?'vopnafjordur':other,candidates,offered:candidates.filter(g=>g.lengthM<=candidates[0].lengthM+100000)});
}
const report={selected,source:{file:region.source.file,sha256},rawSelected:{file:rawFile,sha256:sourceCandidate.raw_source_sha256,sourceId:3707,objectid:5587,tier:-1,vertices:acquired.geometry.coordinates.length},ownerSelected:{sourceId:3707,objectid:chosen.properties.OBJECTID,tier:0,vertices:chosen.geometry.coordinates.length},runtime:{endpoint,sourceId:3182,objectid:south.properties.OBJECTID,vertexIndex:0,tier:0,nativeZ:v.z,alias:{sourceId:3671,objectid:west.properties.OBJECTID,vertexIndex:region.lines.find(l=>l.sourceId===3671).vertices.length-1,gapM:0},lines:region.lines.length,datasetVersion:ring.datasetVersion},departures,samples,limitations:['Not a72-pair API/forecast/UI/cache matrix','Ring samples exclude remaining corridor/Bildudalur compositions','No new road917/920 data or access confirmation']};
fs.writeFileSync(new URL('./probe-output.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({runtime:report.runtime,local:departures.map(d=>({departure:d.name,routes:d.localSamples.filter(r=>r.from==='vopnafjordur').map(r=>({to:r.to,km:r.paths.map(p=>p.lengthM/1000)}))})),ring:samples.filter(r=>r.from==='vopnafjordur').map(r=>({to:r.to,offered:r.offered.map(c=>({...c,lengthM:undefined,km:c.lengthM/1000}))}))},null,2));
