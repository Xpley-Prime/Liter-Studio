'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
const fixture=JSON.parse(require('node:fs').readFileSync('EXAMPLES/OBJECT_POOL_WORKSHOP.terproj','utf8'));
async function exercise(p){
 const click=n=>p.getByRole('button',{name:n,exact:true}).click();
 await p.waitForFunction(()=>engine.api.пул_статистика('шары').свободные===2);
 assert.equal(await p.evaluate(()=>engine.metrics().объекты),0);
 await click('Выдать');await p.waitForFunction(()=>rt.globals.исчерпан).catch(async e=>{console.log(await p.evaluate(()=>({state:engine.api.пул_статистика('шары'),logs:document.querySelector('#log')?.innerText})));throw e});
 assert.equal(await p.evaluate(()=>engine.metrics().объекты),2);
 assert.deepEqual(await p.evaluate(()=>[rt.globals.стат.активные,rt.globals.стат.свободные]),[2,0]);
 await click('Вернуть');await p.waitForFunction(()=>rt.globals.стат?.свободные===2);assert.equal(await p.evaluate(()=>engine.metrics().объекты),0);
 await click('Повтор');await p.waitForFunction(()=>rt.globals.чист&&rt.globals.устарел&&rt.globals.ошибка_ссылки);
 assert.equal(await p.evaluate(()=>rt.globals.старый===rt.globals.один),false);
 assert.equal(await p.evaluate(()=>engine.metrics().объекты),1);
 await click('1000 циклов');await p.waitForFunction(()=>rt.globals.стат?.выдачи===1003);
 const metrics=await p.evaluate(()=>({stats:rt.globals.стат,objects:engine.metrics().объекты}));assert.deepEqual(metrics,{stats:{ёмкость:2,активные:0,свободные:2,выдачи:1003,повторно:1001},objects:0});
 await click('Удалить пул');await p.waitForFunction(()=>{try{engine.api.пул_статистика('шары');return false}catch{return true}});
 assert.equal(await p.evaluate(()=>engine.metrics().объекты),0);return metrics
}
(async()=>{let temp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-pool-'));const b=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
try{const p=await b.newPage({viewport:{width:1400,height:900}}),errors=[];p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);await p.evaluate(async q=>{await restoreProject(q);run()},fixture);
 const result=await exercise(p);const html=await p.evaluate(()=>gameHTML()),file=path.join(temp,'pool.html');await fs.writeFile(file,html);
 const web=await b.newPage({viewport:{width:1200,height:800}});web.setDefaultTimeout(10000);web.on('pageerror',e=>errors.push(e.message));await web.goto(pathToFileURL(file).href);await web.locator('#gameStart').click();await exercise(web);
 assert.deepEqual(errors,[]);console.log('Object pool PASS Studio and exported HTML:',JSON.stringify(result));
}finally{await b.close();await fs.rm(temp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
