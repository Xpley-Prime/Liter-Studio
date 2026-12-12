'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
const world='камера(12,10,-20)\nблочный_мир("м")\nсумма=0\nи1=0\nповтори 100000\n и1+=1\n сумма+=и1\nконец\nх=0\nповтори 48\n у=0\n повтори 16\n  з=0\n  повтори 16\n   поставь_блок("м",х,у,з,1)\n   з+=1\n  конец\n  у+=1\n конец\n х+=1\nконец\nобнови_чанки("м",32)\nрезультат=статистика_блоков("м")';
(async()=>{
 const b=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 try{
  const p=await b.newPage({viewport:{width:1500,height:900}});
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const start=async s=>{await p.locator('#code').fill(s);await p.locator('#run').click()};
  await start(world);await p.waitForFunction(()=>rt?.initializing||!running);
  await p.waitForFunction(()=>!running||rt?.globals.результат);
  const result=await p.evaluate(()=>running?[rt.globals.сумма,rt.globals.результат.ячейки,rt.globals.результат.объекты,rt.globals.результат.треугольники]:$('log').innerText);
  assert.deepEqual(result,[5000050000,12288,3,28]);await p.locator('#stop').click();
  await start('пока да\n x=1\nконец');await p.waitForFunction(()=>rt?.initializing);await p.locator('#stop').click();assert.ok(await p.evaluate(()=>!running&&!rt));
  await start('x=42');await p.waitForFunction(()=>running&&rt.globals.x===42);
  console.log('BUG-002: Studio input, sum, voxel generation, Stop and recovery PASS',result)
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
