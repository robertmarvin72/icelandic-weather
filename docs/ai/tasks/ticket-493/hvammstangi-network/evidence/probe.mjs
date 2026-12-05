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


const file="docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson";
const raw=fs.readFileSync(file,"utf8"),owner=JSON.parse(raw),ring=loadGeometryDataset();
const selected=JSON.parse(fs.readFileSync("server_data/winter-route-approach-selections.json","utf8")).selections.hvammstangi;
const approvedRaw=fs.readFileSync(selected.source.file,"utf8");assert.equal(crypto.createHash("sha256").update(approvedRaw).digest("hex"),selected.source.sha256);
const approved=JSON.parse(approvedRaw).features.find(f=>f.properties.IDFERILL===3487&&f.properties.OBJECTID===selected.source.objectid&&f.properties.NAKVAEMNIFERLIS===selected.source.tier);assert(approved);
const ids=[3487,3585,3586],features=ids.map(id=>owner.features.find(f=>f.properties.IDFERILL===id));
const lines=features.map(f=>{const p=f.properties;assert.equal(p.NAKVAEMNIFERLIS,0);return {sourceId:p.IDFERILL,objectid:p.OBJECTID,idbutur:p.IDBUTUR,name:p.STUTTNAFNLEIDAR,tier:0,evidenceRef:`${file}#IDFERILL=${p.IDFERILL}&OBJECTID=${p.OBJECTID}&tier=0`,vertices:f.geometry.coordinates.map(([lon,lat,z])=>({...forward3057(lat,lon),z}))};});
assert.deepEqual(features[0].geometry.coordinates[0].slice(0,2),[selected.wgs84.longitude,selected.wgs84.latitude]);assert.deepEqual(approved.geometry.coordinates[0].slice(0,2),features[0].geometry.coordinates[0].slice(0,2));
const end=lines[0].vertices[0],endpoint={placeId:"hvammstangi",x:end.x,y:end.y};
const localJ=lines[2].vertices[0],ringJ=ring.lines.find(l=>l.sourceId===3584).vertices[0];
const junctionGapM=Math.hypot(localJ.x-ringJ.x,localJ.y-ringJ.y);assert(junctionGapM<=.005);
assert.equal(ringJ.x,ring.lines.find(l=>l.sourceId===3825).vertices.at(-1).x);assert.equal(ringJ.y,ring.lines.find(l=>l.sourceId===3825).vertices.at(-1).y);
const linesById=new Map(lines.map(l=>[l.sourceId,l])),rows=[];
for(const other of ["reykjavik-raudavatn","selfoss","hella","egilsstadir","seydisfjordur","borgarnes"])for(const reverse of [false,true]){
 const local=composeGeometryPath({crs:"EPSG:3057",tier:0,lines,from:reverse?localJ:endpoint,to:reverse?endpoint:localJ});assert.equal(local.status,"geometry_only");
 const target=other==="borgarnes"?borgarnesEndpointPoint(ring):other;
 const candidates=[];
 for(const [option,fn]of[["south",composeSouthViaNCut],["north",composeNorthViaNCut]]){
  const r=reverse?fn(target,ringJ,ring):fn(ringJ,target,ring);if(r.status!=="geometry_only"){candidates.push({option,status:r.status,reason:r.reason});continue;}
  const a={tier:0,result:{...local,linesById}},b={tier:2,result:r};const g=assembleSnaefellsnesLegs(reverse?[b,a]:[a,b]);assert(g);
  candidates.push({option,status:"geometry_only",lengthM:g.lengthM,geometryId:g.components.map(c=>c.geometryId)});
 }
 const successful=candidates.filter(c=>c.status==="geometry_only").sort((a,b)=>a.lengthM-b.lengthM);assert(successful.length);
 rows.push({from:reverse?other:"hvammstangi",to:reverse?"hvammstangi":other,default:successful[0].option,offered:successful.filter(c=>c.lengthM<=successful[0].lengthM+100000).map(c=>c.option),candidates});
}
const local=composeGeometryPath({crs:"EPSG:3057",tier:0,lines,from:endpoint,to:localJ});
const report={source:{file,sha256:crypto.createHash("sha256").update(raw).digest("hex")},selection:selected,endpoint,endpointEvidence:{approvedObjectId:selected.source.objectid,approvedTier:selected.source.tier,approvedVertices:approved.geometry.coordinates.length,ownerObjectId:features[0].properties.OBJECTID,ownerTier:0,ownerVertices:features[0].geometry.coordinates.length,endpointSameXY:true},junction:{local:localJ,ring:ringJ,sourceId:3584,vertexIndex:0,alsoSourceId:3825,alsoVertexIndex:ring.lines.find(l=>l.sourceId===3825).vertices.length-1,gapM:junctionGapM},localLengthM:local.lengthM,localSourceIds:local.slices.map(s=>s.sourceId),additions:lines.map(l=>({sourceId:l.sourceId,objectid:l.objectid,idbutur:l.idbutur,vertices:l.vertices.length})),rows};
fs.writeFileSync(new URL('./probe-output.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,selection:undefined,source:undefined},null,2));
