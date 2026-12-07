import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {loadGeometryDataset} from '../../../../../../api/_lib/winterRoute/geometryDataset.js';
import {composeGeometryPath} from '../../../../../../api/_lib/winterRoute/geometryComposition.js';
import {composeSouthViaNCut,composeNorthViaNCut} from '../../../../../../api/_lib/winterRoute/ringNCutOption.js';
import {assembleSnaefellsnesLegs} from '../../../../../../api/_lib/winterRoute/snaefellsnesNetworkRoute.js';
import {loadHusavikRegionDataset} from '../../../../../../api/_lib/winterRoute/husavikRegionDataset.js';
import {akureyriEndpoint} from '../../../../../../api/_lib/winterRoute/akureyriEndpoint.js';
import {varmahlidEndpoint} from '../../../../../../api/_lib/winterRoute/varmahlidEndpoint.js';
import {reykjahlidEndpoint} from '../../../../../../api/_lib/winterRoute/reykjahlidEndpoint.js';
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
const selected=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.kopasker,selectionRaw=fs.readFileSync(selected.source.file);assert.equal(crypto.createHash('sha256').update(selectionRaw).digest('hex'),selected.source.sha256);
const approved=JSON.parse(selectionRaw).features.find(f=>f.properties.IDFERILL===8674&&f.properties.OBJECTID===5335&&f.properties.NAKVAEMNIFERLIS===-1);assert(approved);assert.deepEqual(approved.geometry.coordinates[0].slice(0,2),[selected.wgs84.longitude,selected.wgs84.latitude]);
const source=owner.features.find(f=>f.properties.IDFERILL===8674);assert.deepEqual(source.geometry.coordinates[0].slice(0,2),[selected.wgs84.longitude,selected.wgs84.latitude]);
const lines=owner.features.filter(f=>['85','87','870','874'].includes(String(f.properties.VEGNR))).map(f=>({sourceId:f.properties.IDFERILL,objectid:f.properties.OBJECTID,tier:f.properties.NAKVAEMNIFERLIS,idbutur:f.properties.IDBUTUR,name:f.properties.STUTTNAFNLEIDAR,road:f.properties.VEGNR,vertices:f.geometry.coordinates.map(([lon,lat,z])=>({...forward3057(lat,lon),z}))}));assert(lines.every(l=>l.tier===0));
const endpoint=lines.find(l=>l.sourceId===8674).vertices[0],south=lines.find(l=>l.sourceId===3706).vertices.at(-1),north=lines.find(l=>l.sourceId===2443).vertices[0];assert.equal(endpoint.x,south.x);assert.equal(endpoint.y,south.y);assert.equal(endpoint.x,north.x);assert.equal(endpoint.y,north.y);
const old=JSON.parse(fs.readFileSync('docs/ai/tasks/ticket-493/husavik-network/evidence/probe-output.json')),husavik=loadHusavikRegionDataset().endpoint,departures=[],rows=[];
for(const [name,blocked]of [['south870',2443],['north870',3706]]){
 const allowed=lines.filter(l=>l.sourceId!==blocked),junctions=[];
 for(const j of old.junctions){const path=composeGeometryPath({crs:'EPSG:3057',tier:0,lines:allowed,from:endpoint,to:j.local});junctions.push({...j,status:path.status,reason:path.reason,lengthM:path.lengthM,slices:path.slices});}
 const direct=composeGeometryPath({crs:'EPSG:3057',tier:0,lines:allowed,from:endpoint,to:husavik});departures.push({name,blocked,junctions,directHusavik:{status:direct.status,reason:direct.reason,lengthM:direct.lengthM,slices:direct.slices}});
}
for(const other of ['akureyri','varmahlid','reykjahlid-myvatn','reykjavik-raudavatn','selfoss','hella','egilsstadir','seydisfjordur'])for(const reverse of [false,true]){
 const target=other==='akureyri'?akureyriEndpoint(ring):other==='varmahlid'?varmahlidEndpoint(ring):other==='reykjahlid-myvatn'?reykjahlidEndpoint(ring):other,candidates=[];
 for(const d of departures){const allowed=lines.filter(l=>l.sourceId!==d.blocked);
 for(const j of d.junctions){if(j.status!=='geometry_only')continue;const path=composeGeometryPath({crs:'EPSG:3057',tier:0,lines:allowed,from:reverse?j.local:endpoint,to:reverse?endpoint:j.local});assert.equal(path.status,'geometry_only');const leg={tier:0,result:{...path,linesById:new Map(allowed.map(l=>[l.sourceId,l]))}};
 for(const [policy,fn]of [['uncut',composeSouthViaNCut],['n-cut',composeNorthViaNCut]]){const rg=fn(reverse?target:j.ring[0].vertex,reverse?j.ring[0].vertex:target,ring);if(rg.status!=='geometry_only')continue;const rleg={tier:2,result:rg},g=assembleSnaefellsnesLegs(reverse?[rleg,leg]:[leg,rleg]);if(g)candidates.push({departure:d.name,junctionSourceId:j.sourceId,policy,lengthM:g.lengthM});}
 }}candidates.sort((a,b)=>a.lengthM-b.lengthM);assert(candidates.length);rows.push({from:reverse?other:'kopasker',to:reverse?'kopasker':other,candidates,offered:candidates.filter(c=>c.lengthM<=candidates[0].lengthM+100000)});
}
const requiredIds=[...new Set(departures.flatMap(d=>[...d.junctions.flatMap(j=>(j.slices??[]).map(s=>s.sourceId)),...(d.directHusavik.slices??[]).map(s=>s.sourceId)]))].sort((a,b)=>a-b);
const existingIds=new Set(loadHusavikRegionDataset().lines.map(l=>l.sourceId));
const retainedPackage={requiredIds,reusedHusavikIds:requiredIds.filter(id=>existingIds.has(id)),newIds:requiredIds.filter(id=>!existingIds.has(id)),endpointRepresentation:{sourceId:3706,vertexIndex:lines.find(l=>l.sourceId===3706).vertices.length-1,objectid:lines.find(l=>l.sourceId===3706).objectid,nativeZ:null}};
const report={retainedPackage,roadsIncluded:[85,87,870,874],source:{file,sha256:crypto.createHash('sha256').update(raw).digest('hex'),objectid:source.properties.OBJECTID,tier:source.properties.NAKVAEMNIFERLIS,vertices:source.geometry.coordinates.length},approvedSource:{objectid:5335,tier:-1,vertices:approved.geometry.coordinates.length},selected,endpoint,also:{southSourceId:3706,southVertexIndex:lines.find(l=>l.sourceId===3706).vertices.length-1,northSourceId:2443,northVertexIndex:0,gapM:0},departures,rows};
fs.writeFileSync(new URL('./probe-output.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({endpoint,source:report.source,approved:report.approvedSource,departures:departures.map(d=>({name:d.name,directHusavikKm:d.directHusavik.lengthM/1000,junctions:d.junctions.map(j=>({sourceId:j.sourceId,status:j.status,reason:j.reason,km:j.lengthM/1000}))})),forward:rows.filter(r=>r.from==='kopasker').map(r=>({to:r.to,offered:r.offered.map(c=>({...c,lengthM:undefined,km:c.lengthM/1000}))}))},null,2));
