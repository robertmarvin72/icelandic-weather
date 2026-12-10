import fs from 'node:fs';
const rows=[];
for(const to of ['hveragerdi','selfoss','reykjavik-raudavatn','reydarfjordur']){
 const base='http://localhost:5173/api/winter-route-';
 const query=new URLSearchParams({from:'thorlakshofn',to});
 const gr=await fetch(base+'geometry?'+query,{signal:AbortSignal.timeout(20000)}),g=await gr.json();
 query.set('option',g.selectedOption);query.set('geometryId',g.geometryId);
 const dr=await fetch(base+'data?'+query,{signal:AbortSignal.timeout(30000)}),d=await dr.json();
 const row={from:'thorlakshofn',to,geometryStatus:gr.status,dataStatus:dr.status,option:g.selectedOption,lengthM:g.lengthM,forecast:d.forecast?.available,road:d.roadMeta?.available,points:d.forecast?.points?.map(p=>p.id)};
 rows.push(row);console.log(row);
}
fs.writeFileSync(new URL('./local-integration.json',import.meta.url),JSON.stringify(rows,null,2));
