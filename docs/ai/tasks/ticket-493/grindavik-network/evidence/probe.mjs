import fs from 'node:fs';import crypto from 'node:crypto';
const A=6378137.0,F=1/298.257222101,E2=F*(2-F),E=Math.sqrt(E2),LAT0=65*Math.PI/180,LON0=-19*Math.PI/180,LAT1=64.25*Math.PI/180,LAT2=65.75*Math.PI/180;
const m=p=>Math.cos(p)/Math.sqrt(1-E2*Math.sin(p)**2),t=p=>{const s=Math.sin(p);return Math.tan(Math.PI/4-p/2)/((1-E*s)/(1+E*s))**(E/2);};
const N=(Math.log(m(LAT1))-Math.log(m(LAT2)))/(Math.log(t(LAT1))-Math.log(t(LAT2))),FF=m(LAT1)/(N*t(LAT1)**N),RHO0=A*FF*t(LAT0)**N;
const fwd=(lat,lon)=>{const p=lat*Math.PI/180,l=lon*Math.PI/180,r=A*FF*t(p)**N,th=N*(l-LON0);return {x:500000+r*Math.sin(th),y:500000+RHO0-r*Math.cos(th)};};




const source='docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson',doc=JSON.parse(fs.readFileSync(source)),by=id=>doc.features.find(f=>f.properties.IDFERILL===id),v=id=>by(id).geometry.coordinates.map(c=>({...fwd(c[1],c[0]),z:c[2]}));
const checks=[];for(const [id,field,target]of [[28164,'start',27843],[28164,'end',15681],[27844,'end',27843],[27844,'start',3511],[28163,'start',28162],[28163,'end',3550],[27845,'start',28162],[27845,'end',20802]]){const p=field==='start'?v(id)[0]:v(id).at(-1),line=v(target),candidates=[];for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;if(!len)continue;const f=((p.x-a.x)*dx+(p.y-a.y)*dy)/len;if(f<0||f>1)continue;const distance=Math.hypot(p.x-a.x-f*dx,p.y-a.y-f*dy);candidates.push({segment:[i-1,i],fraction:f,residualM:distance});}candidates.sort((a,b)=>a.residualM-b.residualM);checks.push({sourceId:id,field,target,...candidates[0],native:p});}
const circleJoins=[];for(const circle of [27843,28162])for(let i=0;i<v(51203).length;i++)for(let j=0;j<v(circle).length;j++)if(Math.hypot(v(51203)[i].x-v(circle)[j].x,v(51203)[i].y-v(circle)[j].y)<.005)circleJoins.push({roadIndex:i,circle,circleIndex:j});
const report={source,sha256:crypto.createHash('sha256').update(fs.readFileSync(source)).digest('hex'),selection:JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.grindavik,checks,circleJoins};fs.writeFileSync(new URL('./probe-output.json',import.meta.url),JSON.stringify(report,null,2));console.log(JSON.stringify({checks,circleJoins},null,2));
