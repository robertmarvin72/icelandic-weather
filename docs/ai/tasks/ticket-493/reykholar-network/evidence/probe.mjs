// Read-only retained-data probe. Writes task-local evidence only.
import fs from "node:fs";
import crypto from "node:crypto";
import assert from "node:assert/strict";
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
const raw=fs.readFileSync(file,"utf8"),geo=JSON.parse(raw),wf=loadWestfjordsCombinedRegionDataset();
const selection=JSON.parse(fs.readFileSync("server_data/winter-route-approach-selections.json","utf8")).selections.reykholar;
const bol=loadBolungarvikRegionDataset(),thing=loadThingeyriRegionDataset(),bild=loadBildudalurRegionDataset();
const features=geo.features.filter(f=>[2662,2035,2973,2062,2061].includes(f.properties.IDFERILL));
const additions=features.map(f=>({sourceId:f.properties.IDFERILL,idbutur:f.properties.IDBUTUR,tier:0,name:f.properties.STUTTNAFNLEIDAR,evidenceRef:`${file}#IDFERILL=${f.properties.IDFERILL}&OBJECTID=${f.properties.OBJECTID}`,vertices:f.geometry.coordinates.map(([lon,lat])=>({...forward3057(lat,lon),z:0}))}));
const approachFeature=features.find(f=>f.properties.IDFERILL===2662);
assert.equal(approachFeature.geometry.coordinates.at(-1)[0],selection.wgs84.longitude);
assert.equal(approachFeature.geometry.coordinates.at(-1)[1],selection.wgs84.latitude);
const v=additions.find(l=>l.sourceId===2662).vertices.at(-1),endpoint={placeId:"reykholar",x:v.x,y:v.y};
const lines=[...wf.lines,...wf.connectors,...bol.lines,...thing.lines,...bild.lines,...additions],rows=[];
const endpoints={...wf.endpoints,sudavik:sudavikEndpoint(),bolungarvik:bol.endpoint,thingeyri:thing.endpoint,bildudalur:bild.endpoint};
for(const corridor of ["shortest","east607","west607"])
for(const id of Object.keys(endpoints))for(const reverse of [false,true]){
 const from=reverse?endpoints[id]:endpoint,to=reverse?endpoint:endpoints[id];
 const g=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:lines.filter(l=>corridor==="east607"?l.sourceId!==2062:corridor==="west607"?l.sourceId!==2973:true),from,to});
 // Record missing graph connections honestly, too.
 const used=g.slices?.map(s=>({sourceId:s.sourceId,idbutur:s.idbutur,fromIndex:s.fromIndex,toIndex:s.toIndex,lengthM:s.lengthM}));
 rows.push({corridor,from:reverse?id:"reykholar",to:reverse?"reykholar":id,status:g.status,reason:g.reason,lengthM:g.lengthM,used});
 console.log(corridor,rows.at(-1).from,rows.at(-1).to,g.status,g.reason??g.lengthM);
}
// The approved source is tier -1 / OBJECTID5263, not the first matching IDFERILL.
const selectedRaw=fs.readFileSync(selection.source.file,"utf8");
assert.equal(crypto.createHash("sha256").update(selectedRaw).digest("hex"),selection.source.sha256);
const selectedFeature=JSON.parse(selectedRaw).features.find(f=>f.properties.IDFERILL===selection.source.idferill&&f.properties.OBJECTID===selection.source.objectid&&f.properties.NAKVAEMNIFERLIS===selection.source.tier);
assert(selectedFeature);const selectedEnd=selectedFeature.geometry.coordinates.at(-1),ownerEnd=approachFeature.geometry.coordinates.at(-1);
assert.deepEqual(selectedEnd.slice(0,2),ownerEnd.slice(0,2));
const chainIds=[2662,2035,2973],chain=chainIds.map(id=>additions.find(l=>l.sourceId===id));
assert.deepEqual(chain[0].vertices[0],chain[1].vertices.at(-1));assert.deepEqual(chain[1].vertices[0],chain[2].vertices.at(-1));
const lengths=additions.map(l=>({sourceId:l.sourceId,name:l.name,idbutur:l.idbutur,vertices:l.vertices.length,lengthM:l.vertices.slice(1).reduce((n,v,i)=>n+Math.hypot(v.x-l.vertices[i].x,v.y-l.vertices[i].y),0)}));
// Prove the minimal three-line addition alone; the western arm is not needed.
const minimalLines=[...wf.lines,...wf.connectors,...bol.lines,...thing.lines,...bild.lines,...chain];
for(const id of Object.keys(endpoints))for(const reverse of [false,true]){
 const g=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:minimalLines,from:reverse?endpoints[id]:endpoint,to:reverse?endpoint:endpoints[id]});
 assert.equal(g.status,"geometry_only");const prior=rows.find(r=>r.corridor==="shortest"&&r.from===(reverse?id:"reykholar")&&r.to===(reverse?"reykholar":id));assert.equal(g.lengthM,prior.lengthM);
}
const bildudalurOptions=[];
for(const corridor of ["halfdan","airport63"])for(const reverse of [false,true]){
 const g=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:minimalLines.filter(l=>l.sourceId!==(corridor==="halfdan"?3111:2088)),from:reverse?bild.endpoint:endpoint,to:reverse?endpoint:bild.endpoint});
 assert.equal(g.status,"geometry_only");bildudalurOptions.push({corridor,from:reverse?"bildudalur":"reykholar",to:reverse?"reykholar":"bildudalur",lengthM:g.lengthM,sourceIds:g.slices.map(v=>v.sourceId)});
}
const report={source:{file,sha256:crypto.createHash("sha256").update(raw).digest("hex")},endpoint,selection,
 endpointEvidence:{approvedObjectId:selection.source.objectid,approvedTier:selection.source.tier,approvedVertexCount:selectedFeature.geometry.coordinates.length,ownerObjectId:approachFeature.properties.OBJECTID,ownerTier:approachFeature.properties.NAKVAEMNIFERLIS,ownerVertexCount:approachFeature.geometry.coordinates.length,endpointSameXY:true,interiorGeometrySame:false,sourceElevation:ownerEnd[2]},
 minimalChain:{sourceIds:chainIds,lengthM:lengths.filter(l=>chainIds.includes(l.sourceId)).reduce((n,l)=>n+l.lengthM,0),directionsVerified:20},
 additions:lengths,bildudalurOptions,rows};
fs.writeFileSync(new URL("./probe-output.json",import.meta.url),JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({minimalChain:report.minimalChain,endpointEvidence:report.endpointEvidence,additions:lengths,bildudalurOptions}));
