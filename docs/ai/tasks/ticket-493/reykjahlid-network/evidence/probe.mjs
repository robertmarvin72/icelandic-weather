import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {loadGeometryDataset} from '../../../../../../api/_lib/winterRoute/geometryDataset.js';
import {composeSouthViaNCut,composeNorthViaNCut} from '../../../../../../api/_lib/winterRoute/ringNCutOption.js';
import {akureyriEndpoint} from '../../../../../../api/_lib/winterRoute/akureyriEndpoint.js';
import {varmahlidEndpoint} from '../../../../../../api/_lib/winterRoute/varmahlidEndpoint.js';
import {borgarnesEndpointPoint} from '../../../../../../api/_lib/winterRoute/borgarnesEndpoint.js';
import {loadHusavikRegionDataset} from '../../../../../../api/_lib/winterRoute/husavikRegionDataset.js';
import {composeGeometryPath} from '../../../../../../api/_lib/winterRoute/geometryComposition.js';
import {assembleSnaefellsnesLegs,loadSnaefellsnesNetworkContext} from '../../../../../../api/_lib/winterRoute/snaefellsnesNetworkRoute.js';
import {composeAkureyriRetainedRingEndpoint,loadAkureyriNetworkRegion} from '../../../../../../api/_lib/winterRoute/akureyriNetworkRoute.js';
const A_ELL = 6378137.0, F_ELL = 1 / 298.257222101, E2_ELL = F_ELL * (2 - F_ELL), E_ELL = Math.sqrt(E2_ELL);
const LAT0 = (65 * Math.PI) / 180, LON0 = (-19 * Math.PI) / 180, LAT1 = (64.25 * Math.PI) / 180, LAT2 = (65.75 * Math.PI) / 180;
const X0 = 500000, Y0 = 500000;
function mFunc(phi) { return Math.cos(phi) / Math.sqrt(1 - E2_ELL * Math.sin(phi) ** 2); }
function tFunc(phi) { const s = Math.sin(phi); return Math.tan(Math.PI / 4 - phi / 2) / ((1 - E_ELL * s) / (1 + E_ELL * s)) ** (E_ELL / 2); }
const m1 = mFunc(LAT1), m2 = mFunc(LAT2), t0 = tFunc(LAT0), t1 = tFunc(LAT1), t2 = tFunc(LAT2);
const N_LCC = (Math.log(m1) - Math.log(m2)) / (Math.log(t1) - Math.log(t2));
const FF = m1 / (N_LCC * t1 ** N_LCC);
const RHO0 = A_ELL * FF * t0 ** N_LCC;
function forward3057(lat, lon) {
  const phi = (lat * Math.PI) / 180, lambda = (lon * Math.PI) / 180;
  const r = A_ELL * FF * tFunc(phi) ** N_LCC;
  const theta = N_LCC * (lambda - LON0);
  return { x: X0 + r * Math.sin(theta), y: Y0 + RHO0 - r * Math.cos(theta) };
}





