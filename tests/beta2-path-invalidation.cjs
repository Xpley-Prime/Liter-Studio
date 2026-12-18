'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl','--mute-audio']});
 try{
  const p=await browser.newPage({viewport:{width:1250,height:840}});
  let baseline;
  for(const file of process.argv.length>2?process.argv.slice(2):['index.html']){
   await p.goto(pathToFileURL(path.resolve(file)).href);
   await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
   const sets=await p.evaluate(()=>{
    load('пиши 1','grid.ter');run();cancelAnimationFrame(raf);
    const a=engine.api,actor=a.куб('робот',-6,.5,-4,.4,1,.4);
    a.нпс(actor,2);a.область_нпс(actor,[[-7,-6,7,6]],.5,true);
    const obstacle=a.стена('ворота',-4,.5,-4,.5,1,1);
    const walker=a.куб('второй',4,.5,-4,.4,1,.4);a.нпс(walker,0);
    const result=[];
    for(const size of [0,.25,4,13]){
     a.пространственный_индекс(size!==0,size||4);
     const paths=[];
     for(let i=0;i<32;i++){
      obstacle.х=(i%9)-4;
      obstacle.з=i%2?-4:1;obstacle.глубина=1+(i%3);
      walker.х=4-i%3;walker.з=i%4?-4:1;
      walker.ширина=.5+i%3;walker.у=i%5? .5:5;
      paths.push(a.путь(actor,6,-4));
     }
     result.push(paths);
    }
    a.удали(obstacle);a.удали(walker);
    result.push(a.путь(actor,6,-4));
    stop();return result;
   });
   assert.ok(sets[4].length&&sets[4].every(point=>point[1]===-4));
   assert.ok(sets[0].some(path=>path.some(point=>point[1]!==-4)));
   for(const set of sets.slice(1,4))assert.deepEqual(set,sets[0]);
   if(baseline)assert.deepEqual(sets,baseline);
   baseline=sets;
   console.log(file,'128 paths, moving and resized obstacle, second NPC, removal, grid disabled/0.25/4/13 PASS');
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
