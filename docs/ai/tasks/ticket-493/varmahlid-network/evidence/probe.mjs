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




import {composeRetainedRingCandidates,loadHvammstangiNetworkRegion} from '../../../../../../api/_lib/winterRoute/hvammstangiNetworkRoute.js';
import {loadSnaefellsnesNetworkContext,SNAEFELLSNES_NETWORK_IDS} from '../../../../../../api/_lib/winterRoute/snaefellsnesNetworkRoute.js';
import {loadSkagastrondRegionDataset} from '../../../../../../api/_lib/winterRoute/skagastrondRegionDataset.js';
import {loadSaudarkrokurRegionDataset} from '../../../../../../api/_lib/winterRoute/saudarkrokurRegionDataset.js';
import {blonduosForecastPoint} from '../../../../../../api/_lib/winterRoute/blonduosEndpoint.js';
const ring=loadGeometryDataset(),selection=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.varmahlid;
const sourceFile='docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson',raw=fs.readFileSync(sourceFile),owner=JSON.parse(raw),source=owner.features.find(f=>f.properties.IDFERILL===2477);
assert.deepEqual(source.geometry.coordinates.at(-1).slice(0,2),[selection.wgs84.longitude,selection.wgs84.latitude]);
const line=ring.lines.find(l=>l.sourceId===2477),vertex=line.vertices[1],other=ring.lines.find(l=>l.sourceId===2734).vertices[0];assert.equal(vertex.x,other.x);assert.equal(vertex.y,other.y);
const pilotSource='docs/ai/tasks/ticket-483/samples/wfs-vegnr1-all.json',pilotRaw=fs.readFileSync(pilotSource),pilot=JSON.parse(pilotRaw.toString('latin1'));const retained=pilot.features.find(f=>f.properties.IDFERILL===2477&&f.properties.OBJECTID===1356&&f.properties.NAKVAEMNIFERLIS===2);assert(retained);assert.deepEqual(retained.geometry.coordinates.at(-1),[vertex.x,vertex.y,vertex.z]);
const projected=forward3057(selection.wgs84.latitude,selection.wgs84.longitude),projectionGapM=Math.hypot(projected.x-vertex.x,projected.y-vertex.y);assert(projectionGapM<=.005);
const context=(approach)=>{const base=loadHvammstangiNetworkRegion(approach),skaga=loadSkagastrondRegionDataset(),saud=loadSaudarkrokurRegionDataset();return {...base,lines:[...base.lines,...skaga.lines,...saud.lines],points:[...base.points,blonduosForecastPoint(),...skaga.points,...saud.points],regionVersion:'offline-varmahlid-probe'};};
const ds=loadSnaefellsnesNetworkContext(context()),rows=[];
for(const target of [...SNAEFELLSNES_NETWORK_IDS,'sudavik','bolungarvik','thingeyri','bildudalur','reykholar','drangsnes','hvammstangi','blonduos','skagastrond','saudarkrokur'])for(const forward of [true,false]){
 let candidates,offered;
 if(target==='saudarkrokur'){const local=loadSaudarkrokurRegionDataset(),g=composeGeometryPath({crs:'EPSG:3057',tier:0,lines:local.lines,from:forward?local.junction:local.endpoint,to:forward?local.endpoint:local.junction});assert.equal(g.status,'geometry_only');candidates=new Map([['direct',g]]);offered=['direct'];}
 else ({candidates,offered}=composeRetainedRingCandidates({ds,junction:{ring:vertex},forward,other:target,contextForApproach:context}));
 assert(offered.length,target);rows.push({from:forward?'varmahlid':target,to:forward?target:'varmahlid',default:offered[0],offered,candidates:[...candidates].map(([id,g])=>({id,lengthM:g.lengthM}))});
}
assert.equal(rows.length,52);
const existingPoints=[];for(const file of fs.readdirSync('server_data').filter(f=>f.endsWith('.json'))){const d=JSON.parse(fs.readFileSync('server_data/'+file));for(const p of d.points??[])if(p.nativeX===vertex.x&&p.nativeY===vertex.y)existingPoints.push({file,id:p.id});}
const report={source:{file:sourceFile,sha256:crypto.createHash('sha256').update(raw).digest('hex'),idferill:2477,objectid:source.properties.OBJECTID,tier:source.properties.NAKVAEMNIFERLIS,endpoint:'END'},selection,runtime:{sourceId:2477,objectid:1356,evidenceRef:line.evidenceRef,pilotSource,pilotSourceSha256:crypto.createHash('sha256').update(pilotRaw).digest('hex'),tier:line.tier,vertexIndex:1,vertex,also:{sourceId:2734,vertexIndex:0},datasetVersion:ring.datasetVersion},projected,projectionGapM,existingPoints,directions:rows.length,compositions:rows.reduce((n,r)=>n+r.offered.length,0),rows};fs.writeFileSync(new URL('./probe-output.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,selection:undefined,rows:rows.filter(r=>r.from==='varmahlid'&&['reykjavik-raudavatn','egilsstadir','saudarkrokur','blonduos','skagastrond','hvammstangi'].includes(r.to))},null,2));
