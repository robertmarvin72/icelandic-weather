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
const selected=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.eskifjordur,acquired=fs.readFileSync(selected.source.file);assert.equal(crypto.createHash('sha256').update(acquired).digest('hex'),selected.source.sha256);
const rawSelected=JSON.parse(acquired).features.find(f=>f.properties.IDFERILL===2834&&f.properties.OBJECTID===5163&&f.properties.NAKVAEMNIFERLIS===-1),owner=JSON.parse(raw),f=owner.features.find(f=>f.properties.IDFERILL===2834),p=f.properties;
assert.equal(rawSelected.geometry.coordinates.length,14);assert.equal(p.OBJECTID,3643);assert.equal(p.NAKVAEMNIFERLIS,0);assert.equal(f.geometry.coordinates.length,7);assert.deepEqual(f.geometry.coordinates.at(-1),rawSelected.geometry.coordinates.at(-1));assert.deepEqual(f.geometry.coordinates.at(-1).slice(0,2),[selected.wgs84.longitude,selected.wgs84.latitude]);
const extra={sourceId:2834,objectid:p.OBJECTID,tier:0,idbutur:p.IDBUTUR,veghluti:p.VEGHLUTI,name:p.STUTTNAFNLEIDAR,evidenceRef:file+'#IDFERILL=2834&OBJECTID=3643&tier=0',vertices:f.geometry.coordinates.map(([lon,lat,z])=>({...forward3057(lat,lon),z}))},base=JSON.parse(fs.readFileSync('server_data/winter-route-neskaupstadur-region.json')),lines=[...base.lines,extra],line=id=>lines.find(l=>l.sourceId===id);
const endpoint={placeId:'eskifjordur',...extra.vertices.at(-1)},junction=line(2812).vertices[0],nesk={placeId:'neskaupstadur',...line(3320).vertices.at(-1)},ring=loadGeometryDataset(),r=ring.lines.find(l=>l.sourceId===2553).vertices[0],also=ring.lines.find(l=>l.sourceId===2813).vertices.at(-1);
assert.equal(r.x,also.x);assert.equal(r.y,also.y);assert(Math.hypot(r.x-junction.x,r.y-junction.y)<=.005);
assert.deepEqual([extra.vertices[0].x,extra.vertices[0].y],[line(2799).vertices.at(-1).x,line(2799).vertices.at(-1).y]);assert.deepEqual([extra.vertices[0].x,extra.vertices[0].y],[line(19522).vertices[0].x,line(19522).vertices[0].y]);assert.equal(endpoint.z,0);
const policy={policyVersion:'PROPOSED_ESKIFJORDUR_950_LOCAL_ROLE_v1',rules:lines.map(l=>({sourceId:l.sourceId,tier:0,direction:l.veghluti===1?'both':l.veghluti===5?'forward':'unknown',directionBasis:'PROPOSED_LOCAL_MVP_ASSUMPTION_2834_WITH_EXISTING_NESKAUPSTADUR_POLICY'}))};
const localSamples=[],ringSamples=[];
for(const reverse of [false,true])for(const target of [junction,nesk]){const g=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:reverse?target:endpoint,to:reverse?endpoint:target,mode:'directed',policy});assert.equal(g.status,'geometry_only');const joins=[];for(let i=1;i<g.slices.length;i++){const a=g.slices[i-1].toXY,b=g.slices[i].fromXY,gapM=Math.hypot(a.x-b.x,a.y-b.y);assert.equal(gapM,0);joins.push({from:g.slices[i-1].sourceId,to:g.slices[i].sourceId,gapM});}localSamples.push({reverse,target:target===nesk?'neskaupstadur':'ring',lengthM:g.lengthM,slices:g.slices.map(s=>({sourceId:s.sourceId,fromIndex:s.fromIndex,toIndex:s.toIndex,direction:s.direction})),joins});if(target===nesk)assert(!g.slices.some(s=>[2799,2864,2831,2812].includes(s.sourceId)));}
for(const other of ['egilsstadir','seydisfjordur','reykjavik-raudavatn','selfoss'])for(const reverse of [false,true]){const rawLocal=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:reverse?junction:endpoint,to:reverse?endpoint:junction,mode:'directed',policy}),local={tier:0,result:{...rawLocal,linesById:new Map(lines.map(l=>[l.sourceId,l]))}},candidates=[];for(const [policy,fn]of [['uncut',composeSouthViaNCut],['n-cut',composeNorthViaNCut]]){const rg=fn(reverse?other:r,reverse?r:other,ring);if(rg.status!=='geometry_only')continue;const rl={tier:2,result:rg},g=assembleSnaefellsnesLegs(reverse?[rl,local]:[local,rl]);if(g)candidates.push({policy,lengthM:g.lengthM});}candidates.sort((a,b)=>a.lengthM-b.lengthM);assert(candidates.length);ringSamples.push({from:reverse?other:'eskifjordur',to:reverse?'eskifjordur':other,candidates,offered:candidates.filter(c=>c.lengthM<=candidates[0].lengthM+100000)});}
const report={status:'RETAINED_NATIVE_CONNECTION_FOUND',source:{file,sha256},selected,rawSelected:{objectid:5163,tier:-1,vertices:14},newRuntimeLine:extra,anchor:{sourceId:2834,vertexIndex:6,objectid:3643,nativeX:endpoint.x,nativeY:endpoint.y,nativeZ:null},junction:{sourceId:2834,vertexIndex:0,also:[{sourceId:2799,vertexIndex:51},{sourceId:19522,vertexIndex:0}],gapM:0},ringJunction:{sourceId:2812,vertexIndex:0,ringSourceId:2553,alsoRingSourceId:2813,gapM:Math.hypot(r.x-junction.x,r.y-junction.y)},proposedPolicy:policy,localSamples,ringSamples,limitations:['Preparation only; no runtime edits or new acquisition','Role1 both on2834 is proposed here; existing eight-line policy remains unchanged','76 API/forecast/UI directions not implemented or validated in this probe']};
fs.writeFileSync(new URL('./probe-output.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({anchor:report.anchor,junction:report.junction,localSamples:localSamples.map(({slices,joins,...rest})=>({...rest,sourceIds:slices.map(s=>s.sourceId)})),ringSamples:ringSamples.filter(r=>r.from==='eskifjordur')},null,2));
