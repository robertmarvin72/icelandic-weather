// Offline, retained owner data only. No application imports of docs/.
import fs from "node:fs";
import crypto from "node:crypto";
import assert from "node:assert/strict";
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
const raw=fs.readFileSync(file,"utf8"),owner=JSON.parse(raw);
const selected=JSON.parse(fs.readFileSync("server_data/winter-route-approach-selections.json","utf8")).selections.reykholar;
const selectedRaw=fs.readFileSync(selected.source.file,"utf8");assert.equal(crypto.createHash("sha256").update(selectedRaw).digest("hex"),selected.source.sha256);
const approved=JSON.parse(selectedRaw).features.find(f=>f.properties.IDFERILL===2662&&f.properties.OBJECTID===selected.source.objectid&&f.properties.NAKVAEMNIFERLIS===selected.source.tier);assert(approved);
const ids=[2662,2035,2973],features=ids.map(id=>owner.features.find(f=>f.properties.IDFERILL===id));
const lines=features.map(f=>{
 const p=f.properties;assert.equal(p.NAKVAEMNIFERLIS,0);assert.equal(String(p.VEGNR),p.IDFERILL===2973?"607":"606");
 return {sourceId:p.IDFERILL,objectid:p.OBJECTID,idbutur:p.IDBUTUR,tier:0,veghluti:p.VEGHLUTI,name:p.STUTTNAFNLEIDAR,evidenceRef:`${file}#IDFERILL=${p.IDFERILL}&OBJECTID=${p.OBJECTID}&tier=0`,vertices:f.geometry.coordinates.map(([lon,lat,z])=>({...forward3057(lat,lon),z}))};
});
const end=features[0].geometry.coordinates.at(-1);assert.equal(end[0],selected.wgs84.longitude);assert.equal(end[1],selected.wgs84.latitude);assert.deepEqual(end.slice(0,2),approved.geometry.coordinates.at(-1).slice(0,2));
for(let i=0;i<2;i++){assert.equal(lines[i].vertices[0].x,lines[i+1].vertices.at(-1).x);assert.equal(lines[i].vertices[0].y,lines[i+1].vertices.at(-1).y);}
const v=lines[0].vertices.at(-1);
const point={id:"reykholar-route",labelIs:"Reykhólar",labelEn:"Reykhólar",lat:end[1],lon:end[0],sourceId:2662,vertexIndex:lines[0].vertices.length-1,nativeX:v.x,nativeY:v.y,nativeZ:end[2]};
// No existing registry point at this exact endpoint: do not assign another ID to the same XY.
for(const name of fs.readdirSync("server_data").filter(n=>n.endsWith(".json")&&n!=="winter-route-reykholar-region.json")){
 const doc=JSON.parse(fs.readFileSync(`server_data/${name}`,"utf8"));
 for(const p of doc.points??[])assert(!(p.nativeX===v.x&&p.nativeY===v.y),`existing point ${p.id}`);
}
const doc={schemaVersion:1,crs:"EPSG:3057",tier:0,source:{file,sha256:crypto.createHash("sha256").update(raw).digest("hex"),elevation:"Retained source Z, not a confirmed survey elevation or Open-Meteo returned elevation",approvedEndpointSource:selected.source},lines,points:[point],nameEnOverrides:{"Reykhólasveitarvegur":"Reykhólasveitarvegur"}};
fs.writeFileSync("server_data/winter-route-reykholar-region.json",JSON.stringify(doc,null,1)+"\n");console.log(JSON.stringify({lines:ids,point}));
