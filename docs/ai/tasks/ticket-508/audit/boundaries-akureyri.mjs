const R='/tmp/claude-0/jonesy-gc/kop/repo/';
const m=await import(R+'api/_lib/winterRoute/akureyriNetworkRoute.js');
const fns=Object.keys(m).filter(k=>/resolve/i.test(k));console.log(fns);
const from='reykjavik-raudavatn',to='akureyri';
const o=m.resolveAkureyriOptions(from,to);console.log(o.ok,o.offered);
for(const opt of o.offered){const g=m.resolveAkureyriGeometry(from,to,opt,o);if(!g.ok){console.log(opt,'not ok');continue}
const S=g.allSlices;let lit=0,gap=0,unk=0;const runs=[];
for(const s of S){const l=runs.at(-1);if(l&&l.id===s.idbutur&&s.idbutur!=null)l.n++;else runs.push({id:s.idbutur,n:1,est:s.sourceId<0,name:s.lineName});}
const b=[];for(let i=1;i<S.length;i++){const a=S[i-1],c=S[i];if(a.idbutur===c.idbutur&&a.idbutur!=null)continue;let k;if(a.toXY&&c.fromXY){const d=Math.hypot(a.toXY.x-c.fromXY.x,a.toXY.y-c.fromXY.y);k=d<=.005?'L':'G'+d.toFixed(1)}else k='U';b.push(`${a.idbutur}>${c.idbutur}:${k}`)}
console.log(opt,'slices',S.length,'runs',runs.length);console.log(b.join(' '));}
{const o=m.resolveAkureyriOptions(from,to);const g=m.resolveAkureyriGeometry(from,to,o.offered[0],o);const S=g.allSlices;let sl=0,sg=0,su=0;
for(let i=1;i<S.length;i++){const a=S[i-1],c=S[i];if(!(a.idbutur===c.idbutur&&a.idbutur!=null))continue;if(a.toXY&&c.fromXY){const d=Math.hypot(a.toXY.x-c.fromXY.x,a.toXY.y-c.fromXY.y);d<=.005?sl++:sg++}else su++}
console.log('internal same-idbutur boundaries literal',sl,'gap',sg,'unknown',su,'estimated slices',S.filter(s=>s.sourceId<0).length,'null idbutur',S.filter(s=>s.idbutur==null).length);}
{const o=m.resolveAkureyriOptions(from,to);const g=m.resolveAkureyriGeometry(from,to,o.offered[0],o);const S=g.allSlices;
for(let i=1;i<S.length;i++){const a=S[i-1],c=S[i];if(a.idbutur===c.idbutur&&a.idbutur!=null&&!(a.toXY&&c.fromXY))console.log('internal-unknown',a.idbutur,a.lineName,i);}
const seen=[];for(const s of S){if(!seen.includes(s.idbutur))seen.push(s.idbutur);}console.log(seen.map((id,i)=>i+':'+id+' '+S.find(s=>s.idbutur===id).lineName).join(' | '));}
