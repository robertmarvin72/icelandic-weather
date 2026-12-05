import fs from "node:fs";
import crypto from "node:crypto";
import { composeGeometryPath } from "../../../../../../api/_lib/winterRoute/geometryComposition.js";
import { loadWestfjordsCombinedRegionDataset } from "../../../../../../api/_lib/winterRoute/westfjordsCombinedRegionDataset.js";
import { winterRouteProjectToWgs84 } from "../../../../../../src/lib/winterRouteProjection.js";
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

const sourceFile = "docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson";
const raw = fs.readFileSync(sourceFile, "utf8"), geo = JSON.parse(raw);
const selected = geo.features.filter(f => ["54","55","56","58","574"].includes(String(f.properties.VEGNR)) || [30401,2647,2648,2769].includes(f.properties.IDFERILL));
const lines = selected.map(f => ({sourceId:f.properties.IDFERILL, idbutur:f.properties.IDBUTUR,tier:0,name:f.properties.STUTTNAFNLEIDAR,veghluti:f.properties.VEGHLUTI,
 evidenceRef:`${sourceFile}#IDFERILL=${f.properties.IDFERILL}&OBJECTID=${f.properties.OBJECTID}&tier=0`,
 vertices:f.geometry.coordinates.map(([lon,lat])=>({...forward3057(lat,lon),z:0}))}));
const byId = new Map(lines.map(l=>[l.sourceId,l]));
const wf = loadWestfjordsCombinedRegionDataset();
const bud = wf.endpoints.budardalur;
const bline = byId.get(2769);
// Preserve the approved collinear production vertex, not a nearest-vertex snap.
let best={d:Infinity,i:0};
for(let i=1;i<bline.vertices.length;i++){
 const a=bline.vertices[i-1],b=bline.vertices[i],dx=b.x-a.x,dy=b.y-a.y;
 const t=((bud.x-a.x)*dx+(bud.y-a.y)*dy)/(dx*dx+dy*dy);
 if(t<0||t>1)continue;
 const d=Math.hypot(a.x+t*dx-bud.x,a.y+t*dy-bud.y);
 if(d<best.d)best={d,i};
}
if(best.d>.005) throw new Error(`Búðardalur approved point not on retained line: ${best.d}`);
bline.vertices.splice(best.i,0,{x:bud.x,y:bud.y,z:0});
bline.evidenceRef += "; approved collinear vertex from westfjords source2769";
const approach={stykkisholmur:[3466,0],grundarfjordur:[3774,0],olafsvik:[2698,0]};
const endpoints=Object.fromEntries(Object.entries(approach).map(([id,[source,index]])=>[id,{placeId:id,...byId.get(source).vertices[index]}]));
endpoints.budardalur={placeId:"budardalur",x:bud.x,y:bud.y};

const ring=JSON.parse(fs.readFileSync('server_data/winter-route-geometry-pilot.json','utf8'));
const borgVertex=ring.lines.find(l=>l.sourceId===2819).vertices.at(-1);
const circle=byId.get(30401);let borgGap=Infinity;
for(let i=1;i<circle.vertices.length;i++){
 const a=circle.vertices[i-1],b=circle.vertices[i],dx=b.x-a.x,dy=b.y-a.y;
 const t=((borgVertex.x-a.x)*dx+(borgVertex.y-a.y)*dy)/(dx*dx+dy*dy);
 if(t<0||t>1)continue;
 const d=Math.hypot(a.x+t*dx-borgVertex.x,a.y+t*dy-borgVertex.y);
 if(d<.005){circle.vertices.splice(i,0,{...borgVertex});borgGap=d;break;}
}
if(!Number.isFinite(borgGap))throw new Error('Borgarnes approved point not on roundabout');
circle.evidenceRef += '; approved collinear vertex from tier2 source2819 END';
endpoints.borgarnes={placeId:'borgarnes',x:borgVertex.x,y:borgVertex.y};
console.log('Borgarnes existing endpoint to owner roundabout segment',borgGap);
const points=[];
function point(id,label,line,index){const v=line.vertices[index];const w=winterRouteProjectToWgs84(v.x,v.y);return {id,labelIs:label,labelEn:label,sourceId:line.sourceId,vertexIndex:index,nativeX:v.x,nativeY:v.y,nativeZ:null,...w};}
for(const [id,[source,index]] of Object.entries(approach))points.push(point(`${id}-route`,{stykkisholmur:'Stykkishólmur',grundarfjordur:'Grundarfjörður',olafsvik:'Ólafsvík'}[id],byId.get(source),index));
// One retained midpoint per long road section, shared by every route using it.
const groups=new Map();
for(const line of lines){const length=line.vertices.slice(1).reduce((n,v,i)=>n+Math.hypot(v.x-line.vertices[i].x,v.y-line.vertices[i].y),0);if(length>12000&&(!groups.has(line.idbutur)||groups.get(line.idbutur).length<length))groups.set(line.idbutur,{line,length});}
for(const source of [2330,3772,2772,3467]) {const line=byId.get(source); if(!groups.has(line.idbutur))groups.set(line.idbutur,{line});}
for(const [id,{line}] of groups)points.push(point(`snaefellsnes-${id}-route`,line.name,line,Math.floor(line.vertices.length/2)));
const doc={schemaVersion:1,crs:'EPSG:3057',tier:0,source:{file:sourceFile,sha256:crypto.createHash('sha256').update(raw).digest('hex'),elevation:'z=0 is unknown'},lines,endpoints,points};
for(const [a,b] of [['stykkisholmur','budardalur'],['olafsvik','borgarnes'],['grundarfjordur','borgarnes']])for(const [from,to]of[[a,b],[b,a]]){
 const r=composeGeometryPath({crs:doc.crs,tier:0,lines,from:endpoints[from],to:endpoints[to]});
 console.log(from,to,r.status,r.reason??r.lengthM);if(r.status!=='geometry_only')throw new Error('Composition gate failed');
}
fs.writeFileSync('server_data/winter-route-snaefellsnes-region.json',JSON.stringify(doc,null,1)+'\n');
console.log('region lines/points',lines.length,points.length,'Búðardalur segment distance',best.d);
