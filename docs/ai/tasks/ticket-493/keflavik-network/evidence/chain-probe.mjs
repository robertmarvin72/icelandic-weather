import fs from 'node:fs';
const A=6378137.0,F=1/298.257222101,E2=F*(2-F),E=Math.sqrt(E2),LAT0=65*Math.PI/180,LON0=-19*Math.PI/180,LAT1=64.25*Math.PI/180,LAT2=65.75*Math.PI/180;
const m=p=>Math.cos(p)/Math.sqrt(1-E2*Math.sin(p)**2),t=p=>{const s=Math.sin(p);return Math.tan(Math.PI/4-p/2)/((1-E*s)/(1+E*s))**(E/2);};
const N=(Math.log(m(LAT1))-Math.log(m(LAT2)))/(Math.log(t(LAT1))-Math.log(t(LAT2))),FF=m(LAT1)/(N*t(LAT1)**N),RHO0=A*FF*t(LAT0)**N;
const fwd=(lat,lon)=>{const p=lat*Math.PI/180,l=lon*Math.PI/180,r=A*FF*t(p)**N,th=N*(l-LON0);return {x:500000+r*Math.sin(th),y:500000+RHO0-r*Math.cos(th)};};

const source='docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson',doc=JSON.parse(fs.readFileSync(source)),features=doc.features.filter(f=>['41','40'].includes(f.properties.VEGNR)),nodes=[],edges=[],byKey=new Map(),lineNodes=new Map();
function node(c){const key=c.slice(0,2).join('|');if(byKey.has(key))return byKey.get(key);const id=nodes.length;nodes.push({...fwd(c[1],c[0]),lon:c[0],lat:c[1]});edges.push([]);byKey.set(key,id);return id;}
function edge(a,b,meta){const d=Math.hypot(nodes[a].x-nodes[b].x,nodes[a].y-nodes[b].y);edges[a].push({to:b,d,...meta});edges[b].push({to:a,d,...meta});}
for(const f of features){const ids=f.geometry.coordinates.map(node);lineNodes.set(f.properties.IDFERILL,ids);for(let i=1;i<ids.length;i++)edge(ids[i-1],ids[i],{sourceId:f.properties.IDFERILL,role:f.properties.VEGHLUTI,gap:false});}
const start=lineNodes.get(25926)[0],end=lineNodes.get(10287)[0];
function shortest(){const dist=nodes.map(()=>Infinity),prev=[],open=new Set([start]);dist[start]=0;while(open.size){let at=null;for(const n of open)if(at===null||dist[n]<dist[at])at=n;open.delete(at);if(at===end)break;for(const e of edges[at])if(dist[at]+e.d<dist[e.to]){dist[e.to]=dist[at]+e.d;prev[e.to]={at,e};open.add(e.to);}}if(!Number.isFinite(dist[end]))return null;const path=[];for(let n=end;n!==start;){const p=prev[n];path.push({from:nodes[p.at],to:nodes[n],...p.e});n=p.at;}path.reverse();return {lengthM:dist[end],sources:[...new Set(path.filter(e=>!e.gap).map(e=>e.sourceId))],gaps:path.filter(e=>e.gap),path};}
const literal=shortest(),ends=[];for(const [id,ids]of lineNodes)for(const n of [ids[0],ids.at(-1)])ends.push({id,n});
// Read-only diagnostic, never a permission to introduce gaps in routing.
for(const a of ends)for(let b=0;b<nodes.length;b++){if(a.n===b||lineNodes.get(a.id).includes(b))continue;const d=Math.hypot(nodes[a.n].x-nodes[b].x,nodes[a.n].y-nodes[b].y);if(d>0&&d<=75)edge(a.n,b,{gap:true,fromSourceId:a.id});}
const withGaps=shortest(),report={status:literal?'LITERAL_CHAIN_FOUND':'NO_LITERAL_CHAIN',selectedSourceId:25926,selectedVertexIndex:0,targetSourceId:10287,targetVertexIndex:0,literal,diagnosticWithUnapprovedGaps:withGaps};fs.writeFileSync(new URL('./chain-probe.json',import.meta.url),JSON.stringify(report,null,2));console.log(JSON.stringify({status:report.status,literalLength:literal?.lengthM,diagnosticLength:withGaps?.lengthM,sources:withGaps?.sources,gaps:withGaps?.gaps},null,2));
