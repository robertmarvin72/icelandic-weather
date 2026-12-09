// #493 Höfn read-only probe: approved selection -> retained source -> tier-2 ring node -> real composition.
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
const sel=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.hofn;
assert.equal(sel.status,'SELECTED_PRODUCT_APPROACH');assert.equal(sha(sel.source.file),sel.source.sha256);
const raw=JSON.parse(fs.readFileSync(sel.source.file)).features.find(f=>f.properties.IDFERILL===3652&&f.properties.OBJECTID===sel.source.objectid&&f.properties.NAKVAEMNIFERLIS===-1);
const rawEnd=raw.geometry.coordinates.at(-1);assert.deepEqual(rawEnd.slice(0,2),[sel.wgs84.longitude,sel.wgs84.latitude]);
const owner=JSON.parse(fs.readFileSync(ownerFile)),o=owner.features.find(f=>f.properties.IDFERILL===3652),oEnd=o.geometry.coordinates.at(-1);assert.deepEqual(oEnd,rawEnd);
const ring=loadGeometryDataset(),l=ring.lines.find(x=>x.sourceId===3652),end=l.vertices.at(-1),next=ring.lines.find(x=>x.sourceId===55362);
const proj=fwd(sel.wgs84.latitude,sel.wgs84.longitude),projGapMm=Math.hypot(proj.x-end.x,proj.y-end.y)*1000;
assert.equal(l.tier,2);assert.equal(l.vertices.length,3);assert.equal(next.vertices[0].x,end.x);assert.equal(next.vertices[0].y,end.y);assert.equal(next.vertices[0].z,end.z);
const touching=[];for(const x of ring.lines)x.vertices.forEach((v,i)=>{if(v.x===end.x&&v.y===end.y)touching.push({sourceId:x.sourceId,vertexIndex:i,of:x.vertices.length,idbutur:x.idbutur,name:x.name,tier:x.tier});});
const old=RING_OPTION_POINTS.find(p=>p.id==='hofn-route');assert(old);assert(old.nativeX!==end.x||old.nativeY!==end.y);
const oldDistKm=Math.hypot(old.nativeX-end.x,old.nativeY-end.y)/1000;
const point={placeId:'hofn',x:end.x,y:end.y},policies=[['uncut',composeSouthViaNCut],['n-cut',composeNorthViaNCut]],samples=[];
for(const other of ['djupivogur-junction','egilsstadir','seydisfjordur','reykjavik-raudavatn','selfoss','hella'])for(const reverse of [false,true]){
 const target=other==='djupivogur-junction'?(()=>{const v=ring.lines.find(x=>x.sourceId===3106).vertices.at(-1);return {placeId:'djupivogur',x:v.x,y:v.y};})():other,res=[];
 for(const [name,fn] of policies){const g=fn(reverse?target:point,reverse?point:target,ring);res.push({policy:name,status:g.status,lengthM:g.status==='geometry_only'?g.lengthM:null,reason:g.reason??null});}
 samples.push({from:reverse?other:'hofn',to:reverse?'hofn':other,policies:res});}
const report={status:'RING_ENDPOINT_FOUND',selected:sel,rawSource:{file:sel.source.file,sha256:sel.source.sha256,objectid:raw.properties.OBJECTID,tier:-1,vertices:raw.geometry.coordinates.length,endLonLatZ:rawEnd},
 ownerSource:{file:ownerFile,sha256:'cab197ad1bdff7d020a782418bb7dfbd7f44297d1e3875d13c36a8a9f57488f2',objectid:o.properties.OBJECTID,tier:0,vertices:o.geometry.coordinates.length,endEqualsRawEnd:true,idbutur:o.properties.IDBUTUR,road:o.properties.VEGNR,veghluti:o.properties.VEGHLUTI,name:o.properties.STUTTNAFNLEIDAR},
 ringNode:{sourceId:3652,tier:2,vertexIndex:2,vertices:3,nativeX:end.x,nativeY:end.y,nativeZ:end.z,literalEqualRing55362Vertex0:true,touching,idbutur:l.idbutur,name:l.name,evidenceRef:l.evidenceRef},
 forwardProjectionGapMm:projGapMm,existingForecastPoint:old,existingToNewPlanarKm:oldDistKm,samples,
 limitations:['Preparation only; no runtime edits','No 99/987 town road leg is used: the approved point is the Hringvegur node itself','nativeZ 4.209 is real source Z shared by raw/tier0/tier2, never a Z0 placeholder']};
fs.writeFileSync(new URL('./probe-output.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({ringNode:report.ringNode,projGapMm,oldDistKm,old,samples},null,1));
