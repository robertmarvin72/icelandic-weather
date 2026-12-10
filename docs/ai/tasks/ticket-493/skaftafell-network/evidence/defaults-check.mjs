// Compares default option and offered option ids of every earlier family baseline (list-style matrix.json) with the current resolvers.
import fs from 'node:fs';import assert from 'node:assert/strict';
const src=fs.readFileSync(new URL('./regression-family.mjs',import.meta.url),'utf8');
const families=[...src.matchAll(/\['([a-z]+)','([A-Za-z]+)'\]/g)].map(m=>[m[1],m[2]]);
let dirs=0,checked=[];
for(const [slug,name] of families){
 const m=JSON.parse(fs.readFileSync('docs/ai/tasks/ticket-493/'+slug+'-network/evidence/matrix.json'));
 if(!Array.isArray(m.directions)||!m.directions[0]?.offered)continue;
 const mod=await import('../../../../../../api/_lib/winterRoute/'+slug+'NetworkRoute.js'),fn=mod['resolve'+name+'Options'];if(!fn)continue;
 let n=0;for(const d of m.directions){const o=fn(d.from,d.to);assert.equal(o.default,d.default,slug+' '+d.from+'>'+d.to);assert.deepEqual(o.offered,d.offered,slug+' '+d.from+'>'+d.to);n++;}
 dirs+=n;checked.push(slug+':'+n);
}
console.log('PASS defaults/offered',dirs,'directions in',checked.length,'families',checked.join(' '));
