// Read-only retained-data probe. Writes task-local evidence only.
import fs from "node:fs";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import {loadReykholarRegionDataset} from "../../../../../../api/_lib/winterRoute/reykholarRegionDataset.js";
import {loadBildudalurRegionDataset} from "../../../../../../api/_lib/winterRoute/bildudalurRegionDataset.js";
import {loadThingeyriRegionDataset} from "../../../../../../api/_lib/winterRoute/thingeyriRegionDataset.js";
import {loadBolungarvikRegionDataset} from "../../../../../../api/_lib/winterRoute/bolungarvikRegionDataset.js";
import {sudavikEndpoint} from "../../../../../../api/_lib/winterRoute/sudavikNetworkRoute.js";
import {composeGeometryPath} from "../../../../../../api/_lib/winterRoute/geometryComposition.js";
import {loadWestfjordsCombinedRegionDataset} from "../../../../../../api/_lib/winterRoute/westfjordsCombinedRegionDataset.js";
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
const raw=fs.readFileSync(file,"utf8"),owner=JSON.parse(raw),wf=loadWestfjordsCombinedRegionDataset();
const selection=JSON.parse(fs.readFileSync("server_data/winter-route-approach-selections.json","utf8")).selections.drangsnes;
const ids=[3890,3185,3245],features=ids.map(id=>owner.features.find(f=>f.properties.IDFERILL===id));
const additions=features.map(f=>({sourceId:f.properties.IDFERILL,idbutur:f.properties.IDBUTUR,tier:0,name:f.properties.STUTTNAFNLEIDAR,evidenceRef:`${file}#IDFERILL=${f.properties.IDFERILL}&OBJECTID=${f.properties.OBJECTID}&tier=0`,vertices:f.geometry.coordinates.map(([lon,lat,z])=>({...forward3057(lat,lon),z}))}));
assert(features.every(f=>f.properties.NAKVAEMNIFERLIS===0));
for(let i=0;i<2;i++){assert.equal(additions[i].vertices.at(-1).x,additions[i+1].vertices[0].x);assert.equal(additions[i].vertices.at(-1).y,additions[i+1].vertices[0].y);}
const selectedRaw=fs.readFileSync(selection.source.file,"utf8");assert.equal(crypto.createHash("sha256").update(selectedRaw).digest("hex"),selection.source.sha256);
const selectedFeature=JSON.parse(selectedRaw).features.find(f=>f.properties.IDFERILL===selection.source.idferill&&f.properties.OBJECTID===selection.source.objectid&&f.properties.NAKVAEMNIFERLIS===selection.source.tier);assert(selectedFeature);
const ownerEnd=features[2].geometry.coordinates.at(-1);assert.deepEqual(ownerEnd.slice(0,2),selectedFeature.geometry.coordinates.at(-1).slice(0,2));assert.deepEqual(ownerEnd.slice(0,2),[selection.wgs84.longitude,selection.wgs84.latitude]);
const v=additions[2].vertices.at(-1),endpoint={placeId:"drangsnes",x:v.x,y:v.y};
const bol=loadBolungarvikRegionDataset(),thing=loadThingeyriRegionDataset(),bild=loadBildudalurRegionDataset(),reyk=loadReykholarRegionDataset();
const lines=[...wf.lines,...wf.connectors,...bol.lines,...thing.lines,...bild.lines,...reyk.lines,...additions];
const endpoints={...wf.endpoints,sudavik:sudavikEndpoint(),bolungarvik:bol.endpoint,thingeyri:thing.endpoint,bildudalur:bild.endpoint,reykholar:reyk.endpoint},rows=[];
function measure(toId,target,corridor="shortest"){
 for(const reverse of [false,true]){
  const g=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:lines.filter(l=>l.sourceId!==(corridor==="halfdan"?3111:corridor==="airport63"?2088:null)),from:reverse?target:endpoint,to:reverse?endpoint:target});
  assert.equal(g.status,"geometry_only");
  rows.push({corridor,from:reverse?toId:"drangsnes",to:reverse?"drangsnes":toId,lengthM:g.lengthM,status:g.status,slices:g.slices.map(s=>({sourceId:s.sourceId,fromIndex:s.fromIndex,toIndex:s.toIndex,lengthM:s.lengthM}))});
 }
}
for(const [id,target]of Object.entries(endpoints))measure(id,target);
for(const corridor of ["halfdan","airport63"])measure("bildudalur",bild.endpoint,corridor);
const entry=features[0].geometry.coordinates[0];
const entryMatches=owner.features.flatMap(f=>f.geometry.coordinates.flatMap((p,i)=>p[0]===entry[0]&&p[1]===entry[1]?[{sourceId:f.properties.IDFERILL,vertexIndex:i,vertexCount:f.geometry.coordinates.length}]:[]));
const local=additions.map(l=>({sourceId:l.sourceId,name:l.name,idbutur:l.idbutur,vertices:l.vertices.length,lengthM:l.vertices.slice(1).reduce((n,v,i)=>n+Math.hypot(v.x-l.vertices[i].x,v.y-l.vertices[i].y),0)}));
const report={source:{file,sha256:crypto.createHash("sha256").update(raw).digest("hex")},selection,endpoint,
 endpointEvidence:{approvedObjectId:selection.source.objectid,approvedTier:selection.source.tier,approvedVertexCount:selectedFeature.geometry.coordinates.length,ownerObjectId:features[2].properties.OBJECTID,ownerTier:0,ownerVertexCount:features[2].geometry.coordinates.length,endpointSameXY:true,sourceZ:ownerEnd[2]},entryMatches,local,localLengthM:local.reduce((n,l)=>n+l.lengthM,0),rows};
fs.writeFileSync(new URL("./probe-output.json",import.meta.url),JSON.stringify(report,null,2)+"\n");console.log(JSON.stringify({...report,selection:undefined,source:undefined,rows:rows.map(r=>({...r,slices:undefined}))},null,2));
