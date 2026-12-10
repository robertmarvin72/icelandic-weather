// #493 Kópavogur: builds server_data/winter-route-kopavogur-region.json from the owner GeoJSON (tier 0), reusing the Mosfellsbær projection.
import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';
const A=6378137.0,F=1/298.257222101,E2=F*(2-F),E=Math.sqrt(E2),LAT0=65*Math.PI/180,LON0=-19*Math.PI/180,LAT1=64.25*Math.PI/180,LAT2=65.75*Math.PI/180;
const m=p=>Math.cos(p)/Math.sqrt(1-E2*Math.sin(p)**2),t=p=>{const s=Math.sin(p);return Math.tan(Math.PI/4-p/2)/((1-E*s)/(1+E*s))**(E/2);};
const N=(Math.log(m(LAT1))-Math.log(m(LAT2)))/(Math.log(t(LAT1))-Math.log(t(LAT2))),FF=m(LAT1)/(N*t(LAT1)**N),RHO0=A*FF*t(LAT0)**N;
const fwd=(lat,lon)=>{const p=lat*Math.PI/180,l=lon*Math.PI/180,r=A*FF*t(p)**N,th=N*(l-LON0);return {x:500000+r*Math.sin(th),y:500000+RHO0-r*Math.cos(th)};};
const file='docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson',ownerHash='cab197ad1bdff7d020a782418bb7dfbd7f44297d1e3875d13c36a8a9f57488f2';
assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),ownerHash);
const owner=JSON.parse(fs.readFileSync(file,'utf8'));
const ids=[3073,2823,2827,2861,2862,2811];
const lines=ids.map(id=>{const f=owner.features.find(x=>x.properties.IDFERILL===id),p=f.properties;return {sourceId:id,objectid:p.OBJECTID,tier:0,idbutur:p.IDBUTUR,veghluti:1,name:p.STUTTNAFNLEIDAR,sourceName:p.STUTTNAFNLEIDAR,sourceVeghluti:p.VEGHLUTI,evidenceRef:`${file}#IDFERILL=${id}&OBJECTID=${p.OBJECTID}&tier=0`,vertices:f.geometry.coordinates.map(c=>{const q=fwd(c[1],c[0]);return {x:q.x,y:q.y,z:0};})};});
const ring=JSON.parse(fs.readFileSync('server_data/winter-route-geometry-pilot.json','utf8'));
const j=lines.find(l=>l.sourceId===2811).vertices[0],r=ring.lines.find(l=>l.sourceId===9924).vertices.at(-1);
const junctionGapMm=Math.hypot(j.x-r.x,j.y-r.y)*1000;
const a=lines.find(l=>l.sourceId===2827).vertices[0],b=lines.find(l=>l.sourceId===2861).vertices.at(-1),gapM=Math.hypot(a.x-b.x,a.y-b.y);
console.log({junctionGapMm,gapM});
const lit=(x,y)=>Math.hypot(x.x-y.x,x.y-y.y)*1000;
const V=id=>lines.find(l=>l.sourceId===id).vertices;
console.log('literal seams mm',{'3073S-2823E':lit(V(3073)[0],V(2823).at(-1)),'2823S-2827E':lit(V(2823)[0],V(2827).at(-1)),'2861S-2862E':lit(V(2861)[0],V(2862).at(-1)),'2862S-2811E':lit(V(2862)[0],V(2811).at(-1))});
const s=V(3073)[0];
const doc={crs:'EPSG:3057',tier:0,sources:[{file,sha256:ownerHash}],
 authorizedJunctionGap:{id:'kopavogur-hafnarfjardarvegur-miklabraut',fromSourceId:2827,fromVertexIndex:0,toSourceId:2861,toVertexIndex:lines.find(l=>l.sourceId===2861).vertices.length-1,gapM:+gapM.toFixed(3),authorization:'OWNER_AUTHORIZED_ONE_JUNCTION_GAP',authorizedBy:'Róbert (owner), "Já" 2026-12-10 session, #493 Kópavogur round'},
 lines,
 points:[{id:'kopavogur-town-route',labelIs:'Kópavogur',labelEn:'Kópavogur',lat:64.10411666,lon:-21.90418005,sourceId:3073,vertexIndex:0,objectid:lines[0].objectid,tier:0,nativeX:s.x,nativeY:s.y,nativeZ:null,selectionRef:'winter-route-approach-selections.json#selections.kopavogur'}],
 nameEnOverrides:{'kopavogur-town-route':'Kópavogur'}};
fs.writeFileSync('server_data/winter-route-kopavogur-region.json',JSON.stringify(doc,null,2)+'\n');
console.log('lines',lines.map(l=>[l.sourceId,l.objectid,l.vertices.length]));
