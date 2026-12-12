import fs from 'node:fs';
import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true},appType:'custom'});
try {
 const {winterRouteSurfaceLabelForPill,SEGMENT_CATEGORY_LABEL_KEY}=await server.ssrLoadModule('/src/lib/winterRoutePresentation.js');
 const {winterRouteSurfaceDisplayCategory}=await server.ssrLoadModule('/src/lib/winterRouteRoadConditionCodes.js');
 const {winterRouteTranslations:t}=await server.ssrLoadModule('/src/i18n/translations.winterRoute.js');
 const rows=['THOKA','OVEDUR'].map(code=>{
  const segment={segmentDataAvailable:true,ambiguous:false,category:'hazard_notice',astandYfirbord:'GREIDFAERT',astandVidbotaruppl:code,astandLysing:code==='THOKA'?'Þoka':'Óveður',astandLysingEn:code==='THOKA'?'Fog':'Storm conditions',notices:[]};
  const category=winterRouteSurfaceDisplayCategory(segment);
  return {code,notices:0,description:segment.astandLysing,pillIs:winterRouteSurfaceLabelForPill(segment,category,'is')??t.is[SEGMENT_CATEGORY_LABEL_KEY[category]],pillEn:winterRouteSurfaceLabelForPill(segment,category,'en')??t.en[SEGMENT_CATEGORY_LABEL_KEY[category]]};
 });
 fs.writeFileSync('docs/ai/tasks/ticket-508/ripley-review/m1-reproduction.json',JSON.stringify(rows,null,2)+'\n');
 console.log(JSON.stringify(rows));
} finally {await server.close();}
