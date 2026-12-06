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
const selected=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.dalvik,source=owner.features.find(f=>f.properties.IDFERILL===3567);assert.deepEqual(source.geometry.coordinates[0].slice(0,2),[selected.wgs84.longitude,selected.wgs84.latitude]);
const retained=JSON.parse(fs.readFileSync('server_data/winter-route-siglufjordur-region.json')),saud=JSON.parse(fs.readFileSync('server_data/winter-route-saudarkrokur-region.json')),ids=new Set([...retained.lines,...saud.lines].map(l=>l.sourceId));ids.add(15361);
const lines=owner.features.filter(f=>ids.has(f.properties.IDFERILL)).map(f=>({sourceId:f.properties.IDFERILL,objectid:f.properties.OBJECTID,tier:f.properties.NAKVAEMNIFERLIS,idbutur:f.properties.IDBUTUR,name:f.properties.STUTTNAFNLEIDAR,road:f.properties.VEGNR,vertices:f.geometry.coordinates.map(([lon,lat,z])=>({...forward3057(lat,lon),z}))}));assert(lines.every(l=>l.tier===0));
const endpoint=lines.find(l=>l.sourceId===3567).vertices[0],nearest=(p)=>ring.lines.flatMap(l=>l.vertices.map((v,i)=>({sourceId:l.sourceId,vertexIndex:i,vertex:v,gapM:Math.hypot(v.x-p.x,v.y-p.y)}))).sort((a,b)=>a.gapM-b.gapM).slice(0,2);
const approaches=[];for(const [name,id]of[['west76',2656],['east82',3017]]){const j=lines.find(l=>l.sourceId===id).vertices[0],g=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:endpoint,to:j});approaches.push({name,junction:j,ring:nearest(j),status:g.status,reason:g.reason,lengthM:g.lengthM,slices:g.slices});}

