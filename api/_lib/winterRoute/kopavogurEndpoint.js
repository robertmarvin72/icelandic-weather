// #493 Kópavogur: approved Hafnarfjarðarvegur point (IDFERILL 3073 start) plus the retained owner-GeoJSON chain to R1 node 9924END.
import fs from "node:fs";
import crypto from "node:crypto";
import {loadGeometryDataset} from "./geometryDataset.js";
const hash=v=>crypto.createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0,32);
const IDS=[3073,2823,2827,2861,2862,2811];
export function loadKopavogurRegionDataset(ring=loadGeometryDataset()){
 const doc=JSON.parse(fs.readFileSync(new URL("../../../server_data/winter-route-kopavogur-region.json",import.meta.url),"utf8")),by=id=>doc.lines.find(l=>l.sourceId===id),line=by(3073),v=line?.vertices[0],p=doc.points[0],gap=doc.authorizedJunctionGap;
 if(doc.crs!=="EPSG:3057"||doc.tier!==0||doc.lines.length!==IDS.length||doc.lines.some((l,i)=>l.sourceId!==IDS[i]||l.tier!==0||l.veghluti!==1)||line.objectid!==3380||line.vertices.length!==12||v.x!==p.nativeX||v.y!==p.nativeY||p.nativeZ!==null||p.id!=="kopavogur-town-route"||p.sourceId!==3073||p.vertexIndex!==0)throw new Error("invalid_kopavogur_region");
 const a=by(gap.fromSourceId).vertices[gap.fromVertexIndex],b=by(gap.toSourceId).vertices[gap.toVertexIndex],gapM=Math.hypot(a.x-b.x,a.y-b.y);
 if(ring.tier!==2||gap.authorization!=="OWNER_AUTHORIZED_ONE_JUNCTION_GAP"||gap.fromSourceId!==2827||gap.toSourceId!==2861||Math.abs(gapM-gap.gapM)>.001)throw new Error("invalid_kopavogur_gap");
 // every other seam of the retained chain must be literal (<=5 mm)
 const seam=(x,y)=>Math.hypot(x.x-y.x,x.y-y.y);
 if(seam(by(3073).vertices[0],by(2823).vertices.at(-1))>.005||seam(by(2823).vertices[0],by(2827).vertices.at(-1))>.005||seam(by(2861).vertices[0],by(2862).vertices.at(-1))>.005||seam(by(2862).vertices[0],by(2811).vertices.at(-1))>.005)throw new Error("kopavogur_seam_gap");
 const junction=by(2811).vertices[0],r=ring.lines.find(l=>l.sourceId===9924)?.vertices.at(-1);
 if(!r||seam(junction,r)>.005)throw new Error("kopavogur_junction_gap");
 // Owner-authorized Ártún ramp gap (north-bound only): 2811START (= ring 9924END) <-> ring 9923START, so north-bound routes skip the Rauðavatn out-and-back on directed ring edges 42244/42243.
 const ng=doc.authorizedNorthRampGap,rv=ring.lines.find(l=>l.sourceId===9923)?.vertices[0],nj=ng?by(ng.fromSourceId)?.vertices[ng.fromVertexIndex]:null;
 if(!ng||ng.authorization!=="OWNER_AUTHORIZED_ONE_JUNCTION_GAP"||ng.fromSourceId!==2811||ng.fromVertexIndex!==0||ng.toSourceId!==9923||ng.toVertexIndex!==0||ng.toDataset!=="ring"||!rv||!nj||Math.abs(seam(nj,rv)-ng.gapM)>.001||seam(nj,junction)>0)throw new Error("invalid_kopavogur_north_gap");
 return {...doc,endpoint:{placeId:"kopavogur",x:v.x,y:v.y},junction,ringJunction:{placeId:"kopavogur",x:r.x,y:r.y},gap:{...gap,gapM},northGap:{...ng,gapM:seam(nj,rv),vertex:rv},regionVersion:hash(doc)};
}
export function kopavogurLocalPolicy(){return {policyVersion:"kopavogur-40-49-owner-mvp-role:v1",rules:IDS.map(sourceId=>({sourceId,tier:0,direction:"both",directionBasis:"OWNER_APPROVED_MVP_ASSUMPTION"}))};}
export function kopavogurForecastPoint(){return loadKopavogurRegionDataset().points[0];}
export function kopavogurEndpoint(){return loadKopavogurRegionDataset().endpoint;}
