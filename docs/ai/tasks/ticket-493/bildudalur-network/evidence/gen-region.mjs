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
const ids=[2273,2088,3111,34243,2997,2319,2318];
const features=ids.map(id=>owner.features.find(f=>f.properties.IDFERILL===id));
const lines=features.map(f=>{
 const p=f.properties;assert.equal(p.NAKVAEMNIFERLIS,0);assert.equal(String(p.VEGNR),p.IDFERILL===2273?"619":"63");
 return {sourceId:p.IDFERILL,objectid:p.OBJECTID,idbutur:p.IDBUTUR,tier:0,veghluti:p.VEGHLUTI,name:p.STUTTNAFNLEIDAR,evidenceRef:`${file}#IDFERILL=${p.IDFERILL}&OBJECTID=${p.OBJECTID}&tier=0`,vertices:f.geometry.coordinates.map(([lon,lat])=>({...forward3057(lat,lon),z:0}))};
});
const selected=JSON.parse(fs.readFileSync("server_data/winter-route-approach-selections.json","utf8")).selections.bildudalur;
assert.equal(features[0].geometry.coordinates[0][0],selected.wgs84.longitude);
assert.equal(features[0].geometry.coordinates[0][1],selected.wgs84.latitude);
const v=lines[0].vertices[0];assert.deepEqual(v,lines[1].vertices.at(-1));assert.deepEqual(v,lines[2].vertices[0]);
function point(id,labelIs,labelEn,sourceId,vertexIndex){
 const line=lines.find(l=>l.sourceId===sourceId),vertex=line.vertices[vertexIndex];
 const [lon,lat]=features.find(f=>f.properties.IDFERILL===sourceId).geometry.coordinates[vertexIndex];
 return {id,labelIs,labelEn,lat,lon,sourceId,vertexIndex,nativeX:vertex.x,nativeY:vertex.y,nativeZ:null};
}
// Retained inner vertex nearest the midpoint of planar chainage; never a summit claim.
function midpoint(sourceIds){
 const samples=[];let length=0;
 for(const sourceId of sourceIds){const vs=lines.find(l=>l.sourceId===sourceId).vertices;
 for(let i=0;i<vs.length;i++){if(i)length+=Math.hypot(vs[i].x-vs[i-1].x,vs[i].y-vs[i-1].y);samples.push({sourceId,vertexIndex:i,chainageM:length});}}
 const inner=samples.filter(s=>s.vertexIndex>0&&s.vertexIndex<lines.find(l=>l.sourceId===s.sourceId).vertices.length-1);
 inner.sort((a,b)=>Math.abs(a.chainageM-length/2)-Math.abs(b.chainageM-length/2));return {...inner[0],legLengthM:length};
}
const h=midpoint([2088]),east=midpoint([3111,34243,2997,2319,2318]);
const points=[point("bildudalur-route","Bíldudalur","Bíldudalur",2273,0),point("halfdan-route","Leiðarpunktur á Hálfdáni","Route point on Hálfdán",h.sourceId,h.vertexIndex),point("bildudalsvegur-route","Leiðarpunktur á Bíldudalsvegi","Route point on Bíldudalsvegur",east.sourceId,east.vertexIndex)];
const doc={schemaVersion:1,crs:"EPSG:3057",tier:0,source:{file,sha256:crypto.createHash("sha256").update(raw).digest("hex"),elevation:"source z=0 is unknown, not measured elevation"},lines,points,nameEnOverrides:{"Bíldudalur-flugvöllur":"Bíldudalur–airport","Flugvöllur-Dynjandisheiði":"Airport–Dynjandisheiði"}};
fs.writeFileSync("server_data/winter-route-bildudalur-region.json",JSON.stringify(doc,null,1)+"\n");
fs.writeFileSync(new URL('./point-selection.json',import.meta.url),JSON.stringify({halfdan:h,east,points},null,2)+"\n");console.log(JSON.stringify({halfdan:h,east,points}));
