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



const file='docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson',raw=fs.readFileSync(file),owner=JSON.parse(raw),ring=loadGeometryDataset();
const selected=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.saudarkrokur;
const source=owner.features.find(f=>f.properties.IDFERILL===2485);assert.deepEqual(source.geometry.coordinates.at(-1).slice(0,2),[selected.wgs84.longitude,selected.wgs84.latitude]);
const ids=[2715,2716,2717];const lines=ids.map(id=>{const f=owner.features.find(f=>f.properties.IDFERILL===id);assert.equal(f.properties.NAKVAEMNIFERLIS,0);return {tier:0,sourceId:id,objectid:f.properties.OBJECTID,idbutur:f.properties.IDBUTUR,vertices:f.geometry.coordinates.map(([lon,lat,z])=>({...forward3057(lat,lon),z}))};});
const endpoint=lines[0].vertices.at(-1),junction=lines.at(-1).vertices[0];assert.deepEqual(endpoint,forwardWithZ(selected.wgs84.latitude,selected.wgs84.longitude));
function forwardWithZ(lat,lon){return {...forward3057(lat,lon),z:0};}
const nearest=(p)=>ring.lines.flatMap(l=>l.vertices.map((v,i)=>({sourceId:l.sourceId,vertexIndex:i,vertex:v,gapM:Math.hypot(v.x-p.x,v.y-p.y)}))).sort((a,b)=>a.gapM-b.gapM).slice(0,3);
const matches=nearest(junction);const local=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:endpoint,to:junction});assert.equal(local.status,'geometry_only');
const rows=[];if(matches[0].gapM<=.005)for(const other of ['reykjavik-raudavatn','selfoss','hella','egilsstadir','seydisfjordur','borgarnes'])for(const reverse of [false,true]){const g=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:reverse?junction:endpoint,to:reverse?endpoint:junction});const target=other==='borgarnes'?borgarnesEndpointPoint(ring):other,candidates=[];for(const [id,fn]of [['uncut',composeSouthViaNCut],['n-cut',composeNorthViaNCut]]){const r=reverse?fn(target,matches[0].vertex,ring):fn(matches[0].vertex,target,ring);if(r.status!=='geometry_only')continue;const a={tier:0,result:{...g,linesById:new Map(lines.map(l=>[l.sourceId,l]))}},b={tier:2,result:r};const assembled=assembleSnaefellsnesLegs(reverse?[b,a]:[a,b]);if(assembled)candidates.push({id,lengthM:assembled.lengthM});}candidates.sort((a,b)=>a.lengthM-b.lengthM);assert(candidates.length);rows.push({from:reverse?other:'saudarkrokur',to:reverse?'saudarkrokur':other,candidates,offered:candidates.filter(c=>c.lengthM<=candidates[0].lengthM+100000)});}
const alternative=owner.features.filter(f=>['3067','3038'].includes(String(f.properties.IDFERILL))).map(f=>({sourceId:f.properties.IDFERILL,road:f.properties.VEGNR,start:f.geometry.coordinates[0],end:f.geometry.coordinates.at(-1),nearestEnd:nearest(forward3057(f.geometry.coordinates.at(-1)[1],f.geometry.coordinates.at(-1)[0]))}));
const report={source:{file,sha256:crypto.createHash('sha256').update(raw).digest('hex')},selection:selected,sourceEndpoint:{sourceId:2485,objectid:source.properties.OBJECTID,tier:source.properties.NAKVAEMNIFERLIS,vertexIndex:source.geometry.coordinates.length-1},endpoint,junction,matches,localLengthM:local.lengthM,lines,alternative,rows};fs.writeFileSync(new URL('./probe-output.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({endpoint,junction,matches,localLengthM:local.lengthM,lines:lines.map(l=>({sourceId:l.sourceId,objectid:l.objectid,idbutur:l.idbutur})),alternative,rows:rows.filter(r=>r.from==='saudarkrokur')},null,2));
