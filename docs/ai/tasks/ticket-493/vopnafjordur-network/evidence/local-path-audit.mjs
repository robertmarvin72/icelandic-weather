import fs from 'node:fs';import assert from 'node:assert/strict';
import {loadVopnafjordurRegionDataset,resolveVopnafjordurOptions} from '../../../../../../api/_lib/winterRoute/vopnafjordurNetworkRoute.js';
import {loadThorshofnRegionDataset} from '../../../../../../api/_lib/winterRoute/thorshofnNetworkRoute.js';
import {loadKopaskerRegionDataset} from '../../../../../../api/_lib/winterRoute/kopaskerRegionDataset.js';
import {loadRaufarhofnRegionDataset} from '../../../../../../api/_lib/winterRoute/raufarhofnNetworkRoute.js';
import {loadHusavikRegionDataset} from '../../../../../../api/_lib/winterRoute/husavikRegionDataset.js';
import {composeGeometryPath} from '../../../../../../api/_lib/winterRoute/geometryComposition.js';
const r=loadVopnafjordurRegionDataset(),adj=new Map(),edges=[];const key=v=>v.x+'|'+v.y;
for(const line of r.lines)for(let i=1;i<line.vertices.length;i++){const a=key(line.vertices[i-1]),b=key(line.vertices[i]);if(!adj.has(a))adj.set(a,new Set());if(!adj.has(b))adj.set(b,new Set());adj.get(a).add(b);adj.get(b).add(a);edges.push({a,b,id:line.sourceId});}
let components=0;const visited=new Set();for(const n of adj.keys())if(!visited.has(n)){components++;const q=[n];while(q.length){const v=q.pop();if(visited.has(v))continue;visited.add(v);q.push(...adj.get(v));}}
const uniqueEdges=[...adj.values()].reduce((n,v)=>n+v.size,0)/2,cycles=uniqueEdges-adj.size+components;assert.equal(components,1);assert.equal(cycles,1);
const q=[...adj.keys()].filter(x=>adj.get(x).size<2);while(q.length){const n=q.pop();for(const t of adj.get(n)){adj.get(t).delete(n);if(adj.get(t).size===1)q.push(t);}adj.get(n).clear();}
const cycleIds=[...new Set(edges.filter(e=>adj.get(e.a).has(e.b)).map(e=>e.id))].sort((a,b)=>a-b);assert.deepEqual(cycleIds,[2443,2444,2515,2710,3133,3168,3169,3260,3706]);
const targets=[['thorshofn',loadThorshofnRegionDataset().endpoint],['kopasker',loadKopaskerRegionDataset().endpoint],['raufarhofn',loadRaufarhofnRegionDataset().endpoint],['husavik',loadHusavikRegionDataset().endpoint],...Object.entries(r.approaches).map(([id,a])=>[id,r.lines.find(l=>l.sourceId===a.sourceId).vertices[a.vertexIndex]])];
const checks=[];
for(const [departure,d]of Object.entries(r.departures))for(const [id,target]of targets)for(const reverse of [false,true]){
 function paths(cuts){const result=new Set();for(const cut of cuts){const g=composeGeometryPath({crs:r.crs,tier:0,lines:r.lines.filter(l=>![d.blockedSourceId,cut].includes(l.sourceId)),from:reverse?target:r.endpoint,to:reverse?r.endpoint:target});if(g.status==='geometry_only')result.add(JSON.stringify(g.slices.map(s=>[s.sourceId,s.fromIndex,s.toIndex])));}return [...result].sort();}
 const bounded=paths([null,3260,3168,3169,3706,2443]),exhaustive=paths([null,...r.lines.map(l=>l.sourceId)]);assert.deepEqual(bounded,exhaustive);checks.push({departure,target:id,reverse,paths:bounded.length});
}
const detours=[];for(const other of ['thorshofn','kopasker','raufarhofn'])for(const reverse of [false,true]){const from=reverse?other:'vopnafjordur',to=reverse?'vopnafjordur':other,o=resolveVopnafjordurOptions(from,to),minimum=o.candidates.get(o.default).lengthM,ring=[...o.candidates].filter(([id])=>id.includes(':local-ring:'));assert(ring.length);assert(ring.every(([,g])=>g.lengthM>minimum+100000));detours.push({from,to,minimumM:minimum,ringCandidates:ring.length,shortestRingM:Math.min(...ring.map(([,g])=>g.lengthM)),eligibleRing:0});}
fs.writeFileSync(new URL('./local-path-audit.json',import.meta.url),JSON.stringify({components,vertices:visited.size,uniqueEdges,cycles,cycleIds,checks,detours},null,2));console.log('PASS',checks.length,'bounded/all49cut comparisons',detours);
