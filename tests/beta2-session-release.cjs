'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
const scene=fs.readFileSync('EXAMPLES/STATION_GUIDE.ter','utf8')+'\n'+[
 'ящик=куб("груз",2,4,0,1,1,1,"синий")',
 'твёрдое_тело(ящик,"динамическое",1)',
 'тики=0','таймер("повтор",0.02,да)','звук(330,3,0.1)',
 'при "таймер:повтор"',' тики+=1','конец',
 'при начало',' ждать(60)',' тики=-1','конец'
].join('\n');
(async()=>{
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl','--mute-audio']});
 try{
  const p=await b.newPage({viewport:{width:1360,height:840}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(s=>load(s,'lifetime.ter'),scene);
  for(let i=0;i<20;i++){
   await p.click('#run');
   await p.waitForFunction(()=>!running||rt.globals.тики>=1,null,{timeout:5000});
   const q=await p.evaluate(()=>{
    if(!running)throw Error($('log').innerText);
    const previous=rt,before=engine.metrics();
    const live=[before.объекты,before.физические_тела,before.звуки,previous.pending];
    stop();
    const m=engine.metrics();
    return {live,after:[m.объекты,m.физические_тела,m.звуки,m.гуи,previous.pending],clean:!running&&!rt&&!document.querySelector('[data-widget]'),
     inspector:[...document.querySelectorAll('#inspectBody10 option')].some(q=>q.value==='груз')};
   });
   assert.deepEqual(q.live,[5,1,1,1]);
   assert.deepEqual(q.after,[0,0,0,0,0]);
   assert.ok(q.clean&&q.inspector,JSON.stringify(q));
  }
  assert.deepEqual(errors,[]);
  console.log('T04 PASS: 20 Play/Stop cycles, NPC, body, audio, HUD, timer and sleeping task; inspector preserved');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
