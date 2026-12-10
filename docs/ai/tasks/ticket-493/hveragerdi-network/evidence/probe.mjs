// #493 Hveragerði read-only probe: approved selection -> retained source -> mid-ring tier-2 node (2135 v6 = 36807 v0) -> real composition.
import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';
import {loadGeometryDataset} from '../../../../../../api/_lib/winterRoute/geometryDataset.js';
import {composeSouthViaNCut,composeNorthViaNCut} from '../../../../../../api/_lib/winterRoute/ringNCutOption.js';
import {RING_OPTION_POINTS} from '../../../../../../api/_lib/winterRoute/ringOptionsRoute.js';
const A=6378137.0,F=1/298.257222101,E2=F*(2-F),E=Math.sqrt(E2),LAT0=65*Math.PI/180,LON0=-19*Math.PI/180,LAT1=64.25*Math.PI/180,LAT2=65.75*Math.PI/180;
const m=p=>Math.cos(p)/Math.sqrt(1-E2*Math.sin(p)**2),t=p=>{const s=Math.sin(p);return Math.tan(Math.PI/4-p/2)/((1-E*s)/(1+E*s))**(E/2);};
const N=(Math.log(m(LAT1))-Math.log(m(LAT2)))/(Math.log(t(LAT1))-Math.log(t(LAT2))),FF=m(LAT1)/(N*t(LAT1)**N),RHO0=A*FF*t(LAT0)**N;
const fwd=(lat,lon)=>{const p=lat*Math.PI/180,l=lon*Math.PI/180,r=A*FF*t(p)**N,th=N*(l-LON0);return {x:500000+r*Math.sin(th),y:500000+RHO0-r*Math.cos(th)};};
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const ownerFile='docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson';
assert.equal(sha(ownerFile),'cab197ad1bdff7d020a782418bb7dfbd7f44297d1e3875d13c36a8a9f57488f2');
const sel=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.hveragerdi;
assert.equal(sel.status,'SELECTED_PRODUCT_APPROACH');assert.equal(sel.access_status,'EXACT_GAP');const source={file:'docs/ai/tasks/ticket-483/samples/wfs-vegnr1-all.json',sha256:'305f60d6f1f17918c058cbd047735681e56d6f9aad99f9e16f50de9419d6983a',objectid:4891};assert.equal(sha(source.file),source.sha256);
const raw=JSON.parse(fs.readFileSync(source.file)).features.find(f=>f.properties.IDFERILL===2135&&f.properties.OBJECTID===source.objectid&&f.properties.NAKVAEMNIFERLIS===-1);
const rawEnd=raw.geometry.coordinates.at(-1);assert.deepEqual(rawEnd,[392703.5,389865.057,34.298]);
const owner=JSON.parse(fs.readFileSync(ownerFile)),o=owner.features.find(f=>f.properties.IDFERILL===2135),oEnd=o?.geometry.coordinates.at(-1)??null;
const ring=loadGeometryDataset(),l=ring.lines.find(x=>x.sourceId===2135),end=l.vertices.at(-1),next=ring.lines.find(x=>x.sourceId===36807);
assert.equal(l.tier,2);assert.equal(l.vertices.length,7);assert.deepEqual([end.x,end.y,end.z],rawEnd);
assert.equal(next.vertices[0].x,end.x);assert.equal(next.vertices[0].y,end.y);assert.equal(next.vertices[0].z,end.z);
const hellisheidi=ring.lines.find(x=>x.sourceId===2117).vertices.at(-1);assert.deepEqual([hellisheidi.x,hellisheidi.y],[next.vertices[2].x,next.vertices[2].y]);const historicalGapM=Math.hypot(hellisheidi.x-end.x,hellisheidi.y-end.y);
const proj=fwd(sel.wgs84.latitude,sel.wgs84.longitude),projGapMm=Math.hypot(proj.x-end.x,proj.y-end.y)*1000;
const touching=[];for(const x of ring.lines)x.vertices.forEach((v,i)=>{if(v.x===end.x&&v.y===end.y)touching.push({sourceId:x.sourceId,vertexIndex:i,of:x.vertices.length,idbutur:x.idbutur,name:x.name,tier:x.tier});});
const nearOld=RING_OPTION_POINTS.map(p=>({id:p.id,km:Math.hypot(p.nativeX-end.x,p.nativeY-end.y)/1000,sourceId:p.sourceId,nativeZ:p.nativeZ})).filter(p=>p.km<80).sort((a,b)=>a.km-b.km);
assert(!RING_OPTION_POINTS.some(p=>p.id==='hveragerdi-town-route'));assert(nearOld.every(p=>p.km>1));
const point={placeId:'hveragerdi',x:end.x,y:end.y},policies=[['uncut',composeSouthViaNCut],['n-cut',composeNorthViaNCut]],samples=[];
const ep=id=>{const v=ring.lines.find(x=>x.sourceId===id).vertices.at(-1);return v};
const targets={'kirkjubaejarklaustur-2313END':{placeId:'kirkjubaejarklaustur',...ep(2313)},'hofn-3652END':{placeId:'hofn',...ep(3652)},egilsstadir:'egilsstadir','reykjavik-raudavatn':'reykjavik-raudavatn',selfoss:'selfoss',hella:'hella'};
for(const [name,tg]of Object.entries(targets))for(const reverse of [false,true]){
 const target=typeof tg==='string'?tg:{placeId:tg.placeId,x:tg.x,y:tg.y},res=[];
 for(const [pn,fn] of policies){const g=fn(reverse?target:point,reverse?point:target,ring);res.push({policy:pn,status:g.status,lengthM:g.status==='geometry_only'?g.lengthM:null,reason:g.reason??null});}
 samples.push({from:reverse?name:'hveragerdi',to:reverse?'hveragerdi':name,policies:res});}
const report={status:'RING_ENDPOINT_FOUND',selected:sel,rawSource:{file:source.file,sha256:source.sha256,objectid:raw.properties.OBJECTID,tier:-1,vertices:raw.geometry.coordinates.length,endXYZ:rawEnd},
 ownerSource:{file:ownerFile,sha256:'cab197ad1bdff7d020a782418bb7dfbd7f44297d1e3875d13c36a8a9f57488f2',presentInOwnerGeoJSON:Boolean(o),endLonLatZ:oEnd},
 ringNode:{sourceId:2135,tier:2,vertexIndex:6,vertices:7,nativeX:end.x,nativeY:end.y,nativeZ:end.z,touching,idbutur:l.idbutur,name:l.name,literalJoinWith36807Vertex0:true},
 historicalGapM,existingRoundabout:{sourceId:36807,role:5,hellisheidiJoinVertex:2,selectedJoinVertices:[0,5],sourceZAtVertex0:next.vertices[0].z,sourceZAtVertex5:next.vertices[5].z},forwardProjectionGapMm:projGapMm,nearestExistingForecastPoints:nearOld,samples,
 limitations:['Preparation only; no runtime edits','No new road leg, data or policy: the approved point is a real mid-ring tier-2 node (2135 v6 = 36807 v0, 0 mm)','nativeZ 34.298 is real source Z shared by raw/tier2, never a Z0 placeholder']};
fs.writeFileSync(new URL('./probe-output.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({ringNode:report.ringNode,projGapMm,nearOld,ownerEnd:oEnd,samples},null,1));
