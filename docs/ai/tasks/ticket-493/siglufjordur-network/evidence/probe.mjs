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
const selected=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.siglufjordur,source=owner.features.find(f=>f.properties.IDFERILL===3564);assert.deepEqual(source.geometry.coordinates[0].slice(0,2),[selected.wgs84.longitude,selected.wgs84.latitude]);
const lines=owner.features.filter(f=>['76','82','75'].includes(String(f.properties.VEGNR))).map(f=>({sourceId:f.properties.IDFERILL,objectid:f.properties.OBJECTID,tier:f.properties.NAKVAEMNIFERLIS,idbutur:f.properties.IDBUTUR,name:f.properties.STUTTNAFNLEIDAR,road:f.properties.VEGNR,vertices:f.geometry.coordinates.map(([lon,lat,z])=>({...forward3057(lat,lon),z}))}));assert(lines.every(l=>l.tier===0));
const endpoint=lines.find(l=>l.sourceId===3564).vertices[0],nearest=(p)=>ring.lines.flatMap(l=>l.vertices.map((v,i)=>({sourceId:l.sourceId,vertexIndex:i,vertex:v,gapM:Math.hypot(v.x-p.x,v.y-p.y)}))).sort((a,b)=>a.gapM-b.gapM).slice(0,2);
const approaches=[];for(const [name,id]of[['west76',2656],['east82',3017]]){const j=lines.find(l=>l.sourceId===id).vertices[0],g=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:endpoint,to:j});approaches.push({name,junction:j,ring:nearest(j),status:g.status,reason:g.reason,lengthM:g.lengthM,slices:g.slices});}
const a=lines.find(l=>l.sourceId===2978).vertices.at(-1),b=lines.find(l=>l.sourceId===3565).vertices.at(-1);
const endpointTouches=owner.features.filter(f=>f.geometry.coordinates.some(([lon,lat])=>lon===selected.wgs84.longitude&&lat===selected.wgs84.latitude)).map(f=>({id:f.properties.IDFERILL,objectid:f.properties.OBJECTID,tier:f.properties.NAKVAEMNIFERLIS}));

const rows=[];for(const other of ['reykjavik-raudavatn','selfoss','hella','egilsstadir','seydisfjordur','borgarnes','varmahlid','saudarkrokur'])for(const reverse of [false,true]){
 const candidates=[];for(const approach of approaches){assert.equal(approach.status,'geometry_only');assert(approach.ring[0].gapM<=.005);const rj=approach.ring[0].vertex;
 const local=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:reverse?approach.junction:endpoint,to:reverse?endpoint:approach.junction});
 for(const [id,fn]of[['uncut',composeSouthViaNCut],['n-cut',composeNorthViaNCut]]){
 const saud=other==='saudarkrokur'?lines.find(l=>l.sourceId===2715).vertices.at(-1):null;
 const target=saud||other==='varmahlid'?ring.lines.find(l=>l.sourceId===2477).vertices[1]:other==='borgarnes'?borgarnesEndpointPoint(ring):other;
 const r=reverse?fn(target,rj,ring):fn(rj,target,ring);if(r.status!=='geometry_only')continue;const localLeg={tier:0,result:{...local,linesById:new Map(lines.map(l=>[l.sourceId,l]))}},ringLeg={tier:2,result:r};let legs=reverse?[ringLeg,localLeg]:[localLeg,ringLeg];
 if(saud){const junction=lines.find(l=>l.sourceId===2717).vertices[0],g=composeGeometryPath({crs:'EPSG:3057',tier:0,lines:lines.filter(l=>[2715,2716,2717].includes(l.sourceId)),from:reverse?saud:junction,to:reverse?junction:saud});if(g.status!=='geometry_only')continue;const leg={tier:0,result:{...g,linesById:new Map(lines.map(l=>[l.sourceId,l]))}};legs=reverse?[leg,...legs]:[...legs,leg];}
 const g=assembleSnaefellsnesLegs(legs);if(g)candidates.push({id:approach.name+':'+id,lengthM:g.lengthM});
 }}
 if(other==='saudarkrokur'){const target=lines.find(l=>l.sourceId===2715).vertices.at(-1),g=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:reverse?target:endpoint,to:reverse?endpoint:target});assert.equal(g.status,'geometry_only');candidates.push({id:'west76:local75',lengthM:g.lengthM,slices:g.slices.map(s=>s.sourceId)});}
 candidates.sort((a,b)=>a.lengthM-b.lengthM);assert(candidates.length);rows.push({from:reverse?other:'siglufjordur',to:reverse?'siglufjordur':other,candidates,offered:candidates.filter(c=>c.lengthM<=candidates[0].lengthM+100000)});
}
const westSlices=approaches[0].slices.map(s=>s.sourceId),eastSlices=approaches[1].slices.map(s=>s.sourceId),retainedLines=lines.filter(l=>new Set([...westSlices,...eastSlices,3067,3038]).has(l.sourceId));
const usedSeams=approaches.map(ap=>({name:ap.name,seams:ap.slices.slice(1).map((s,i)=>{const prev=ap.slices[i];return {from:prev.sourceId,to:s.sourceId,gapM:Math.hypot(prev.toXY.x-s.fromXY.x,prev.toXY.y-s.fromXY.y)};})}));
const olafMatch=lines.find(l=>l.sourceId===3565).vertices.findIndex(v=>v.x===a.x&&v.y===a.y);assert.equal(olafMatch,3);
const report={source:{file,sha256:crypto.createHash('sha256').update(raw).digest('hex')},selected,endpoint,endpointTouches,retainedLines,usedSeams,approaches,olafsfjordurEndpointComparison:{a:{id:2978,vertex:'END',...a},b:{id:3565,vertex:'END',...b},gapM:Math.hypot(a.x-b.x,a.y-b.y),actual3565VertexIndexMatching2978End:olafMatch,note:"Endpoint distance is not a graph gap: the selected path joins at an exact interior vertex."},rows};fs.writeFileSync(new URL('./probe-output.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({approaches:approaches.map(a=>({name:a.name,lengthM:a.lengthM,gapM:a.ring[0].gapM})),newLineCount:retainedLines.length,sampleDirections:rows.length,olaf3565InteriorVertex:olafMatch}));
