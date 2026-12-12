import fs from 'node:fs';
const R='/tmp/claude-0/jonesy-gc/kop/repo/';
const {WINTER_ROUTE_PLACES}=await import(R+'src/lib/winterRoutePlaces.js');
const vik=await import(R+'api/_lib/winterRoute/vikNetworkRoute.js');
const grin=await import(R+'api/_lib/winterRoute/grindavikNetworkRoute.js');
const rows=[];
function analyse(from,to,option,g,family){
  const S=g.allSlices; if(!S) return null;
  const ids=[...new Set(S.filter(s=>s.idbutur!=null).map(s=>s.idbutur))];
  // runs: maximal consecutive slices with the same non-null idbutur
  const runs=[];for(const s of S){const last=runs.at(-1);if(last&&last.idbutur===s.idbutur&&s.idbutur!=null)last.n++;else runs.push({idbutur:s.idbutur,n:1});}
  const nullSlices=S.filter(s=>s.idbutur==null).length, estimated=S.filter(s=>s.sourceId<0).length;
  // idbutur appearing in >1 run
  const runCount=new Map();for(const r of runs)if(r.idbutur!=null)runCount.set(r.idbutur,(runCount.get(r.idbutur)||0)+1);
  const repeated=[...runCount.entries()].filter(([,c])=>c>1).map(([id])=>id);
  // boundaries between consecutive slices of DIFFERENT idbutur
  let bLit=0,bGap=0,bUnk=0,bSameLit=0,bSameGap=0,bSameUnk=0;const gapVals=[];
  for(let i=1;i<S.length;i++){const a=S[i-1],b=S[i];const same=a.idbutur===b.idbutur&&a.idbutur!=null;
    let kind; if(a.toXY&&b.fromXY){const d=Math.hypot(a.toXY.x-b.fromXY.x,a.toXY.y-b.fromXY.y);kind=d<=.005?'lit':'gap';if(kind==='gap')gapVals.push(+d.toFixed(3));}else kind='unk';
    if(same){if(kind==='lit')bSameLit++;else if(kind==='gap')bSameGap++;else bSameUnk++;}
    else{if(kind==='lit')bLit++;else if(kind==='gap')bGap++;else bUnk++;}}
  return {family,from,to,option,lengthKm:+(g.lengthM/1000).toFixed(1),slices:S.length,sections:ids.length,runs:runs.length,repeatedIdbutur:repeated.length,nullSlices,estimated,
    boundariesDiff:{literal:bLit,gap:bGap,unknown:bUnk},boundariesSameId:{literal:bSameLit,gap:bSameGap,unknown:bSameUnk},gapVals};
}
for(const p of WINTER_ROUTE_PLACES){
  if(p.id!=='vik'){for(const [from,to] of [['vik',p.id],[p.id,'vik']]){const o=vik.resolveVikOptions(from,to);if(!o.ok)continue;for(const opt of o.offered){const g=vik.resolveVikGeometry(from,to,opt,o);if(g.ok)rows.push(analyse(from,to,opt,g,'vik'));}}}
  if(p.id!=='grindavik'){for(const [from,to] of [['grindavik',p.id],[p.id,'grindavik']]){const o=grin.resolveGrindavikOptions(from,to);if(!o.ok)continue;for(const opt of o.offered){const g=grin.resolveGrindavikGeometry(from,to,opt,o);if(g.ok)rows.push(analyse(from,to,opt,g,'grindavik'));}}}
}
fs.writeFileSync('corpus.json',JSON.stringify(rows,null,1));
console.log('rows',rows.length,'nulls',rows.filter(r=>!r).length);
