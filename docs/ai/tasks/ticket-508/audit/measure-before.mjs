// READ-ONLY baseline: real handlers, SYNTHETIC upstream (Vegagerðin + Open-Meteo stubbed), no app code changed.
import {spawn} from 'node:child_process';import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
import {chromium} from 'playwright';
import geometryHandler from './api/winter-route-geometry.js';
import dataHandler from './api/winter-route-data.js';
import {computeForecastWindow} from './api/_lib/winterRoute/forecastFetch.js';
import {__resetWinterRouteCacheForTests} from './api/_lib/winterRoute/cache.js';
process.env.OPEN_METEO_API_KEY='test-key';
const OUT='/tmp/claude-0/jonesy-gc/audit508/before';
const PORT=5188;
let profile={rows:[],points:[]};
const now=()=>new Date();
globalThis.fetch=async input=>{
 const u=new URL(String(input));let body=[];
 if(u.pathname==='/api/faerd2017_1')body=profile.rows;
 else if(u.pathname==='/api/faerdpunktar2017_1')body=profile.points;
 else if(!u.href.includes('vegagerdin')){
  const lats=u.searchParams.get('latitude').split(',').map(Number),lons=u.searchParams.get('longitude').split(',').map(Number),hours=computeForecastWindow().expectedHours;
  body=lats.map((lat,i)=>({latitude:lat,longitude:lons[i],elevation:20,utc_offset_seconds:0,hourly_units:{temperature_2m:'°C',wind_speed_10m:'m/s',wind_gusts_10m:'m/s',precipitation:'mm',weather_code:'wmo code'},hourly:{time:hours,temperature_2m:hours.map(()=>1),wind_speed_10m:hours.map(()=>6),wind_gusts_10m:hours.map(()=>11),precipitation:hours.map(()=>0),weather_code:hours.map(()=>3)}}));
 }
 return {ok:true,text:async()=>JSON.stringify(body)};
};
function call(handler,query){return new Promise(async res=>{const r={statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};await handler({method:'GET',query},r);res(r);});}
function buildProfile(ids,kind){
 const iso=(ms)=>new Date(Date.now()+ms).toISOString();const fresh=iso(-2*60000);const reg=iso(-3*3600000);const rows=[],points=[];
 const n=ids.length;
 ids.forEach((id,i)=>{
  const f=i/n;let y='GREIDFAERT',l='Greiðfært',le='Passable',skrad=reg;
  if(kind==='winter'){
   if(f>=.2&&f<.6){y='HALKUBLETTIR';l='Hálkublettir';le='Patches of ice';}
   else if(f>=.7&&f<.82){y='HALKA';l='Hálka';le='Icy';}
   if(i===Math.floor(n*.5)){y='LOKAD';l='Lokað';le='Closed';}
   if(i===Math.floor(n*.9))skrad=iso(-30*3600000); // registration >24h old
  }
  if(kind==='winter'&&i===Math.floor(n*.35))return; // no row in feed -> segment data unavailable
  rows.push({IdButur:id,AstandYfirbord:y,AstandLysing:l,AstandLysingEn:le,DagsSkrad:skrad,DagsKeyrtUt:fresh});
 });
 if(kind==='winter'){
  points.push({IdButur:ids[Math.floor(n*.25)],IdPunktur:9001,Astand:'SNJOKOMA',Lysing:'Snjókoma á kafla',LysingEn:'Snowfall on section',DagsSkrad:reg,DagsKeyrtUt:fresh,GildirTil:iso(6*3600000),Breidd:64.1,Lengd:-21.5});
  points.push({IdButur:ids[Math.floor(n*.25)],IdPunktur:9002,Astand:'STORHRID',Lysing:'Stórhríð',LysingEn:'Blizzard',DagsSkrad:reg,DagsKeyrtUt:fresh,GildirTil:iso(6*3600000),Breidd:64.1,Lengd:-21.5});
  points.push({IdButur:ids[Math.floor(n*.65)],IdPunktur:9003,Astand:'THOKA',Lysing:'Þoka (útrunnin)',LysingEn:'Fog (expired)',DagsSkrad:reg,DagsKeyrtUt:fresh,GildirTil:iso(-3*3600000),Breidd:64.2,Lengd:-21.4});
 }
 return {rows,points};
}
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(PORT),'--strictPort'],{stdio:'ignore'});
await new Promise((resolve,reject)=>{const dl=Date.now()+20000;const poll=()=>{http.get(`http://127.0.0.1:${PORT}/`,r=>{r.resume();resolve();}).on('error',()=>Date.now()<dl?setTimeout(poll,300):reject(new Error('vite')));};poll();});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
const results=[];
const scenarios=[
 {key:'short-winter-390-is',from:'reykjavik-raudavatn',to:'selfoss',kind:'winter',lang:'is',width:390},
 {key:'long-winter-320-is',from:'reykjavik-raudavatn',to:'akureyri',kind:'winter',lang:'is',width:320},
 {key:'long-winter-375-is',from:'reykjavik-raudavatn',to:'akureyri',kind:'winter',lang:'is',width:375},
 {key:'long-winter-390-en',from:'reykjavik-raudavatn',to:'akureyri',kind:'winter',lang:'en',width:390},
 {key:'long-winter-1280-en',from:'reykjavik-raudavatn',to:'akureyri',kind:'winter',lang:'en',width:1280},
 {key:'long-clear-375-is',from:'reykjavik-raudavatn',to:'akureyri',kind:'clear',lang:'is',width:375},
];
try{for(const sc of scenarios){
 __resetWinterRouteCacheForTests();
 const g=await call(geometryHandler,{from:sc.from,to:sc.to});
 const ids=[...new Set((g.body.slices||[]).filter(x=>x.idbutur!=null).map(x=>x.idbutur))];console.log('route',sc.from,sc.to,'status',g.statusCode,'slices',(g.body.slices||[]).length,'sections',ids.length);
 profile=buildProfile(ids,sc.kind);
 const ctx=await browser.newContext({viewport:{width:sc.width,height:sc.width<500?800:900}});
 await ctx.addInitScript(l=>localStorage.setItem('lang',JSON.stringify(l)),sc.lang);
 await ctx.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname!=='127.0.0.1'&&u.hostname!=='localhost')return route.abort();if(!u.pathname.startsWith('/api/'))return route.continue();
  const h=u.pathname==='/api/winter-route-geometry'?geometryHandler:u.pathname==='/api/winter-route-data'?dataHandler:null;if(!h)return route.fulfill({status:200,json:{}});
  const r=await call(h,Object.fromEntries(u.searchParams));return route.fulfill({status:r.statusCode,json:r.body});});
 const page=await ctx.newPage();await page.goto(`http://127.0.0.1:${PORT}/winter-route`,{waitUntil:'domcontentloaded'});
 await page.addStyleTag({content:'div.fixed.inset-0.z-\\[9999\\]{display:none!important}'});
 async function sel(prefix,id){await page.locator(`#${prefix}-input`).click();const o=page.locator(`#${prefix}-listbox [data-place-id="${id}"]`);await o.waitFor({state:'visible'});await o.click();}
 await sel('winter-route-from',sc.from);await sel('winter-route-to',sc.to);
 await page.getByRole('button',{name:sc.lang==='is'?'Sýna leið':'Show route',exact:true}).click();
 await page.getByTestId('winter-route-data').waitFor({state:'visible',timeout:30000});
 await page.getByTestId('winter-route-time-slider').waitFor({state:'visible'});
 const measure=async(label)=>page.evaluate(()=>{
  const d=document.getElementById('winter-route-road-details');const rect=e=>e?e.getBoundingClientRect():null;const top=e=>e?Math.round(e.getBoundingClientRect().top+scrollY):null;
  const ol=d?.querySelector('ol');const rows=ol?[...ol.children].filter(c=>c.tagName==='LI'):[];
  const slider=document.querySelector('[data-testid="winter-route-time-slider"]');
  const sec=d?.closest('section');
  return {listHeightPx:d?Math.round(d.getBoundingClientRect().height):null,rows:rows.length,rowHeights:rows.map(r=>Math.round(r.getBoundingClientRect().height)),
   roadSectionTopPx:top(sec),sliderTopPx:top(slider),pageHeightPx:document.documentElement.scrollHeight,viewportH:innerHeight,
   noticeLines:d?[...d.querySelectorAll('ul li')].map(x=>x.textContent.trim()):[],
   summaryText:sec?[...sec.querySelectorAll('p')].map(p=>p.textContent.trim()).filter(Boolean).slice(0,8):[],
   overflowX:document.documentElement.scrollWidth>innerWidth+1};});
 const m1=await measure('default');
 if(sc.key==='long-winter-375-is'||sc.key==='long-winter-1280-en'){
  const info=await page.evaluate(()=>{
   const lum=c=>{const [r,g,b]=c.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b;};
   const cv=document.createElement('canvas');cv.width=cv.height=1;const cx=cv.getContext('2d',{willReadFrequently:true});
   const parse=s=>{if(!s||s==='transparent')return {rgb:[0,0,0],a:0};cx.clearRect(0,0,1,1);cx.fillStyle='#000';cx.fillStyle=s;cx.fillRect(0,0,1,1);const d=cx.getImageData(0,0,1,1).data;
    // alpha: probe against two backdrops
    cx.clearRect(0,0,1,1);cx.fillStyle='#fff';cx.fillRect(0,0,1,1);cx.fillStyle=s;cx.fillRect(0,0,1,1);const w=cx.getImageData(0,0,1,1).data;
    cx.clearRect(0,0,1,1);cx.fillStyle='#000';cx.fillRect(0,0,1,1);cx.fillStyle=s;cx.fillRect(0,0,1,1);const k=cx.getImageData(0,0,1,1).data;
    const a=1-((w[0]-k[0])/255);const A=Math.min(1,Math.max(0,a));
    const rgb=A>0?[0,1,2].map(i=>Math.round(k[i]/A)).map(v=>Math.min(255,v)):[0,0,0];return {rgb,a:A};};
   const bgOf=el=>{let e=el;while(e){const c=parse(getComputedStyle(e).backgroundColor);if(c&&c.a>0.95)return c.rgb;if(c&&c.a>0){/*semi*/ const under=bgOf(e.parentElement);return c.rgb.map((v,i)=>Math.round(v*c.a+under[i]*(1-c.a)));}e=e.parentElement;}return [255,255,255];};
   const ratio=(a,b)=>{const L1=lum(a),L2=lum(b);return (Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);};
   const out=[];const d=document.getElementById('winter-route-road-details');const sec=d.closest('section');
   const pick=(label,el)=>{if(!el)return;const cs=getComputedStyle(el);const fg=parse(cs.color).rgb;const bg=bgOf(el);const r=el.getBoundingClientRect();out.push({label,text:el.textContent.trim().slice(0,40),fontPx:parseFloat(cs.fontSize),weight:cs.fontWeight,ratio:+ratio(fg,bg).toFixed(2),w:Math.round(r.width),h:Math.round(r.height)});};
   pick('summary count',[...sec.querySelectorAll('p')].find(p=>/tilkynning|notice/i.test(p.textContent)&&!/Færð:/.test(p.textContent)));
   pick('road-current note',sec.querySelector('p.italic'));
   pick('exported-at line',[...sec.querySelectorAll('p')].find(p=>/Vegagerðin keyrði|Vegagerðin published|exported/i.test(p.textContent)));
   pick('toggle button',sec.querySelector('button[aria-controls="winter-route-road-details"]'));
   const li=d.querySelector('ol>li');pick('row name',li.querySelector('span.font-medium'));pick('row pill',li.querySelector('span.rounded-full'));
   pick('row description',li.querySelector('p'));
   const pills=[...d.querySelectorAll('ol>li span.rounded-full')];const seen=new Set();for(const p of pills){const t=p.textContent.trim();if(seen.has(t))continue;seen.add(t);pick('pill: '+t,p);}
   const nl=d.querySelector('ol>li ul li');if(nl)pick('notice line',nl);
   const stale=[...d.querySelectorAll('ol>li div.flex.flex-wrap')][0];if(stale)pick('stale/old badge line',stale);
   const btn=sec.querySelector('button[aria-controls="winter-route-road-details"]');const bs=getComputedStyle(btn);out.push({label:'toggle: outline on focus?',note:'checked via keyboard below',display:bs.display});
   return out;});
  fs.writeFileSync(path.join(OUT,`contrast-${sc.key}.json`),JSON.stringify(info,null,1));
  await page.locator('button[aria-controls="winter-route-road-details"]').focus();
  const focus=await page.evaluate(()=>{const b=document.activeElement;const cs=getComputedStyle(b);return {outlineStyle:cs.outlineStyle,outlineWidth:cs.outlineWidth,outlineColor:cs.outlineColor,boxShadow:cs.boxShadow,focusVisible:b.matches(':focus-visible')};});
  fs.writeFileSync(path.join(OUT,`focus-${sc.key}.json`),JSON.stringify(focus,null,1));
 }

 const btn=page.getByRole('button',{name:sc.lang==='is'?/Sjá alla vegkafla/:/all (road )?sections/i});
 const hasBtn=await btn.count();
 await page.screenshot({path:path.join(OUT,`${sc.key}-default.png`),fullPage:true});
 let m2=null;if(hasBtn){await btn.first().click();m2=await measure('all');await page.screenshot({path:path.join(OUT,`${sc.key}-all.png`),fullPage:true});}
 results.push({...sc,idButurSectionsInRoute:ids.length,default:m1,allOpen:m2});
 console.log(sc.key,'sections',ids.length,'default rows',m1.rows,'height',m1.listHeightPx,'sliderTop',m1.sliderTopPx,m2?`| all rows ${m2.rows} height ${m2.listHeightPx}`:'');
 await ctx.close();
}}finally{await browser.close();server.kill();}
fs.writeFileSync(path.join(OUT,'before-measurements.json'),JSON.stringify(results,null,1));
