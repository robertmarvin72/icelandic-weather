// #493 Hafnarfjörður: builds server_data/winter-route-hafnarfjordur-region.json from the owner GeoJSON (tier 0), same projection as earlier rounds.
import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';
const A=6378137.0,F=1/298.257222101,E2=F*(2-F),E=Math.sqrt(E2),LAT0=65*Math.PI/180,LON0=-19*Math.PI/180,LAT1=64.25*Math.PI/180,LAT2=65.75*Math.PI/180;
const m=p=>Math.cos(p)/Math.sqrt(1-E2*Math.sin(p)**2),t=p=>{const s=Math.sin(p);return Math.tan(Math.PI/4-p/2)/((1-E*s)/(1+E*s))**(E/2);};
const N=(Math.log(m(LAT1))-Math.log(m(LAT2)))/(Math.log(t(LAT1))-Math.log(t(LAT2))),FF=m(LAT1)/(N*t(LAT1)**N),RHO0=A*FF*t(LAT0)**N;
const fwd=(lat,lon)=>{const p=lat*Math.PI/180,l=lon*Math.PI/180,r=A*FF*t(p)**N,th=N*(l-LON0);return {x:500000+r*Math.sin(th),y:500000+RHO0-r*Math.cos(th)};};
const file='docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson',ownerHash='cab197ad1bdff7d020a782418bb7dfbd7f44297d1e3875d13c36a8a9f57488f2';
assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),ownerHash);
const owner=JSON.parse(fs.readFileSync(file,'utf8'));
const ids=[10287,2810,2910];
const lines=ids.map(id=>{const f=owner.features.find(x=>x.properties.IDFERILL===id),p=f.properties;return {sourceId:id,objectid:p.OBJECTID,tier:0,idbutur:p.IDBUTUR,veghluti:1,name:p.STUTTNAFNLEIDAR,sourceName:p.STUTTNAFNLEIDAR,sourceVeghluti:p.VEGHLUTI,evidenceRef:`${file}#IDFERILL=${id}&OBJECTID=${p.OBJECTID}&tier=0`,vertices:f.geometry.coordinates.map(c=>{const q=fwd(c[1],c[0]);return {x:q.x,y:q.y,z:0};})};});
const V=id=>lines.find(l=>l.sourceId===id).vertices,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const kop=JSON.parse(fs.readFileSync('server_data/winter-route-kopavogur-region.json','utf8'));
const k3073end=kop.lines.find(l=>l.sourceId===3073).vertices.at(-1);
const gap1={id:'hafnarfjordur-10287end-2810start',fromSourceId:10287,fromVertexIndex:V(10287).length-1,toSourceId:2810,toVertexIndex:0};
const gap2={id:'hafnarfjordur-2810end-2910end',fromSourceId:2810,fromVertexIndex:V(2810).length-1,toSourceId:2910,toVertexIndex:V(2910).length-1};
for(const g of [gap1,gap2]){g.gapM=+dist(V(g.fromSourceId)[g.fromVertexIndex],V(g.toSourceId)[g.toVertexIndex]).toFixed(3);g.authorization='OWNER_AUTHORIZED_ONE_JUNCTION_GAP';g.authorizedBy='Róbert (owner), "1" (leið B, vegur 40) 2026-12-10, #493 Hafnarfjörður round';}
const seam2910to3073=dist(V(2910)[0],k3073end)*1000;
console.log({gap1:gap1.gapM,gap2:gap2.gapM,seam2910Start_3073End_mm:seam2910to3073});
const s=V(10287)[0];
const doc={crs:'EPSG:3057',tier:0,sources:[{file,sha256:ownerHash}],authorizedJunctionGaps:[gap1,gap2],lines,
 points:[{id:'hafnarfjordur-town-route',labelIs:'Hafnarfjörður',labelEn:'Hafnarfjörður',lat:64.07380373,lon:-21.93959097,sourceId:10287,vertexIndex:0,objectid:lines[0].objectid,tier:0,nativeX:s.x,nativeY:s.y,nativeZ:null,selectionRef:'winter-route-approach-selections.json#selections.hafnarfjordur'}],
 nameEnOverrides:{'hafnarfjordur-town-route':'Hafnarfjörður'}};
fs.writeFileSync('server_data/winter-route-hafnarfjordur-region.json',JSON.stringify(doc,null,2)+'\n');
console.log(lines.map(l=>[l.sourceId,l.objectid,l.vertices.length,l.name]));
