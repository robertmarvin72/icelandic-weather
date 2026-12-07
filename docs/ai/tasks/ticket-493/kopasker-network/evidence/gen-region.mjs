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






const probe=JSON.parse(fs.readFileSync(new URL('./probe-output.json',import.meta.url))),file=probe.source.file,raw=fs.readFileSync(file),owner=JSON.parse(raw),selection=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.kopasker;
assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),probe.source.sha256);
const ids=probe.retainedPackage.newIds;assert.equal(ids.length,39);
const lines=ids.map(id=>{const f=owner.features.find(f=>f.properties.IDFERILL===id),p=f.properties;assert.equal(p.NAKVAEMNIFERLIS,0);return {sourceId:id,objectid:p.OBJECTID,tier:0,idbutur:p.IDBUTUR,veghluti:p.VEGHLUTI,name:p.STUTTNAFNLEIDAR,evidenceRef:file+'#IDFERILL='+id+'&OBJECTID='+p.OBJECTID+'&tier=0',vertices:f.geometry.coordinates.map(([lon,lat,z])=>({...forward3057(lat,lon),z}))};});
const selected=owner.features.find(f=>f.properties.IDFERILL===8674),south=owner.features.find(f=>f.properties.IDFERILL===3706),north=owner.features.find(f=>f.properties.IDFERILL===2443),v=lines.find(l=>l.sourceId===3706).vertices.at(-1);
assert.deepEqual(selected.geometry.coordinates[0],south.geometry.coordinates.at(-1));assert.deepEqual(selected.geometry.coordinates[0],north.geometry.coordinates[0]);assert.deepEqual(selected.geometry.coordinates[0].slice(0,2),[selection.wgs84.longitude,selection.wgs84.latitude]);
const point={id:'kopasker-route',labelIs:'Kópasker',labelEn:'Kópasker',lat:selection.wgs84.latitude,lon:selection.wgs84.longitude,sourceId:3706,vertexIndex:26,tier:0,objectid:4352,nativeX:v.x,nativeY:v.y,nativeZ:null,selectionRef:'winter-route-approach-selections.json#selections.kopasker'};
const hus=JSON.parse(fs.readFileSync('server_data/winter-route-husavik-region.json'));
const doc={schemaVersion:1,crs:'EPSG:3057',tier:0,source:{file,sha256:probe.source.sha256,selectionRef:point.selectionRef,selectedSourceId:8674,selectedVertexIndex:0,endpointAlias:'8674 START = 3706 END = 2443 START; source Z 0 is unknown'},lines,departures:{south870:{blockedSourceId:2443},north870:{blockedSourceId:3706}},approaches:{...hus.approaches,coast85:{sourceId:3147,vertexIndex:21,ringSourceId:3264,ringVertexIndex:3,alsoRingSourceId:3190,alsoRingVertexIndex:0}},points:[point],nameEnOverrides:{'Kópasker':'Kópasker'}};
fs.writeFileSync('server_data/winter-route-kopasker-region.json',JSON.stringify(doc,null,1)+'\n');console.log({newLines:lines.length,point});
