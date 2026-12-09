import fs from 'node:fs';
const rows=[];
for(const to of ['eskifjordur','neskaupstadur','egilsstadir','reykjavik-raudavatn']){
 const base='http://localhost:5173/api/winter-route-';
 const query=new URLSearchParams({from:'reydarfjordur',to});
 const gr=await fetch(base+'geometry?'+query,{signal:AbortSignal.timeout(20000)}),g=await gr.json();
 query.set('option',g.selectedOption);query.set('geometryId',g.geometryId);
 const dr=await fetch(base+'data?'+query,{signal:AbortSignal.timeout(30000)}),d=await dr.json();
 const row={from:'reydarfjordur',to,geometryStatus:gr.status,dataStatus:dr.status,option:g.selectedOption,lengthM:g.lengthM,forecast:d.forecast?.available,road:d.roadMeta?.available,points:d.forecast?.points?.map(p=>p.id)};
 rows.push(row);console.log(row);
}
fs.writeFileSync(new URL('./local-integration.json',import.meta.url),JSON.stringify(rows,null,2));
