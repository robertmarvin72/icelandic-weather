import fs from 'node:fs';import assert from 'node:assert/strict';
import {resolveNeskaupstadurOptions} from '../../../../../../api/_lib/winterRoute/neskaupstadurNetworkRoute.js';
import {composeSouthViaNCut,composeNorthViaNCut} from '../../../../../../api/_lib/winterRoute/ringNCutOption.js';
const ds=resolveNeskaupstadurOptions('neskaupstadur','stykkisholmur').ds,point=ds.ring.lines.find(l=>l.sourceId===2553).vertices[0],rows=[];
for(const a of ds.anchors)for(const reverse of [false,true]){const results=[composeSouthViaNCut,composeNorthViaNCut].map(fn=>fn(reverse?a.ring:point,reverse?point:a.ring,ds.ring));assert(results.every(g=>g.status==='geometry_only'));const lengths=results.map(g=>g.lengthM),differenceM=Math.abs(lengths[0]-lengths[1]);assert(differenceM>100000);rows.push({anchor:a.id,reverse,lengths,differenceM});}
fs.writeFileSync(new URL('./western-ring-alternatives.json',import.meta.url),JSON.stringify(rows,null,2));console.log(rows);
