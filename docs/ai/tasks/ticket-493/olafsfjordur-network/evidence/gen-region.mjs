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







const file='docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson',raw=fs.readFileSync(file),owner=JSON.parse(raw),selection=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.olafsfjordur;
const f=owner.features.find(f=>f.properties.IDFERILL===15361),p=f.properties;assert.equal(p.OBJECTID,3277);assert.equal(p.NAKVAEMNIFERLIS,0);assert.deepEqual(f.geometry.coordinates.at(-1).slice(0,2),[selection.wgs84.longitude,selection.wgs84.latitude]);
const line={sourceId:15361,objectid:p.OBJECTID,idbutur:p.IDBUTUR,tier:0,veghluti:p.VEGHLUTI,name:p.STUTTNAFNLEIDAR,evidenceRef:file+'#IDFERILL=15361&OBJECTID=3277&tier=0',vertices:f.geometry.coordinates.map(([lon,lat,z])=>({...forward3057(lat,lon),z}))},v=line.vertices[1];
const retained=JSON.parse(fs.readFileSync('server_data/winter-route-siglufjordur-region.json')),join=retained.lines.find(l=>l.sourceId===3565).vertices.at(-1);assert.equal(line.vertices[0].x,join.x);assert.equal(line.vertices[0].y,join.y);
const point={id:'olafsfjordur-route',labelIs:'Ólafsfjörður',labelEn:'Ólafsfjörður',lat:selection.wgs84.latitude,lon:selection.wgs84.longitude,sourceId:15361,vertexIndex:1,tier:0,objectid:3277,nativeX:v.x,nativeY:v.y,nativeZ:v.z};
const doc={schemaVersion:1,crs:'EPSG:3057',tier:0,source:{file,sha256:crypto.createHash('sha256').update(raw).digest('hex'),elevation:'Retained source Z, not survey or returned forecast elevation',selectionRef:'winter-route-approach-selections.json#selections.olafsfjordur'},lines:[line],points:[point],nameEnOverrides:{'Ólafsfjörður':'Ólafsfjörður'}};fs.writeFileSync('server_data/winter-route-olafsfjordur-region.json',JSON.stringify(doc,null,1)+'\n');console.log(JSON.stringify({lines:1,point}));