const ring=loadGeometryDataset(),line=ring.lines.find(l=>l.sourceId===3566),v=line.vertices[0],also=ring.lines.find(l=>l.sourceId===1909).vertices[2];assert.equal(v.x,also.x);assert.equal(v.y,also.y);
const selected=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections['reykjahlid-myvatn'];assert.deepEqual([v.x,v.y],selected.native_xy);
const projected=forward3057(selected.wgs84.latitude,selected.wgs84.longitude),projectionGapM=Math.hypot(projected.x-v.x,projected.y-v.y);assert(projectionGapM<.001);
const file='docs/ai/tasks/ticket-483/samples/wfs-vegnr1-all.json',raw=fs.readFileSync(file),source=JSON.parse(raw).features.find(f=>f.properties.IDFERILL===3566);assert.equal(source.properties.OBJECTID,1220);assert.equal(source.properties.NAKVAEMNIFERLIS,2);assert.deepEqual(source.geometry.coordinates,line.vertices.map(v=>[v.x,v.y,v.z]));
const endpoint={placeId:'reykjahlid-myvatn',x:v.x,y:v.y},rows=[];
for(const other of ['akureyri','varmahlid','reykjavik-raudavatn','selfoss','hella','egilsstadir','seydisfjordur','borgarnes'])for(const reverse of [false,true]){
 const target=other==='akureyri'?akureyriEndpoint(ring):other==='varmahlid'?varmahlidEndpoint(ring):other==='borgarnes'?borgarnesEndpointPoint(ring):other,candidates=[];
 for(const [policy,fn]of [['uncut',composeSouthViaNCut],['n-cut',composeNorthViaNCut]]){const g=fn(reverse?target:endpoint,reverse?endpoint:target,ring);if(g.status==='geometry_only')candidates.push({policy,lengthM:g.lengthM,slices:g.slices});}
 candidates.sort((a,b)=>a.lengthM-b.lengthM);assert(candidates.length);rows.push({from:reverse?other:endpoint.placeId,to:reverse?endpoint.placeId:other,candidates,offered:candidates.filter(c=>c.lengthM<=candidates[0].lengthM+100000)});
}
const local=loadHusavikRegionDataset();
for(const reverse of [false,true]){
 const candidates=[];
 for(const [approach,a]of Object.entries(local.approaches)){
  const junction=local.lines.find(l=>l.sourceId===a.sourceId).vertices[a.vertexIndex],rj=ring.lines.find(l=>l.sourceId===a.ringSourceId).vertices[a.ringVertexIndex];assert(Math.hypot(junction.x-rj.x,junction.y-rj.y)<=.005);
  const raw=composeGeometryPath({crs:'EPSG:3057',tier:0,lines:local.lines,from:reverse?local.endpoint:junction,to:reverse?junction:local.endpoint});assert.equal(raw.status,'geometry_only');const leg={tier:0,result:{...raw,linesById:new Map(local.lines.map(l=>[l.sourceId,l]))}};
  for(const [policy,fn]of [['uncut',composeSouthViaNCut],['n-cut',composeNorthViaNCut]]){const g=fn(reverse?rj:endpoint,reverse?endpoint:rj,ring);if(g.status!=='geometry_only')continue;const rg={tier:2,result:g},full=assembleSnaefellsnesLegs(reverse?[leg,rg]:[rg,leg]);if(full)candidates.push({approach,policy,lengthM:full.lengthM});}
 }
 candidates.sort((a,b)=>a.lengthM-b.lengthM);assert(candidates.length);rows.push({from:reverse?'husavik':endpoint.placeId,to:reverse?endpoint.placeId:'husavik',candidates,offered:candidates.filter(c=>c.lengthM<=candidates[0].lengthM+100000)});
}
const ds=loadSnaefellsnesNetworkContext(loadAkureyriNetworkRegion());
for(const other of ['dalvik','olafsfjordur','siglufjordur'])for(const reverse of [false,true]){const from=reverse?other:endpoint.placeId,to=reverse?endpoint.placeId:other,o=composeAkureyriRetainedRingEndpoint(from,to,endpoint,ds,loadAkureyriNetworkRegion);assert(o.ok&&o.offered.length);rows.push({from,to,candidates:[...o.candidates].map(([id,g])=>({id,lengthM:g.lengthM})),offered:o.offered.map(id=>({id,lengthM:o.candidates.get(id).lengthM}))});}
// The newly added Húsavík pair must also exclude the retained coastal85 route.
const oldHusProbe=JSON.parse(fs.readFileSync('docs/ai/tasks/ticket-493/husavik-network/evidence/probe-output.json')),coastJunction=oldHusProbe.junctions.find(j=>j.sourceId===3147),coastIds=new Set(coastJunction.slices.map(s=>s.sourceId));
const coastOwner=JSON.parse(fs.readFileSync(oldHusProbe.source.file));
const coastLines=coastOwner.features.filter(f=>coastIds.has(f.properties.IDFERILL)).map(f=>({sourceId:f.properties.IDFERILL,tier:f.properties.NAKVAEMNIFERLIS,idbutur:f.properties.IDBUTUR,name:f.properties.STUTTNAFNLEIDAR,vertices:f.geometry.coordinates.map(([lon,lat,z])=>({...forward3057(lat,lon),z}))})),coast=[];
for(const reverse of [false,true]){
 const path=composeGeometryPath({crs:'EPSG:3057',tier:0,lines:coastLines,from:reverse?coastJunction.local:oldHusProbe.endpoint,to:reverse?oldHusProbe.endpoint:coastJunction.local});assert.equal(path.status,'geometry_only');
 const leg={tier:0,result:{...path,linesById:new Map(coastLines.map(l=>[l.sourceId,l]))}},candidates=[];
 for(const fn of [composeSouthViaNCut,composeNorthViaNCut]){const rg=fn(reverse?endpoint:coastJunction.ring[0].vertex,reverse?coastJunction.ring[0].vertex:endpoint,ring);if(rg.status!=='geometry_only')continue;const rleg={tier:2,result:rg},g=assembleSnaefellsnesLegs(reverse?[rleg,leg]:[leg,rleg]);if(g)candidates.push(g.lengthM);}
 const extraM=Math.min(...candidates)-53074.83009648587;assert(extraM>100000);coast.push({from:reverse?endpoint.placeId:'husavik',to:reverse?'husavik':endpoint.placeId,lengthsM:candidates,minExtraM:extraM});
}
const report={source:{file,sha256:crypto.createHash('sha256').update(raw).digest('hex'),objectid:1220,tier:2,vertices:line.vertices.length},selected,runtime:{datasetVersion:ring.datasetVersion,endpoint,sourceId:3566,vertexIndex:0,nativeZ:v.z,also:{sourceId:1909,vertexIndex:2,gapM:0,sourceZ:also.z},projectionGapM},rows,coast};
fs.writeFileSync(new URL('./probe-output.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({runtime:report.runtime,directions:rows.length,forward:rows.filter(r=>r.from===endpoint.placeId).map(r=>({to:r.to,offered:r.offered.map(c=>({...c,lengthM:undefined,slices:undefined,km:c.lengthM/1000}))}))},null,2));
