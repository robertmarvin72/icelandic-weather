// Read-only retained-data probe. Writes task-local evidence only.
import fs from "node:fs";
import crypto from "node:crypto";
import assert from "node:assert/strict";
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
const selection=JSON.parse(fs.readFileSync("server_data/winter-route-approach-selections.json","utf8")).selections.bildudalur;
const bol=loadBolungarvikRegionDataset(),thing=loadThingeyriRegionDataset();
const features=geo.features.filter(f=>[2273,2088,2997,3111,2318,2319,34243].includes(f.properties.IDFERILL));
const additions=features.map(f=>({sourceId:f.properties.IDFERILL,idbutur:f.properties.IDBUTUR,tier:0,name:f.properties.STUTTNAFNLEIDAR,evidenceRef:`${file}#IDFERILL=${f.properties.IDFERILL}&OBJECTID=${f.properties.OBJECTID}`,vertices:f.geometry.coordinates.map(([lon,lat])=>({...forward3057(lat,lon),z:0}))}));
const approachFeature=features.find(f=>f.properties.IDFERILL===2273);
assert.equal(approachFeature.geometry.coordinates[0][0],selection.wgs84.longitude);
assert.equal(approachFeature.geometry.coordinates[0][1],selection.wgs84.latitude);
const v=additions.find(l=>l.sourceId===2273).vertices[0],endpoint={placeId:"bildudalur",x:v.x,y:v.y};
const west=additions.find(l=>l.sourceId===2088).vertices.at(-1),east=additions.find(l=>l.sourceId===3111).vertices[0];
assert.equal(v.x,west.x);assert.equal(v.y,west.y);assert.equal(v.x,east.x);assert.equal(v.y,east.y);
const lines=[...wf.lines,...wf.connectors,...bol.lines,...thing.lines,...additions],rows=[];
const endpoints={...wf.endpoints,sudavik:sudavikEndpoint(),bolungarvik:bol.endpoint,thingeyri:thing.endpoint};
for(const corridor of ["shortest","halfdan","east63"])
for(const id of Object.keys(endpoints))for(const reverse of [false,true]){
 const from=reverse?endpoints[id]:endpoint,to=reverse?endpoint:endpoints[id];
 const g=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:lines.filter(l=>corridor==="halfdan"?l.sourceId!==3111:corridor==="east63"?l.sourceId!==2088:true),from,to});
 assert.equal(g.status,"geometry_only");
 const used=g.slices?.map(s=>({sourceId:s.sourceId,idbutur:s.idbutur,fromIndex:s.fromIndex,toIndex:s.toIndex,lengthM:s.lengthM}));
 rows.push({corridor,from:reverse?id:"bildudalur",to:reverse?"bildudalur":id,status:g.status,reason:g.reason,lengthM:g.lengthM,used});
 console.log(corridor,rows.at(-1).from,rows.at(-1).to,g.status,g.reason??g.lengthM);
}
const report={source:{file,sha256:crypto.createHash("sha256").update(raw).digest("hex")},endpoint,selection,additions:additions.map(l=>({sourceId:l.sourceId,name:l.name,idbutur:l.idbutur,vertices:l.vertices.length})),rows};
fs.writeFileSync(new URL("./probe-output.json",import.meta.url),JSON.stringify(report,null,2)+"\n");
