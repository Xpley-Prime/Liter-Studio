'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl','--mute-audio']});
 try{
  const p=await b.newPage({viewport:{width:1360,height:840}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const out=await p.evaluate(()=>{
   load('пиши 1','hud.ter');run();cancelAnimationFrame(raf);
   const a=engine.api;
   const label=i=>document.querySelector('[data-widget="hud'+i+'"]');
   for(let i=0;i<16;i++){
    const name='hud'+i;
    (i===15?a.гуи_кнопка:a.гуи_текст)(name,'Шкала '+i,5+(i%4)*23,5+Math.floor(i/4)*21,22,18,'#8de1c7');
    a.гуи(name).ретро=false;
   }
   engine.render();
   const original=document.createElement,first=label(0).firstChild;
   let created=0;
   document.createElement=function(tag,...args){
    if(tag==='canvas')created++;
    return original.call(this,tag,...args)
   };
   try{
    for(let i=0;i<120;i++){a.гуи('hud1').текст='Пульс '+i;engine.render()}
    const smooth={created,stable:first===label(0).firstChild,label:label(1).getAttribute('aria-label'),visible:label(1).innerText};
    const o=a.гуи('hud1');o.ретро=true;engine.render();
    const canvas=label(1).querySelector('canvas'),pixels=canvas.toDataURL();
    for(let i=0;i<60;i++){o.текст='Ритм '+i;engine.render()}
    const result={smooth,created,stable:canvas===label(1).querySelector('canvas'),changed:pixels!==label(1).querySelector('canvas').toDataURL()};
    o.ретро=false;engine.render();
    result.back=[!!label(1).querySelector('canvas'),label(1).textContent,label(1).getAttribute('aria-label')];
    return result;
   }finally{document.createElement=original}
  });
  console.log('T20',JSON.stringify(out));
  assert.deepEqual(out.smooth,{created:0,stable:true,label:'Пульс 119',visible:'Пульс 119'});
  assert.equal(out.created,1);assert.ok(out.stable&&out.changed);
  assert.deepEqual(out.back,[false,'Ритм 59','Ритм 59']);
  await p.click('[data-widget="hud15"]');
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
