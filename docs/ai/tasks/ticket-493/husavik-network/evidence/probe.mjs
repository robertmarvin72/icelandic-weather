import fs from "node:fs";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import {loadGeometryDataset} from "../../../../../../api/_lib/winterRoute/geometryDataset.js";
import {composeGeometryPath} from "../../../../../../api/_lib/winterRoute/geometryComposition.js";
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





const file='docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson',raw=fs.readFileSync(file),owner=JSON.parse(raw),ring=loadGeometryDataset();
const selected=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.husavik;
const sr=fs.readFileSync(selected.source.file);assert.equal(crypto.createHash('sha256').update(sr).digest('hex'),selected.source.sha256);
const approved=JSON.parse(sr).features.find(f=>f.properties.IDFERILL===3092&&f.properties.OBJECTID===5058&&f.properties.NAKVAEMNIFERLIS===-1);assert(approved);assert.deepEqual(approved.geometry.coordinates[0].slice(0,2),[selected.wgs84.longitude,selected.wgs84.latitude]);
const lines=owner.features.filter(f=>['85','87'].includes(String(f.properties.VEGNR))).map(f=>({sourceId:f.properties.IDFERILL,objectid:f.properties.OBJECTID,tier:f.properties.NAKVAEMNIFERLIS,idbutur:f.properties.IDBUTUR,name:f.properties.STUTTNAFNLEIDAR,road:f.properties.VEGNR,vertices:f.geometry.coordinates.map(([lon,lat,z])=>({...forward3057(lat,lon),z}))}));
const source=owner.features.find(f=>f.properties.IDFERILL===3092);assert.deepEqual(source.geometry.coordinates[0].slice(0,2),[selected.wgs84.longitude,selected.wgs84.latitude]);
const endpoint=lines.find(l=>l.sourceId===3092).vertices[0],junctions=[];
for(const line of lines)for(let vertexIndex=0;vertexIndex<line.vertices.length;vertexIndex++){
 const local=line.vertices[vertexIndex];const hits=ring.lines.flatMap(l=>l.vertices.map((v,i)=>({sourceId:l.sourceId,vertexIndex:i,vertex:v,gapM:Math.hypot(local.x-v.x,local.y-v.y)}))).filter(h=>h.gapM<=.005);if(!hits.length)continue;
 const g=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:endpoint,to:local});
 junctions.push({sourceId:line.sourceId,vertexIndex,local,ring:hits,status:g.status,reason:g.reason,lengthM:g.lengthM,slices:g.slices});
}
const report={source:{file,sha256:crypto.createHash('sha256').update(raw).digest('hex'),objectid:source.properties.OBJECTID,tier:source.properties.NAKVAEMNIFERLIS,vertices:source.geometry.coordinates.length},approvedSource:{objectid:5058,tier:-1,vertices:approved.geometry.coordinates.length},selected,endpoint,junctions};
fs.writeFileSync(new URL('./probe-output.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({endpoint,source:report.source,approved:report.approvedSource,junctions:junctions.map(j=>({sourceId:j.sourceId,vertexIndex:j.vertexIndex,ring:j.ring.map(h=>({id:h.sourceId,i:h.vertexIndex,gapM:h.gapM})),status:j.status,lengthKm:j.lengthM/1000,path:j.slices?.map(s=>s.sourceId)}))},null,2));
import {composeSouthViaNCut,composeNorthViaNCut} from '../../../../../../api/_lib/winterRoute/ringNCutOption.js';
import {assembleSnaefellsnesLegs} from '../../../../../../api/_lib/winterRoute/snaefellsnesNetworkRoute.js';
import {akureyriEndpoint} from '../../../../../../api/_lib/winterRoute/akureyriEndpoint.js';
import {varmahlidEndpoint} from '../../../../../../api/_lib/winterRoute/varmahlidEndpoint.js';
const rows=[];
for(const other of ['reykjavik-raudavatn','selfoss','hella','egilsstadir','seydisfjordur','akureyri','varmahlid'])for(const reverse of [false,true]){
 const target=other==='akureyri'?akureyriEndpoint(ring):other==='varmahlid'?varmahlidEndpoint(ring):other,candidates=[];
 for(const j of junctions){
 const local=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:reverse?j.local:endpoint,to:reverse?endpoint:j.local});if(local.status!=='geometry_only')continue;
 const leg={tier:0,result:{...local,linesById:new Map(lines.map(l=>[l.sourceId,l]))}};
 for(const [policy,fn]of [['uncut',composeSouthViaNCut],['n-cut',composeNorthViaNCut]]){
 const r=fn(reverse?target:j.ring[0].vertex,reverse?j.ring[0].vertex:target,ring);if(r.status!=='geometry_only')continue;
 const rg={tier:2,result:r},g=assembleSnaefellsnesLegs(reverse?[rg,leg]:[leg,rg]);if(g)candidates.push({junctionSourceId:j.sourceId,policy,lengthM:g.lengthM});
 }}candidates.sort((a,b)=>a.lengthM-b.lengthM);assert(candidates.length);rows.push({from:reverse?other:'husavik',to:reverse?'husavik':other,candidates,offered:candidates.filter(c=>c.lengthM<=candidates[0].lengthM+100000)});
}
report.rows=rows;
fs.writeFileSync(new URL('./probe-output.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(rows.filter(r=>r.from==='husavik').map(r=>({to:r.to,offered:r.offered.map(c=>({junction:c.junctionSourceId,policy:c.policy,km:c.lengthM/1000})),coast:r.candidates.filter(c=>c.junctionSourceId===3147).map(c=>({km:c.lengthM/1000,extraKm:(c.lengthM-r.candidates[0].lengthM)/1000}))})),null,2));
import {WINTER_ROUTE_PLACES} from '../../../../../../src/lib/winterRoutePlaces.js';
import {composeAkureyriRetainedRingEndpoint,loadAkureyriNetworkRegion} from '../../../../../../api/_lib/winterRoute/akureyriNetworkRoute.js';
import {loadSnaefellsnesNetworkContext} from '../../../../../../api/_lib/winterRoute/snaefellsnesNetworkRoute.js';
const coastRows=[],ds=loadSnaefellsnesNetworkContext(loadAkureyriNetworkRegion());
for(const place of WINTER_ROUTE_PLACES.filter(p=>!['vik','husavik'].includes(p.id)))for(const reverse of [false,true]){
 const from=reverse?place.id:'husavik',to=reverse?'husavik':place.id,all=[];
 for(const j of junctions){const local=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:reverse?j.local:endpoint,to:reverse?endpoint:j.local});assert.equal(local.status,'geometry_only');const leg={tier:0,result:{...local,linesById:new Map(lines.map(l=>[l.sourceId,l]))}};
 const ep={placeId:'husavik',x:j.ring[0].vertex.x,y:j.ring[0].vertex.y},base=composeAkureyriRetainedRingEndpoint(from,to,ep,ds,loadAkureyriNetworkRegion);assert(base.ok);
 for(const [option,g]of base.candidates){const wrapped={tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}},composed=assembleSnaefellsnesLegs(reverse?[wrapped,leg]:[leg,wrapped]);if(composed)all.push({junctionSourceId:j.sourceId,option,lengthM:composed.lengthM});}}
 all.sort((a,b)=>a.lengthM-b.lengthM);assert(all.length);const coast=all.filter(c=>c.junctionSourceId===3147),minimum=all[0].lengthM,minCoastExtraM=Math.min(...coast.map(c=>c.lengthM-minimum));assert(minCoastExtraM>100000,from+' -> '+to);
 coastRows.push({from,to,minimum,minCoastExtraM:Number.isFinite(minCoastExtraM)?minCoastExtraM:null,coastCandidates:coast});
}
assert.equal(coastRows.length,62);
fs.writeFileSync(new URL('./coast-exclusion.json',import.meta.url),JSON.stringify({rows:coastRows,minExtraM:Math.min(...coastRows.map(r=>r.minCoastExtraM??Infinity))},null,2)+'\n');
console.log('Coast excluded for all62 directions; min extra m:',Math.min(...coastRows.map(r=>r.minCoastExtraM??Infinity)));
