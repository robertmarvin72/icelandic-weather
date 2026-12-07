import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {loadGeometryDataset} from '../../../../../../api/_lib/winterRoute/geometryDataset.js';
import {composeSouthViaNCut,composeNorthViaNCut} from '../../../../../../api/_lib/winterRoute/ringNCutOption.js';
import {borgarnesEndpointPoint} from '../../../../../../api/_lib/winterRoute/borgarnesEndpoint.js';
import {varmahlidEndpoint} from '../../../../../../api/_lib/winterRoute/varmahlidEndpoint.js';
const ds=loadGeometryDataset(),line=ds.lines.find(l=>l.sourceId===2940),next=ds.lines.find(l=>l.sourceId===3876),v=line.vertices.at(-1);
assert.equal(v.x,next.vertices[0].x);assert.equal(v.y,next.vertices[0].y);
const endpoint={placeId:'akureyri',x:v.x,y:v.y};
const place=JSON.parse(fs.readFileSync('server_data/winter-route-places.json')).places.find(p=>p.id==='akureyri');
const file='docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson',raw=fs.readFileSync(file),owner=JSON.parse(raw);
const source=owner.features.find(f=>f.properties.IDFERILL===2940),other=owner.features.find(f=>f.properties.IDFERILL===3876);
assert.deepEqual(source.geometry.coordinates.at(-1),other.geometry.coordinates[0]);
assert.deepEqual(source.geometry.coordinates.at(-1).slice(0,2),[place.coordinates.longitude,place.coordinates.latitude]);
const rows=[];
for(const id of ['reykjavik-raudavatn','selfoss','hella','egilsstadir','seydisfjordur','borgarnes','varmahlid'])for(const reverse of [false,true]){
 const target=id==='borgarnes'?borgarnesEndpointPoint(ds):id==='varmahlid'?varmahlidEndpoint(ds):id;
 const candidates=[];
 for(const [policy,fn]of[['without-holtavorduheidi',composeSouthViaNCut],['via-holtavorduheidi',composeNorthViaNCut]]){
 const g=fn(reverse?target:endpoint,reverse?endpoint:target,ds);
 candidates.push({policy,status:g.status,reason:g.reason,lengthM:g.lengthM,slices:g.slices});
 }
 const valid=candidates.filter(c=>c.status==='geometry_only').sort((a,b)=>a.lengthM-b.lengthM);assert(valid.length);
 rows.push({from:reverse?id:'akureyri',to:reverse?'akureyri':id,candidates,offered:valid.filter(c=>c.lengthM<=valid[0].lengthM+100000).map(c=>({policy:c.policy,lengthM:c.lengthM}))});
}
const report={source:{file,sha256:crypto.createHash('sha256').update(raw).digest('hex'),objectid:source.properties.OBJECTID,tier:source.properties.NAKVAEMNIFERLIS,vertices:source.geometry.coordinates.length,wgs84:source.geometry.coordinates.at(-1)},runtime:{datasetVersion:ds.datasetVersion,sourceId:2940,vertexIndex:line.vertices.length-1,tier:line.tier,evidenceRef:line.evidenceRef,endpoint,nativeZ:v.z===0?null:v.z,also:{sourceId:3876,vertexIndex:0,gapM:0}},place,rows};
fs.writeFileSync(new URL('./probe-output.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({runtime:report.runtime,rows:rows.filter(r=>r.from==='akureyri').map(r=>({to:r.to,offered:r.offered.map(c=>({policy:c.policy,km:c.lengthM/1000})),candidates:r.candidates.map(c=>({policy:c.policy,status:c.status,km:c.lengthM/1000}))}))},null,2));
