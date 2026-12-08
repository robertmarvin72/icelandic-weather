import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';
import {loadGeometryDataset} from '../../../../../../api/_lib/winterRoute/geometryDataset.js';
import {composeSouthViaNCut,composeNorthViaNCut} from '../../../../../../api/_lib/winterRoute/ringNCutOption.js';
import {assembleSnaefellsnesLegs} from '../../../../../../api/_lib/winterRoute/snaefellsnesNetworkRoute.js';
import {composeGeometryPath} from '../../../../../../api/_lib/winterRoute/geometryComposition.js';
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







const file='docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson',raw=fs.readFileSync(file),sha256=crypto.createHash('sha256').update(raw).digest('hex');assert.equal(sha256,'cab197ad1bdff7d020a782418bb7dfbd7f44297d1e3875d13c36a8a9f57488f2');
const owner=JSON.parse(raw),by=new Map(owner.features.map(f=>[f.properties.IDFERILL,f])),selected=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.neskaupstadur,acquired=fs.readFileSync(selected.source.file);assert.equal(crypto.createHash('sha256').update(acquired).digest('hex'),selected.source.sha256);
const approved=JSON.parse(acquired).features.find(f=>f.properties.IDFERILL===2832&&f.properties.OBJECTID===5114&&f.properties.NAKVAEMNIFERLIS===-1);assert(approved);assert.deepEqual(approved.geometry.coordinates[0].slice(0,2),[selected.wgs84.longitude,selected.wgs84.latitude]);
assert.deepEqual(by.get(2832).geometry.coordinates[0].slice(0,2),approved.geometry.coordinates[0].slice(0,2));assert.deepEqual(by.get(2832).geometry.coordinates[0].slice(0,2),by.get(3320).geometry.coordinates.at(-1).slice(0,2));
const ids=[3320,3319,2722,19522,2799,2864,2831,2812],lines=ids.map(id=>{const f=by.get(id),p=f.properties;assert.equal(p.NAKVAEMNIFERLIS,0);return {sourceId:id,objectid:p.OBJECTID,tier:0,idbutur:p.IDBUTUR,veghluti:p.VEGHLUTI,name:p.STUTTNAFNLEIDAR,evidenceRef:file+'#IDFERILL='+id+'&OBJECTID='+p.OBJECTID+'&tier=0',vertices:f.geometry.coordinates.map(([lon,lat,z])=>({...forward3057(lat,lon),z}))};}),line=id=>lines.find(l=>l.sourceId===id);
const endpoint={placeId:'neskaupstadur',...line(3320).vertices.at(-1)},ring=loadGeometryDataset(),junction=line(2812).vertices[0],r=ring.lines.find(l=>l.sourceId===2553).vertices[0],also=ring.lines.find(l=>l.sourceId===2813).vertices.at(-1);assert.equal(r.x,also.x);assert.equal(r.y,also.y);
const full=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:endpoint,to:junction}),east=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:endpoint,to:line(2864).vertices[0]});assert.equal(full.status,'geometry_only');assert.equal(east.status,'geometry_only');
const circle=line(2831).vertices;
function circleGap(point){let vertex={distanceM:Infinity},segment={distanceM:Infinity};for(let i=0;i<circle.length;i++){const a=circle[i],d=Math.hypot(point.x-a.x,point.y-a.y);if(d<vertex.distanceM)vertex={index:i,distanceM:d};if(i+1<circle.length){const b=circle[i+1],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/(dx*dx+dy*dy))),distanceM=Math.hypot(point.x-a.x-t*dx,point.y-a.y-t*dy);if(distanceM<segment.distanceM)segment={fromIndex:i,toIndex:i+1,t,distanceM};}}return {nearestStoredVertex:vertex,nearestSegmentDiagnostic:segment};}
const seams=[[3320,0,3319,-1],[3319,0,2722,-1],[2722,0,19522,-1],[19522,0,2799,-1],[2799,0,2864,-1]].map(([a,ai,b,bi])=>{const p=line(a).vertices.at(ai),q=line(b).vertices.at(bi);return {a,ai,b,bi,gapM:Math.hypot(p.x-q.x,p.y-q.y),sourceZ:[p.z,q.z]};});assert(seams.every(s=>s.gapM<=.005));
const usedJoins=[];for(let i=1;i<full.slices.length;i++){const a=full.slices[i-1],b=full.slices[i];const gapM=Math.hypot(a.toXY.x-b.fromXY.x,a.toXY.y-b.fromXY.y);assert.equal(gapM,0);usedJoins.push({fromSource:a.sourceId,fromIndex:a.toIndex,toSource:b.sourceId,toIndex:b.fromIndex,gapM});}
assert.deepEqual(full.slices.filter(s=>[2864,2831,2812].includes(s.sourceId)).map(s=>[s.sourceId,s.fromIndex,s.toIndex]),[[2864,14,2],[2831,2,4],[2812,3,0]]);
// Proposed bounded MVP assumption for this new92corridor only; not a
// statement of official driving access, and not a change to the R1 pilot.
const proposedPolicy={policyVersion:'PROPOSED_NESKAUPSTADUR_92_ROLE_POLICY_v1',rules:lines.map(l=>({sourceId:l.sourceId,tier:0,direction:l.veghluti===1?'both':l.veghluti===5?'forward':'unknown',directionBasis:'PROPOSED_LOCAL_MVP_ASSUMPTION_FROM_RETAINED_VEGHLUTI'}))};
const directedLocal=[];for(const reverse of [false,true]){const g=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:reverse?junction:endpoint,to:reverse?endpoint:junction,mode:'directed',policy:proposedPolicy});assert.equal(g.status,'geometry_only');directedLocal.push({reverse,lengthM:g.lengthM,slices:g.slices.map(s=>({sourceId:s.sourceId,fromIndex:s.fromIndex,toIndex:s.toIndex,direction:s.direction}))});}
const ringSamples=[];
for(const other of ['egilsstadir','seydisfjordur','reykjavik-raudavatn','selfoss'])for(const reverse of [false,true]){
 const rawLocal=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:reverse?junction:endpoint,to:reverse?endpoint:junction,mode:'directed',policy:proposedPolicy});assert.equal(rawLocal.status,'geometry_only');const local={tier:0,result:{...rawLocal,linesById:new Map(lines.map(l=>[l.sourceId,l]))}},candidates=[];
 for(const [policy,fn]of [['uncut',composeSouthViaNCut],['n-cut',composeNorthViaNCut]]){const path=fn(reverse?other:r,reverse?r:other,ring);if(path.status!=='geometry_only')continue;const rl={tier:2,result:path},g=assembleSnaefellsnesLegs(reverse?[rl,local]:[local,rl]);if(g)candidates.push({policy,lengthM:g.lengthM});}
 candidates.sort((a,b)=>a.lengthM-b.lengthM);assert(candidates.length);ringSamples.push({from:reverse?other:'neskaupstadur',to:reverse?'neskaupstadur':other,candidates,offered:candidates.filter(c=>c.lengthM<=candidates[0].lengthM+100000)});
}
const report={status:'RETAINED_NATIVE_CHAIN_FOUND',source:{file,sha256},selected,rawSelected:{objectid:5114,tier:-1,vertices:approved.geometry.coordinates.length},ownerSelected:{objectid:by.get(2832).properties.OBJECTID,tier:0,vertices:by.get(2832).geometry.coordinates.length},candidateRuntimeAnchor:{sourceId:3320,vertexIndex:line(3320).vertices.length-1,objectid:line(3320).objectid,nativeXY:endpoint,nativeZ:null},lineSummary:lines.map(l=>({sourceId:l.sourceId,objectid:l.objectid,tier:l.tier,vertices:l.vertices.length,idbutur:l.idbutur,veghluti:l.veghluti})),seams,ringJunction:{regionSourceId:2812,vertexIndex:0,ringSourceId:2553,alsoRingSourceId:2813,gapM:Math.hypot(junction.x-r.x,junction.y-r.y)},roundabout:{sourceId:2831,objectid:line(2831).objectid,actualLiteralJoins:usedJoins.filter(s=>s.fromSource===2831||s.toSource===2831),endpointDiagnosticsNotUsedForConnectivity:{west2812End:circleGap(line(2812).vertices.at(-1)),east2864Start:circleGap(line(2864).vertices[0])}},fullLocal:{status:full.status,reason:full.reason,lengthM:full.lengthM,slices:full.slices,usedJoins},connectedEastPart:{status:east.status,lengthM:east.lengthM,sourceIds:east.slices.map(s=>s.sourceId)},proposedPolicy,directedLocal,ringSamples,limitations:['No runtime edits or external acquisition; local directed policy is proposed for this prompt, not yet owner-approved','Nearest-segment positions are diagnostic only; no source vertex insertion/snap/bridge authorized','74 API/forecast/cache/UI directions and all existing network targets are not tested in this preparation probe']};
fs.writeFileSync(new URL('./probe-output.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({anchor:report.candidateRuntimeAnchor,ringJunction:report.ringJunction,roundabout:report.roundabout,fullLocal:report.fullLocal,connectedEastPart:report.connectedEastPart},null,2));

console.log(JSON.stringify({ringSamples:ringSamples.filter(r=>r.from==='neskaupstadur').map(r=>({to:r.to,offered:r.offered.map(c=>({policy:c.policy,km:c.lengthM/1000}))}))},null,2));
