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






const file='docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson',raw=fs.readFileSync(file),owner=JSON.parse(raw),selection=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.siglufjordur;
const west=[3240,3503,3299,3277,3035,3036,3037,3032,3066,2638,2656],east=[3564,3562,2953,2958,2738,2959,2721,2978,3565,2957,54721,3530,3517,3567,3501,3568,3017],ids=[...west,...east,3067,3038];
const lines=ids.map(id=>{const f=owner.features.find(f=>f.properties.IDFERILL===id),p=f.properties;assert.equal(p.NAKVAEMNIFERLIS,0);return {sourceId:id,objectid:p.OBJECTID,tier:0,idbutur:p.IDBUTUR,veghluti:p.VEGHLUTI,name:p.STUTTNAFNLEIDAR,evidenceRef:file+'#IDFERILL='+id+'&OBJECTID='+p.OBJECTID+'&tier=0',vertices:f.geometry.coordinates.map(([lon,lat,z])=>({...forward3057(lat,lon),z}))};});
const f=owner.features.find(f=>f.properties.IDFERILL===3564),v=lines.find(l=>l.sourceId===3564).vertices[0];assert.deepEqual(f.geometry.coordinates[0].slice(0,2),[selection.wgs84.longitude,selection.wgs84.latitude]);
const point={id:'siglufjordur-route',labelIs:'Siglufjörður',labelEn:'Siglufjörður',lat:selection.wgs84.latitude,lon:selection.wgs84.longitude,sourceId:3564,vertexIndex:0,tier:0,objectid:4113,nativeX:v.x,nativeY:v.y,nativeZ:v.z};
const doc={schemaVersion:1,crs:'EPSG:3057',tier:0,source:{file,sha256:crypto.createHash('sha256').update(raw).digest('hex'),elevation:'Retained source Z; not survey or returned forecast elevation',selectionRef:'winter-route-approach-selections.json#selections.siglufjordur'},lines,approaches:{west76:{sourceId:2656,vertexIndex:0,ringSourceId:2733,ringVertexIndex:0,alsoRingSourceId:2734,alsoRingVertexIndex:2},east82:{sourceId:3017,vertexIndex:0,ringSourceId:3015,ringVertexIndex:2,alsoRingSourceId:2995,alsoRingVertexIndex:0}},points:[point],nameEnOverrides:{'Siglufjörður':'Siglufjörður'}};
fs.writeFileSync('server_data/winter-route-siglufjordur-region.json',JSON.stringify(doc,null,1)+'\n');console.log(JSON.stringify({lines:lines.length,point}));
