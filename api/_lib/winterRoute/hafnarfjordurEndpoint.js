// #493 Hafnarfjörður: approved Hafnarfjarðarvegur/Reykjanesbraut point (IDFERILL 10287 start) plus retained owner-GeoJSON road 40 lines 10287/2810/2910 to the Kópavogur chain (3073).
import fs from "node:fs";
import crypto from "node:crypto";
import {loadGeometryDataset} from "./geometryDataset.js";
import {loadKopavogurRegionDataset} from "./kopavogurEndpoint.js";
const hash=v=>crypto.createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0,32);
const IDS=[10287,2810,2910];
export function loadHafnarfjordurRegionDataset(ring=loadGeometryDataset(),kop=loadKopavogurRegionDataset(ring)){
 const doc=JSON.parse(fs.readFileSync(new URL("../../../server_data/winter-route-hafnarfjordur-region.json",import.meta.url),"utf8")),by=id=>doc.lines.find(l=>l.sourceId===id),line=by(10287),v=line?.vertices[0],p=doc.points[0],gaps=doc.authorizedJunctionGaps;
 if(doc.crs!=="EPSG:3057"||doc.tier!==0||doc.lines.length!==IDS.length||doc.lines.some((l,i)=>l.sourceId!==IDS[i]||l.tier!==0||l.veghluti!==1)||line.objectid!==4536||line.vertices.length!==4||v.x!==p.nativeX||v.y!==p.nativeY||p.nativeZ!==null||p.id!=="hafnarfjordur-town-route"||p.sourceId!==10287||p.vertexIndex!==0)throw new Error("invalid_hafnarfjordur_region");
 if(ring.tier!==2||!Array.isArray(gaps)||gaps.length!==2||gaps.some(g=>g.authorization!=="OWNER_AUTHORIZED_ONE_JUNCTION_GAP")||gaps[0].fromSourceId!==10287||gaps[0].toSourceId!==2810||gaps[1].fromSourceId!==2810||gaps[1].toSourceId!==2910)throw new Error("invalid_hafnarfjordur_gap");
 const measured=gaps.map(g=>{const a=by(g.fromSourceId).vertices[g.fromVertexIndex],b=by(g.toSourceId).vertices[g.toVertexIndex],d=Math.hypot(a.x-b.x,a.y-b.y);if(Math.abs(d-g.gapM)>.001)throw new Error("invalid_hafnarfjordur_gap");return {...g,gapM:d};});
 // the only literal seam of the chain: 2910START = 3073END (Kópavogur region)
 const s=by(2910).vertices[0],e=kop.lines.find(l=>l.sourceId===3073).vertices.at(-1);
 if(Math.hypot(s.x-e.x,s.y-e.y)>.005)throw new Error("hafnarfjordur_seam_gap");
 return {...doc,endpoint:{placeId:"hafnarfjordur",x:v.x,y:v.y},gaps:measured,regionVersion:hash(doc)};
}
export function hafnarfjordurLocalPolicy(){return {policyVersion:"hafnarfjordur-40-owner-mvp-role:v1",rules:IDS.map(sourceId=>({sourceId,tier:0,direction:"both",directionBasis:"OWNER_APPROVED_MVP_ASSUMPTION"}))};}
export function hafnarfjordurForecastPoint(){return loadHafnarfjordurRegionDataset().points[0];}
export function hafnarfjordurEndpoint(){return loadHafnarfjordurRegionDataset().endpoint;}
