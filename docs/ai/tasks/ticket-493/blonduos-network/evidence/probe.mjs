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
const file="docs/ai/tasks/ticket-500/acquisition/samples/raw-BATCH-5.json",raw=fs.readFileSync(file,"utf8"),features=JSON.parse(raw).features;
const selected=JSON.parse(fs.readFileSync("server_data/winter-route-approach-selections.json","utf8")).selections.blonduos;
assert.equal(crypto.createHash("sha256").update(raw).digest("hex"),selected.source.sha256);
const approved=features.find(f=>f.properties.IDFERILL===2593&&f.properties.OBJECTID===5668&&f.properties.NAKVAEMNIFERLIS===-1),tier2=features.find(f=>f.properties.IDFERILL===2593&&f.properties.OBJECTID===1155&&f.properties.NAKVAEMNIFERLIS===2);assert(approved&&tier2);
assert.deepEqual(approved.geometry.coordinates.at(-1).slice(0,2),[selected.wgs84.longitude,selected.wgs84.latitude]);assert.deepEqual(approved.geometry.coordinates.at(-1),tier2.geometry.coordinates.at(-1));
const ring=loadGeometryDataset(),line=ring.lines.find(l=>l.sourceId===2593);assert.equal(line.vertices.length,2);
const v=line.vertices.at(-1),endpoint={placeId:"blonduos",x:v.x,y:v.y},native=forward3057(selected.wgs84.latitude,selected.wgs84.longitude),projectionGapM=Math.hypot(native.x-v.x,native.y-v.y);assert(projectionGapM<=.005);
const rows=[];
for(const other of ["reykjavik-raudavatn","selfoss","hella","egilsstadir","seydisfjordur","borgarnes","hvammstangi"])for(const reverse of [false,true]){
 const candidates=[];
 for(const [id,fn]of[["uncut-policy",composeSouthViaNCut],["n-cut-policy",composeNorthViaNCut]]){
  let g;
  if(other==="hvammstangi"){
   const h=loadHvammstangiRegionDataset(),j=ring.lines.find(l=>l.sourceId===3584).vertices[0];
   const local=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:h.lines,from:reverse?h.endpoint:h.junction,to:reverse?h.junction:h.endpoint});assert.equal(local.status,"geometry_only");
   const r=reverse?fn(j,endpoint,ring):fn(endpoint,j,ring);if(r.status!=="geometry_only")continue;
   const a={tier:0,result:{...local,linesById:new Map(h.lines.map(l=>[l.sourceId,l]))}},b={tier:2,result:r};g=assembleSnaefellsnesLegs(reverse?[a,b]:[b,a]);
  }else{const target=other==="borgarnes"?borgarnesEndpointPoint(ring):other,r=reverse?fn(target,endpoint,ring):fn(endpoint,target,ring);if(r.status==="geometry_only")g=assembleSnaefellsnesLegs([{tier:2,result:r}]);}
  if(g)candidates.push({id,lengthM:g.lengthM,status:"geometry_only"});
 }
 const sorted=candidates.sort((a,b)=>a.lengthM-b.lengthM);assert(sorted.length);
 rows.push({from:reverse?other:"blonduos",to:reverse?"blonduos":other,default:sorted[0].id,offered:sorted.filter(c=>c.lengthM<=sorted[0].lengthM+100000).map(c=>c.id),candidates});
}
const report={selection:selected,endpoint,sourceId:2593,vertexIndex:1,datasetVersion:ring.datasetVersion,endpointEvidence:{approvedObjectId:5668,approvedTier:-1,approvedVertices:approved.geometry.coordinates.length,runtimeSourceObjectId:1155,runtimeTier:2,runtimeVertices:line.vertices.length,sameWgs84:true,projectionGapM,sourceZ:v.z},rows};
fs.writeFileSync(new URL('./probe-output.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,selection:undefined},null,2));
