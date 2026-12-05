import fs from "node:fs";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import {loadGeometryDataset} from "../../../../../../api/_lib/winterRoute/geometryDataset.js";
import {composeGeometryPath} from "../../../../../../api/_lib/winterRoute/geometryComposition.js";
import {composeSouthViaNCut,composeNorthViaNCut} from "../../../../../../api/_lib/winterRoute/ringNCutOption.js";
import {borgarnesEndpointPoint} from "../../../../../../api/_lib/winterRoute/borgarnesEndpoint.js";
import {assembleSnaefellsnesLegs} from "../../../../../../api/_lib/winterRoute/snaefellsnesNetworkRoute.js";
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


import {loadHvammstangiRegionDataset} from "../../../../../../api/_lib/winterRoute/hvammstangiRegionDataset.js";
import {blonduosEndpoint} from "../../../../../../api/_lib/winterRoute/blonduosEndpoint.js";
const file="docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson",raw=fs.readFileSync(file,"utf8"),owner=JSON.parse(raw),ring=loadGeometryDataset();
const selected=JSON.parse(fs.readFileSync("server_data/winter-route-approach-selections.json","utf8")).selections.skagastrond;
const selectedRaw=fs.readFileSync(selected.source.file,"utf8");assert.equal(crypto.createHash("sha256").update(selectedRaw).digest("hex"),selected.source.sha256);
const approved=JSON.parse(selectedRaw).features.find(f=>f.properties.IDFERILL===2455&&f.properties.OBJECTID===5451&&f.properties.NAKVAEMNIFERLIS===-1);assert(approved);
const ids=[2455,2422,2421],features=ids.map(id=>owner.features.find(f=>f.properties.IDFERILL===id));
const lines=features.map(f=>({sourceId:f.properties.IDFERILL,objectid:f.properties.OBJECTID,idbutur:f.properties.IDBUTUR,name:f.properties.STUTTNAFNLEIDAR,tier:0,evidenceRef:`${file}#IDFERILL=${f.properties.IDFERILL}&OBJECTID=${f.properties.OBJECTID}&tier=0`,vertices:f.geometry.coordinates.map(([lon,lat,z])=>({...forward3057(lat,lon),z}))}));assert(features.every(f=>f.properties.NAKVAEMNIFERLIS===0));
assert.deepEqual(approved.geometry.coordinates.at(-1).slice(0,2),features[0].geometry.coordinates.at(-1).slice(0,2));assert.deepEqual(features[0].geometry.coordinates.at(-1).slice(0,2),[selected.wgs84.longitude,selected.wgs84.latitude]);
for(let i=0;i<2;i++){assert.equal(lines[i].vertices[0].x,lines[i+1].vertices.at(-1).x);assert.equal(lines[i].vertices[0].y,lines[i+1].vertices.at(-1).y);}
const end=lines[0].vertices.at(-1),endpoint={placeId:"skagastrond",x:end.x,y:end.y},localJ=lines[2].vertices[0],ringJ=ring.lines.find(l=>l.sourceId===2423).vertices[1],gapM=Math.hypot(localJ.x-ringJ.x,localJ.y-ringJ.y);assert(gapM<=.005);
const otherJ=ring.lines.find(l=>l.sourceId===2456).vertices[0];assert.equal(ringJ.x,otherJ.x);assert.equal(ringJ.y,otherJ.y);
const linesById=new Map(lines.map(l=>[l.sourceId,l])),rows=[];
for(const other of ["reykjavik-raudavatn","selfoss","hella","egilsstadir","seydisfjordur","borgarnes","blonduos","hvammstangi"])for(const reverse of [false,true]){
 const local=composeGeometryPath({crs:"EPSG:3057",tier:0,lines,from:reverse?localJ:endpoint,to:reverse?endpoint:localJ});assert.equal(local.status,"geometry_only");
 const first={tier:0,result:{...local,linesById}},candidates=[];
 for(const [id,fn]of[["uncut-policy",composeSouthViaNCut],["n-cut-policy",composeNorthViaNCut]]){
  const hv=other==="hvammstangi"?loadHvammstangiRegionDataset():null;
  const target=hv?ring.lines.find(l=>l.sourceId===3584).vertices[0]:other==="blonduos"?blonduosEndpoint(ring):other==="borgarnes"?borgarnesEndpointPoint(ring):other;
  const r=reverse?fn(target,ringJ,ring):fn(ringJ,target,ring);if(r.status!=="geometry_only")continue;
  let legs=[{tier:2,result:r}];
  if(hv){const g=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:hv.lines,from:reverse?hv.endpoint:hv.junction,to:reverse?hv.junction:hv.endpoint});assert.equal(g.status,"geometry_only");const l={tier:0,result:{...g,linesById:new Map(hv.lines.map(l=>[l.sourceId,l]))}};legs=reverse?[l,...legs]:[...legs,l];}
  const g=assembleSnaefellsnesLegs(reverse?[...legs,first]:[first,...legs]);if(g)candidates.push({id,lengthM:g.lengthM,status:"geometry_only"});
 }
 candidates.sort((a,b)=>a.lengthM-b.lengthM);assert(candidates.length);rows.push({from:reverse?other:"skagastrond",to:reverse?"skagastrond":other,default:candidates[0].id,offered:candidates.filter(c=>c.lengthM<=candidates[0].lengthM+100000).map(c=>c.id),candidates});
}
const eastA=owner.features.find(f=>f.properties.IDFERILL===2944).geometry.coordinates.at(-1),eastB=owner.features.find(f=>f.properties.IDFERILL===2932).geometry.coordinates[0];
const a=forward3057(eastA[1],eastA[0]),b=forward3057(eastB[1],eastB[0]);
const report={source:{file,sha256:crypto.createHash("sha256").update(raw).digest("hex")},selection:selected,endpoint,endpointEvidence:{approvedObjectId:5451,approvedTier:-1,approvedVertices:approved.geometry.coordinates.length,ownerObjectId:features[0].properties.OBJECTID,ownerTier:0,ownerVertices:features[0].geometry.coordinates.length,sourceZ:end.z},junction:{local:localJ,ring:ringJ,ringSourceId:2423,ringVertexIndex:1,alsoSourceId:2456,alsoVertexIndex:0,gapM},localLengthM:composeGeometryPath({crs:"EPSG:3057",tier:0,lines,from:endpoint,to:localJ}).lengthM,eastern73Gap:{fromSourceId:2944,toSourceId:2932,gapM:Math.hypot(a.x-b.x,a.y-b.y),directBridgeFound:owner.features.some(f=>f.geometry.coordinates.some(p=>p[0]===eastA[0]&&p[1]===eastA[1])&&f.geometry.coordinates.some(p=>p[0]===eastB[0]&&p[1]===eastB[1]))},additions:lines.map(l=>({sourceId:l.sourceId,objectid:l.objectid,idbutur:l.idbutur,vertices:l.vertices.length})),rows};
fs.writeFileSync(new URL('./probe-output.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,selection:undefined,source:undefined,rows:rows.filter(r=>r.from==="skagastrond").map(r=>({to:r.to,lengthM:r.candidates[0].lengthM,offered:r.offered}))},null,2));
