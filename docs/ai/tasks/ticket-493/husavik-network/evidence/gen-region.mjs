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






const proof=JSON.parse(fs.readFileSync(new URL('./coast-exclusion.json',import.meta.url)));assert.equal(proof.rows.length,62);assert(proof.minExtraM>100000);
const file='docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson',raw=fs.readFileSync(file),owner=JSON.parse(raw),selection=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.husavik;
const ids=[3093,2586,2587,2588,3091,2620,2603,2622,2641,2483];
const lines=ids.map(id=>{const f=owner.features.find(f=>f.properties.IDFERILL===id),p=f.properties;assert.equal(p.NAKVAEMNIFERLIS,0);return {sourceId:id,objectid:p.OBJECTID,tier:0,idbutur:p.IDBUTUR,veghluti:p.VEGHLUTI,name:p.STUTTNAFNLEIDAR,evidenceRef:file+'#IDFERILL='+id+'&OBJECTID='+p.OBJECTID+'&tier=0',vertices:f.geometry.coordinates.map(([lon,lat,z])=>({...forward3057(lat,lon),z}))};});
const f=owner.features.find(f=>f.properties.IDFERILL===3093),chosen=owner.features.find(f=>f.properties.IDFERILL===3092),v=lines[0].vertices.at(-1);assert.deepEqual(f.geometry.coordinates.at(-1),chosen.geometry.coordinates[0]);assert.deepEqual(f.geometry.coordinates.at(-1).slice(0,2),[selection.wgs84.longitude,selection.wgs84.latitude]);
const point={id:'husavik-route',labelIs:'Húsavík',labelEn:'Húsavík',lat:selection.wgs84.latitude,lon:selection.wgs84.longitude,sourceId:3093,vertexIndex:lines[0].vertices.length-1,tier:0,objectid:3420,nativeX:v.x,nativeY:v.y,nativeZ:null,selectionRef:'winter-route-approach-selections.json#selections.husavik'};
const doc={schemaVersion:1,crs:'EPSG:3057',tier:0,source:{file,sha256:crypto.createHash('sha256').update(raw).digest('hex'),selectionRef:point.selectionRef,selectedSourceId:3092,selectedVertexIndex:0,endpointAlias:'3092 START = 3093 END; source Z 0 is unknown'},lines,approaches:{kaldakinn:{sourceId:3091,vertexIndex:0,ringSourceId:3391,ringVertexIndex:2,alsoRingSourceId:2607,alsoRingVertexIndex:0},holasandur:{sourceId:2483,vertexIndex:0,ringSourceId:1909,ringVertexIndex:0,alsoRingSourceId:3079,alsoRingVertexIndex:3}},points:[point],nameEnOverrides:{'Húsavík':'Húsavík'}};
fs.writeFileSync('server_data/winter-route-husavik-region.json',JSON.stringify(doc,null,1)+'\n');console.log({lines:lines.length,point});
