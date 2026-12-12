const R='/tmp/claude-0/jonesy-gc/kop/repo/';
const vik=await import(R+'api/_lib/winterRoute/vikNetworkRoute.js');
const o=vik.resolveVikOptions('vik','grindavik');const g=vik.resolveVikGeometry('vik','grindavik',o.offered[0],o);
const S=g.allSlices;for(const i of [3,4,5,46,47,48]){const s=S[i];console.log(i,s.idbutur,s.sourceId,s.lineName,s.lengthM&&Math.round(s.lengthM))}
// literal-diff example: indices
for(let i=1;i<S.length;i++){const a=S[i-1],b=S[i];if(a.idbutur!=null&&b.idbutur!=null&&a.idbutur!==b.idbutur&&a.toXY&&b.fromXY&&Math.hypot(a.toXY.x-b.fromXY.x,a.toXY.y-b.fromXY.y)<=.005){console.log('lit-diff at',i,a.idbutur,a.lineName,'->',b.idbutur,b.lineName);break}}
