import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';
import {loadGeometryDataset} from '../../../../../../api/_lib/winterRoute/geometryDataset.js';
import {composeSouthViaNCut,composeNorthViaNCut} from '../../../../../../api/_lib/winterRoute/ringNCutOption.js';
import {assembleSnaefellsnesLegs} from '../../../../../../api/_lib/winterRoute/snaefellsnesNetworkRoute.js';
import {composeGeometryPath} from '../../../../../../api/_lib/winterRoute/geometryComposition.js';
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







const file='docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson',raw=fs.readFileSync(file),sha256=crypto.createHash('sha256').update(raw).digest('hex');assert.equal(sha256,'cab197ad1bdff7d020a782418bb7dfbd7f44297d1e3875d13c36a8a9f57488f2');
const owner=JSON.parse(raw),by=new Map(owner.features.map(f=>[f.properties.IDFERILL,f])),selected=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.neskaupstadur,acquired=fs.readFileSync(selected.source.file);assert.equal(crypto.createHash('sha256').update(acquired).digest('hex'),selected.source.sha256);
const approved=JSON.parse(acquired).features.find(f=>f.properties.IDFERILL===2832&&f.properties.OBJECTID===5114&&f.properties.NAKVAEMNIFERLIS===-1);assert(approved);assert.deepEqual(approved.geometry.coordinates[0].slice(0,2),[selected.wgs84.longitude,selected.wgs84.latitude]);
assert.deepEqual(by.get(2832).geometry.coordinates[0].slice(0,2),approved.geometry.coordinates[0].slice(0,2));assert.deepEqual(by.get(2832).geometry.coordinates[0].slice(0,2),by.get(3320).geometry.coordinates.at(-1).slice(0,2));
const ids=[3320,3319,2722,19522,2799,2864,2831,2812],lines=ids.map(id=>{const f=by.get(id),p=f.properties;assert.equal(p.NAKVAEMNIFERLIS,0);return {sourceId:id,objectid:p.OBJECTID,tier:0,idbutur:p.IDBUTUR,veghluti:p.VEGHLUTI,name:p.STUTTNAFNLEIDAR,evidenceRef:file+'#IDFERILL='+id+'&OBJECTID='+p.OBJECTID+'&tier=0',vertices:f.geometry.coordinates.map(([lon,lat,z])=>({...forward3057(lat,lon),z}))};}),line=id=>lines.find(l=>l.sourceId===id);
const v=line(3320).vertices.at(-1),point={id:'neskaupstadur-route',labelIs:'Neskaupstaður',labelEn:'Neskaupstaður',sourceId:3320,vertexIndex:19,objectid:4329,tier:0,nativeX:v.x,nativeY:v.y,nativeZ:null,lat:selected.wgs84.latitude,lon:selected.wgs84.longitude,idbutur:line(3320).idbutur,selectionRef:'winter-route-approach-selections.json#selections.neskaupstadur'};
const doc={schemaVersion:1,crs:'EPSG:3057',tier:0,source:{file,sha256,selectionRef:point.selectionRef,selectedSourceId:2832,selectedVertexIndex:0,endpointAlias:'2832 START = 3320 END; source Z 0 is unknown'},lines,points:[point],nameEnOverrides:{'neskaupstadur-route':'Neskaupstaður'}};
fs.writeFileSync('server_data/winter-route-neskaupstadur-region.json',JSON.stringify(doc,null,2)+'\n');
