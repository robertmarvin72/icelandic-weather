import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {loadKopaskerRegionDataset} from '../../../../../../api/_lib/winterRoute/kopaskerRegionDataset.js';
import {loadHusavikRegionDataset} from '../../../../../../api/_lib/winterRoute/husavikRegionDataset.js';
import {loadGeometryDataset} from '../../../../../../api/_lib/winterRoute/geometryDataset.js';
import {composeGeometryPath} from '../../../../../../api/_lib/winterRoute/geometryComposition.js';
import {composeSouthViaNCut,composeNorthViaNCut} from '../../../../../../api/_lib/winterRoute/ringNCutOption.js';
import {assembleSnaefellsnesLegs} from '../../../../../../api/_lib/winterRoute/snaefellsnesNetworkRoute.js';
import {akureyriEndpoint} from '../../../../../../api/_lib/winterRoute/akureyriEndpoint.js';
import {varmahlidEndpoint} from '../../../../../../api/_lib/winterRoute/varmahlidEndpoint.js';
import {reykjahlidEndpoint} from '../../../../../../api/_lib/winterRoute/reykjahlidEndpoint.js';
const region=loadKopaskerRegionDataset(),ring=loadGeometryDataset(),selected=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.raufarhofn;
const rawSelection=fs.readFileSync(selected.source.file);assert.equal(crypto.createHash('sha256').update(rawSelection).digest('hex'),selected.source.sha256);
const approved=JSON.parse(rawSelection).features.find(f=>f.properties.IDFERILL===3169&&f.properties.OBJECTID===6009&&f.properties.NAKVAEMNIFERLIS===-1);assert(approved);assert.deepEqual(approved.geometry.coordinates[0].slice(0,2),[selected.wgs84.longitude,selected.wgs84.latitude]);
const raw=fs.readFileSync(region.source.file),owner=JSON.parse(raw),source=owner.features.find(f=>f.properties.IDFERILL===3169);assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),region.source.sha256);assert.deepEqual(source.geometry.coordinates[0].slice(0,2),[selected.wgs84.longitude,selected.wgs84.latitude]);
const line=region.lines.find(l=>l.sourceId===3169),v=line.vertices[0],also=region.lines.find(l=>l.sourceId===3168).vertices.at(-1);assert.equal(v.x,also.x);assert.equal(v.y,also.y);
const endpoint={placeId:'raufarhofn',x:v.x,y:v.y},departures=[],rows=[];
for(const [name,blocked]of [['south874',3169],['north870',3168]]){
 const lines=region.lines.filter(l=>l.sourceId!==blocked),junctions=[];
 for(const [approach,a]of Object.entries(region.approaches)){
 const local=region.lines.find(l=>l.sourceId===a.sourceId).vertices[a.vertexIndex],r=ring.lines.find(l=>l.sourceId===a.ringSourceId).vertices[a.ringVertexIndex],path=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:endpoint,to:local});assert.equal(path.status,'geometry_only');assert(Math.hypot(local.x-r.x,local.y-r.y)<=.005);junctions.push({approach,local,ring:r,gapM:Math.hypot(local.x-r.x,local.y-r.y),lengthM:path.lengthM,slices:path.slices});
 }
 const directs=[];
 for(const [other,target]of [['kopasker',region.endpoint],['husavik',loadHusavikRegionDataset().endpoint]])for(const reverse of [false,true]){const g=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:reverse?target:endpoint,to:reverse?endpoint:target});assert.equal(g.status,'geometry_only');directs.push({from:reverse?other:'raufarhofn',to:reverse?'raufarhofn':other,lengthM:g.lengthM,slices:g.slices});}
 departures.push({name,blocked,junctions,directs});
}
for(const other of ['akureyri','varmahlid','reykjahlid-myvatn','reykjavik-raudavatn','selfoss','hella','egilsstadir','seydisfjordur'])for(const reverse of [false,true]){
 const target=other==='akureyri'?akureyriEndpoint(ring):other==='varmahlid'?varmahlidEndpoint(ring):other==='reykjahlid-myvatn'?reykjahlidEndpoint(ring):other,candidates=[];
 for(const d of departures){const lines=region.lines.filter(l=>l.sourceId!==d.blocked);
 for(const j of d.junctions){const raw=composeGeometryPath({crs:'EPSG:3057',tier:0,lines,from:reverse?j.local:endpoint,to:reverse?endpoint:j.local});assert.equal(raw.status,'geometry_only');const leg={tier:0,result:{...raw,linesById:new Map(lines.map(l=>[l.sourceId,l]))}};
 for(const [policy,fn]of [['uncut',composeSouthViaNCut],['n-cut',composeNorthViaNCut]]){const g=fn(reverse?target:j.ring,reverse?j.ring:target,ring);if(g.status!=='geometry_only')continue;const rleg={tier:2,result:g},full=assembleSnaefellsnesLegs(reverse?[rleg,leg]:[leg,rleg]);if(full)candidates.push({departure:d.name,approach:j.approach,policy,lengthM:full.lengthM});}
 }}candidates.sort((a,b)=>a.lengthM-b.lengthM);assert(candidates.length);rows.push({from:reverse?other:'raufarhofn',to:reverse?'raufarhofn':other,candidates,offered:candidates.filter(c=>c.lengthM<=candidates[0].lengthM+100000)});
}
const report={source:{file:region.source.file,sha256:region.source.sha256,objectid:source.properties.OBJECTID,tier:source.properties.NAKVAEMNIFERLIS,vertices:source.geometry.coordinates.length},approvedSource:{objectid:6009,tier:-1,vertices:approved.geometry.coordinates.length},selected,runtime:{endpoint,sourceId:3169,vertexIndex:0,nativeZ:null,also:{sourceId:3168,vertexIndex:region.lines.find(l=>l.sourceId===3168).vertices.length-1,gapM:0},regionVersion:region.regionVersion,lines:region.lines.length,datasetVersion:ring.datasetVersion},departures,rows};
fs.writeFileSync(new URL('./probe-output.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({runtime:report.runtime,source:report.source,approved:report.approvedSource,directs:departures.map(d=>({departure:d.name,routes:d.directs.filter(r=>r.from==='raufarhofn').map(r=>({to:r.to,km:r.lengthM/1000}))})),forward:rows.filter(r=>r.from==='raufarhofn').map(r=>({to:r.to,offered:r.offered.map(c=>({...c,lengthM:undefined,km:c.lengthM/1000}))}))},null,2));
// Audit ring detours for the local Kópasker pair before freezing its runtime options.
const localRingChecks=[];
for(const dep of departures)for(const reverse of [false,true]){
 const sourceLines=region.lines.filter(l=>l.sourceId!==dep.blocked);
 for(const sj of dep.junctions){const local=composeGeometryPath({crs:'EPSG:3057',tier:0,lines:sourceLines,from:reverse?sj.local:endpoint,to:reverse?endpoint:sj.local});assert.equal(local.status,'geometry_only');const sl={tier:0,result:{...local,linesById:new Map(sourceLines.map(l=>[l.sourceId,l]))}};
 for(const [kd,kRule]of Object.entries(region.departures)){const targetLines=region.lines.filter(l=>l.sourceId!==kRule.blockedSourceId);
 for(const [ka,a]of Object.entries(region.approaches)){const kjLocal=region.lines.find(l=>l.sourceId===a.sourceId).vertices[a.vertexIndex],kjRing=ring.lines.find(l=>l.sourceId===a.ringSourceId).vertices[a.ringVertexIndex];
 const target=composeGeometryPath({crs:'EPSG:3057',tier:0,lines:targetLines,from:reverse?region.endpoint:kjLocal,to:reverse?kjLocal:region.endpoint});assert.equal(target.status,'geometry_only');const tl={tier:0,result:{...target,linesById:new Map(targetLines.map(l=>[l.sourceId,l]))}};
 for(const [policy,fn]of [['uncut',composeSouthViaNCut],['n-cut',composeNorthViaNCut]]){const rg=fn(reverse?kjRing:sj.ring,reverse?sj.ring:kjRing,ring);if(rg.status!=='geometry_only')continue;const rl={tier:2,result:rg},g=assembleSnaefellsnesLegs(reverse?[tl,rl,sl]:[sl,rl,tl]);if(g)localRingChecks.push({sourceDeparture:dep.name,sourceApproach:sj.approach,targetDeparture:kd,targetApproach:ka,reverse,policy,lengthM:g.lengthM});}
 }}}
}
const minimum=41639.421705510784,eligible=localRingChecks.filter(g=>g.lengthM<=minimum+100000);
fs.writeFileSync(new URL('./local-kopasker-ring-audit.json',import.meta.url),JSON.stringify({directMinimumM:minimum,validRingCandidates:localRingChecks,eligible},null,2)+'\n');
console.log('Kópasker ring candidates',localRingChecks.length,'within100km',eligible.length,'min extra',Math.min(...localRingChecks.map(g=>g.lengthM-minimum)));