const rawSelection=fs.readFileSync(selected.source.file);assert.equal(crypto.createHash('sha256').update(rawSelection).digest('hex'),selected.source.sha256);const selectedFeature=JSON.parse(rawSelection).features.find(f=>f.properties.IDFERILL===3567&&f.properties.OBJECTID===5907&&f.properties.NAKVAEMNIFERLIS===-1);assert(selectedFeature);assert.deepEqual(selectedFeature.geometry.coordinates[0].slice(0,2),[selected.wgs84.longitude,selected.wgs84.latitude]);
const existingLine=retained.lines.find(l=>l.sourceId===3567);assert.equal(endpoint.x,existingLine.vertices[0].x);assert.equal(endpoint.y,existingLine.vertices[0].y);const also=retained.lines.find(l=>l.sourceId===3501).vertices.at(-1);assert.equal(endpoint.x,also.x);assert.equal(endpoint.y,also.y);
const rows=[];for(const other of ['reykjavik-raudavatn','selfoss','hella','egilsstadir','seydisfjordur','borgarnes','varmahlid','saudarkrokur'])for(const reverse of [false,true]){
 const candidates=[];for(const approach of approaches){assert.equal(approach.status,'geometry_only');assert(approach.ring[0].gapM<=.005);const rj=approach.ring[0].vertex;
 const local=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:reverse?approach.junction:endpoint,to:reverse?endpoint:approach.junction});
 for(const [id,fn]of[['uncut',composeSouthViaNCut],['n-cut',composeNorthViaNCut]]){
 const saudEndpoint=other==='saudarkrokur'?lines.find(l=>l.sourceId===2715).vertices.at(-1):null;
 const target=(saudEndpoint||other==='varmahlid')?ring.lines.find(l=>l.sourceId===2477).vertices[1]:other==='borgarnes'?borgarnesEndpointPoint(ring):other;
 const r=reverse?fn(target,rj,ring):fn(rj,target,ring);if(r.status!=='geometry_only')continue;const localLeg={tier:0,result:{...local,linesById:new Map(lines.map(l=>[l.sourceId,l]))}},ringLeg={tier:2,result:r};let legs=reverse?[ringLeg,localLeg]:[localLeg,ringLeg];
 if(saudEndpoint){const junction=lines.find(l=>l.sourceId===2717).vertices[0],g=composeGeometryPath({crs:'EPSG:3057',tier:0,lines:lines.filter(l=>[2715,2716,2717].includes(l.sourceId)),from:reverse?saudEndpoint:junction,to:reverse?junction:saudEndpoint});if(g.status!=='geometry_only')continue;const leg={tier:0,result:{...g,linesById:new Map(lines.map(l=>[l.sourceId,l]))}};legs=reverse?[leg,...legs]:[...legs,leg];}
 const g=assembleSnaefellsnesLegs(legs);if(g)candidates.push({id:approach.name+':'+id,lengthM:g.lengthM});
 }}
 if(other==='saudarkrokur'){const target=lines.find(l=>l.sourceId===2715).vertices.at(-1),g=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:reverse?target:endpoint,to:reverse?endpoint:target});assert.equal(g.status,'geometry_only');candidates.push({id:'west76:local75',lengthM:g.lengthM,slices:g.slices});}
 candidates.sort((a,b)=>a.lengthM-b.lengthM);assert(candidates.length);rows.push({from:reverse?other:'dalvik',to:reverse?'dalvik':other,candidates,offered:candidates.filter(c=>c.lengthM<=candidates[0].lengthM+100000)});
}
const directSiglu=[];for(const reverse of [false,true]){const target=retained.lines.find(l=>l.sourceId===3564).vertices[0],g=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:reverse?target:endpoint,to:reverse?endpoint:target});assert.equal(g.status,'geometry_only');directSiglu.push({from:reverse?'siglufjordur':'dalvik',to:reverse?'dalvik':'siglufjordur',lengthM:g.lengthM,slices:g.slices});}
const directOlaf=[];for(const reverse of [false,true]){const target=lines.find(l=>l.sourceId===15361).vertices.at(-1),g=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:reverse?target:endpoint,to:reverse?endpoint:target});assert.equal(g.status,'geometry_only');directOlaf.push({from:reverse?'olafsfjordur':'dalvik',to:reverse?'dalvik':'olafsfjordur',lengthM:g.lengthM,slices:g.slices});}
const directAlternativeChecks=[];for(const [targetId,target,shortest]of[['siglufjordur',retained.lines.find(l=>l.sourceId===3564).vertices[0],directSiglu[0].lengthM],['olafsfjordur',lines.find(l=>l.sourceId===15361).vertices.at(-1),directOlaf[0].lengthM]])for(const fromApproach of approaches)for(const toApproach of approaches){const a=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:endpoint,to:fromApproach.junction}),b=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:toApproach.junction,to:target});for(const [policy,fn]of[['uncut',composeSouthViaNCut],['n-cut',composeNorthViaNCut]]){const ringLeg=fn(fromApproach.ring[0].vertex,toApproach.ring[0].vertex,ring);if(ringLeg.status!=='geometry_only'){directAlternativeChecks.push({targetId,fromApproach:fromApproach.name,toApproach:toApproach.name,policy,ringStatus:ringLeg.status});continue;}const g=assembleSnaefellsnesLegs([{tier:0,result:{...a,linesById:new Map(lines.map(l=>[l.sourceId,l]))}},{tier:2,result:ringLeg},{tier:0,result:{...b,linesById:new Map(lines.map(l=>[l.sourceId,l]))}}]);directAlternativeChecks.push({targetId,fromApproach:fromApproach.name,toApproach:toApproach.name,policy,status:g?'geometry_only':'assembly_rejected',lengthM:g?.lengthM,within100km:g?g.lengthM<=shortest+100000:false});}}
assert(!directAlternativeChecks.some(c=>c.within100km));
const report={source:{file,sha256:crypto.createHash('sha256').update(raw).digest('hex')},selected,endpoint,sourceEndpoint:{sourceId:3567,objectid:source.properties.OBJECTID,tier:source.properties.NAKVAEMNIFERLIS,vertexIndex:0,vertices:source.geometry.coordinates.length},approvedSource:{objectid:5907,tier:-1,vertices:selectedFeature.geometry.coordinates.length},also:{sourceId:3501,vertexIndex:retained.lines.find(l=>l.sourceId===3501).vertices.length-1,gapM:0},approaches,directSiglu,directOlaf,directAlternativeChecks,forcedOlafEndpointDetourM:directOlaf[0].lengthM+17809.35581650247-directSiglu[0].lengthM,rows};fs.writeFileSync(new URL('./probe-output.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({endpoint,sourceEndpoint:report.sourceEndpoint,approvedSource:report.approvedSource,approaches:approaches.map(a=>({name:a.name,lengthM:a.lengthM,gapM:a.ring[0].gapM})),directSiglu:directSiglu.map(r=>({from:r.from,to:r.to,lengthM:r.lengthM})),directOlaf:directOlaf.map(r=>({from:r.from,to:r.to,lengthM:r.lengthM})),rows:rows.filter(r=>r.from==='dalvik').map(r=>({to:r.to,offered:r.offered.map(c=>({id:c.id,km:c.lengthM/1000}))}))},null,2));
