// Bounded real UI check. API replies come from real handlers, upstream data stubbed.
import {spawn} from 'node:child_process';
import http from 'node:http';
import {chromium} from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import geometryHandler from '../../../../../../api/winter-route-geometry.js';
import dataHandler from '../../../../../../api/winter-route-data.js';
import {computeForecastWindow} from '../../../../../../api/_lib/winterRoute/forecastFetch.js';
process.env.OPEN_METEO_API_KEY='test-key';
const closedId=JSON.parse(fs.readFileSync('server_data/winter-route-grindavik-region.json')).lines.find(l=>l.sourceId===51203).idbutur;
globalThis.fetch=async input=>{
 const u=new URL(String(input));let body=u.pathname==='/api/faerd2017_1'?[{IdButur:closedId,AstandYfirbord:'LOKAD',DagsSkrad:new Date().toISOString(),DagsKeyrtUt:new Date().toISOString()}]:[];
 if(!u.href.includes('faerdpunktar')&&!u.href.includes('faerd2017_1')){
  const lats=u.searchParams.get('latitude').split(',').map(Number),lons=u.searchParams.get('longitude').split(',').map(Number),hours=computeForecastWindow().expectedHours;
  body=lats.map((lat,i)=>({latitude:lat,longitude:lons[i],elevation:20,utc_offset_seconds:0,hourly_units:{temperature_2m:'°C',wind_speed_10m:'m/s',wind_gusts_10m:'m/s',precipitation:'mm',weather_code:'wmo code'},hourly:{time:hours,temperature_2m:hours.map(()=>2),wind_speed_10m:hours.map(()=>3),wind_gusts_10m:hours.map(()=>6),precipitation:hours.map(()=>0),weather_code:hours.map(()=>1)}}));
 }return {ok:true,text:async()=>JSON.stringify(body)};
};
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5187','--strictPort'],{stdio:'ignore',windowsHide:true});
await new Promise((resolve,reject)=>{
 const deadline=Date.now()+10000;
 const poll=()=>{const req=http.get('http://127.0.0.1:5187/',r=>{r.resume();resolve();});req.on('error',()=>Date.now()<deadline?setTimeout(poll,200):reject(new Error('Vite not ready')));};poll();
});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
const results=[];
try{
for(const scenario of [
 {from:'grindavik',to:'keflavik',lang:'is',width:360},
 {from:'grindavik',to:'egilsstadir',lang:'en',width:1280},
]){
 const {from,to,lang,width}=scenario;
 const context=await browser.newContext({viewport:{width,height:1100}});
 await context.addInitScript(l=>localStorage.setItem('lang',JSON.stringify(l)),lang);
 const calls=[];
 await context.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.hostname!=='127.0.0.1'&&u.hostname!=='localhost')return route.abort();
  if(!u.pathname.startsWith('/api/'))return route.continue();
  const handler=u.pathname==='/api/winter-route-geometry'?geometryHandler:u.pathname==='/api/winter-route-data'?dataHandler:null;
  if(!handler)return route.fulfill({status:200,json:{}});
  const r={statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};
  await handler({method:'GET',query:Object.fromEntries(u.searchParams)},r);
  calls.push({path:u.pathname,query:Object.fromEntries(u.searchParams),status:r.statusCode,available:r.body?.forecast?.available,selectedOption:r.body?.selectedOption,pointIds:r.body?.forecast?.points?.map(p=>p.id)});
  return route.fulfill({status:r.statusCode,json:r.body});
 });
 const page=await context.newPage();await page.goto('http://127.0.0.1:5187/winter-route',{waitUntil:'domcontentloaded'});
 await page.addStyleTag({content:'div.fixed.inset-0.z-\\[9999\\]{display:none!important}'});
 async function select(prefix,id){await page.locator(`#${prefix}-input`).click();const option=page.locator(`#${prefix}-listbox [data-place-id="${id}"]`);await option.waitFor({state:'visible'});await option.click();}
 await select('winter-route-from',from);await select('winter-route-to',to);
 const submit=page.getByRole('button',{name:lang==='is'?'Sýna leið':'Show route',exact:true});await submit.click();
 await page.getByTestId('winter-route-data').waitFor({state:'visible',timeout:20000});
 await page.getByTestId('winter-route-time-slider').waitFor({state:'visible'});
 await page.getByText(lang==='is'?'Lokað':'Closed',{exact:true}).first().waitFor({state:'visible'});
 const slider=page.locator('#winter-route-data-hour');const oldHour=await slider.inputValue();await slider.focus();await slider.press('ArrowRight');assert.notEqual(await slider.inputValue(),oldHour);
 const radio=page.getByRole('radio');const count=await radio.count();if(to==='egilsstadir'){assert((await radio.allTextContents()).some(s=>s.includes('Northern route')));assert((await radio.allTextContents()).some(s=>s.includes('Southern Ring Road route')));}
 if(count>1){
  for(let i=0;i<count;i++){
   const choice=radio.nth(i);if(await choice.getAttribute('aria-checked')==='true')continue;
   const option=await choice.getAttribute('data-route-option');
   const changed=page.waitForResponse(r=>{const u=new URL(r.url());return u.pathname==='/api/winter-route-data'&&u.searchParams.get('from')===from&&u.searchParams.get('to')===to&&u.searchParams.get('option')===option;});
   await choice.click();await changed;await page.getByTestId('winter-route-time-slider').waitFor({state:'visible'});
   assert(calls.some(c=>c.available&&c.query.option===option));
  }
 }
 const mapButton=page.getByRole('button',{name:lang==='is'?'Sjá leið á korti':'See route on map',exact:true});
 if(await mapButton.count())await mapButton.click();
 await page.getByTestId('winter-route-map-container').waitFor({state:'visible',timeout:10000});
 await page.screenshot({path:path.join(import.meta.dirname,`${from}-${to}-${width}-${lang}.png`),fullPage:true});
 await page.getByRole('button',{name:lang==='is'?'Víxla upphafsstað og áfangastað':'Swap origin and destination',exact:true}).click();
 const reverseResponse=page.waitForResponse(r=>{const u=new URL(r.url());return u.pathname==='/api/winter-route-data'&&u.searchParams.get('from')===to&&u.searchParams.get('to')===from;});
 await submit.click();await reverseResponse;
 await page.getByTestId('winter-route-data').waitFor({state:'visible',timeout:20000});
 await page.getByTestId('winter-route-time-slider').waitFor({state:'visible'});
 assert(calls.some(c=>c.path.endsWith('-data')&&c.query.from===to&&c.query.to===from&&c.status===200&&c.available));
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
 assert(!overflow,'Horizontal overflow');
 assert.equal(count,to==='keflavik'?0:2);
 if(to==='egilsstadir')for(const option of ['via-akureyri','via-holtavorduheidi'])assert(calls.some(c=>c.available&&c.query.option==='grindavik:akureyri:'+option));
 for(const c of calls.filter(c=>c.available))assert(c.pointIds.includes('grindavik-town-route')&&c.pointIds.includes('kirkjubaejarklaustur-town-route')===(to==='kirkjubaejarklaustur'||from==='kirkjubaejarklaustur')&&(!(to==='kirkjubaejarklaustur'||from==='kirkjubaejarklaustur')||!c.pointIds.includes('nupsstadur-route')));
 for(const c of calls.filter(c=>c.available)){
  assert.equal(c.pointIds.includes('halfdan-route'),c.selectedOption.includes(':halfdan:'));
  assert.equal(c.pointIds.includes('bildudalsvegur-route'),c.selectedOption.includes(':airport63:'));
 }

 // The new endpoint must use the existing same-place guard, without an API call.
 await select('winter-route-from','grindavik');
 assert.equal(await page.locator('#winter-route-from-input').inputValue(),await page.locator('#winter-route-to-input').inputValue());
 const callsBeforeSame=calls.length;await submit.click();
 await page.getByText(lang==='is'?'Sami staður valinn — engin leið til að sýna.':'The same place is selected — there is no route to show.',{exact:true}).waitFor({state:'visible'});
 assert.equal(calls.length,callsBeforeSame);
 results.push({...scenario,pass:true,samePlace:true,options:count,calls});console.log('PASS',from,to,width,lang);
 await context.close();
}
}finally{await browser.close();server.kill();fs.writeFileSync(path.join(import.meta.dirname,'browser-results.json'),JSON.stringify(results,null,2));}
