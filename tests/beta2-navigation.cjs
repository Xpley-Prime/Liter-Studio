'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 try{
  const p=await b.newPage({viewport:{width:1350,height:875}}),errors=[];
  p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const state=await p.evaluate(()=>{
   load('пиши 1','маршрут.ter');run();cancelAnimationFrame(raf);
   const a=engine.api,o=a.куб('робот',0,.5,0,.4,1,.4),n=a.нпс(o,4);
   const target=a.куб('звонок',0,.5,6,.5,1,.5);
   a.восприятие_нпс(o,7,90,10,.5);
   const sight=[a.видит_нпс(o,target)];
   o.поворот=90;sight.push(a.видит_нпс(o,target));o.поворот=0;
   target.з=8;sight.push(a.видит_нпс(o,target));target.з=6;
   const wall=a.стена('преграда',0,.5,3,2,1,.1);
   sight.push(a.видит_нпс(o,target));
   const quiet=a.шум_нпс(target,10);
   a.восприятие_нпс(o,10,180,10,.8);
   const heard=a.шум_нпс(target,10,'сигнал'),noise=a.последний_шум(o);
   target.х=3;
   const records=a.события_нпс(o);
   a.область_нпс(o,[[-3,-1,3,7]],.5,true);
   const nearby=a.доступная_точка(o,0,3);
   a.удали(wall);
   // Use a non-solid stationary NPC, then move a wall across a planned edge.
   const other=a.куб('пешеход',0,.5,4,.5,1,.5);a.нпс(other,0);
   a.бюджет_маршрутов(1,10,.3,.5);a.иди_к(o,0,6);engine.update(.05);
   const diverted=n.путь.some(([x,z])=>z===4&&Math.abs(x)>=.5);
   const door=a.стена('дверь',0,.5,1.25,2,1,.1);
   let min=Infinity,wallHit=false,budget=0;
   for(let i=0;i<110;i++){
    engine.update(.05);
    budget=Math.max(budget,engine.metrics().маршруты.пересчитано);
    if(Math.abs(o.з-1.25)<.2&&Math.abs(o.х)<1.17)wallHit=true;
    min=Math.min(min,Math.hypot(o.х,o.з-4));
   }
   const done=a.события_нпс(o).map(e=>e.тип);
   const end=[o.х,o.з];
   a.область_нпс(o,[[-.5,0,.5,7]],.5,true);
   const outside=a.путь(o,2,6);a.иди_к(o,0,0);
   for(let k=0;k<8;k++)engine.update(.05);
   const failed=a.события_нпс(o).map(e=>e.тип);
   const invalid=[];
   for(const fn of [()=>a.патруль(o,[]),()=>a.область_нпс(o,[[1,1,1,4]]),()=>a.восприятие_нпс(o,3,400),()=>a.переход_нпс(o,'','x','y')]){
    try{fn();invalid.push(false)}catch(e){invalid.push(e instanceof Error&&!(e instanceof TypeError))}
   }
   a.удали(door);a.патруль(o,[[0,5],[0,6]],true);for(let i=0;i<32;i++)engine.update(.05);
   const rounds=a.события_нпс(o).map(e=>e.тип);
   a.стоп_нпс(o);const before=o.з;
   for(let i=0;i<12;i++)engine.update(.05);
   const stopped=o.з===before;
   a.область_нпс(o,[[-4,-2,5,8]],.5,true);
   const leader=a.стена('лидер',3,.5,6,.5,1,.5);
   a.следуй(o,leader);
   for(let i=0;i<32;i++)engine.update(.05);
   const tracking=[Math.hypot(o.х-3,o.з-6)];
   leader.з=2;
   for(let i=0;i<56;i++)engine.update(.05);
   tracking.push(Math.hypot(o.х-3,o.з-2));
   a.удали(leader);engine.update(.05);
   const lost=a.события_нпс(o).map(e=>e.тип);
   a.нпс(o,1);
   return {outside,tracking,lost,sight,quiet,heard,noise,records,nearby,diverted,min,budget,wallHit,end,done,failed,invalid,rounds,stopped,
    cleared:a.последний_шум(o)===null&&!a.события_нпс(o).length};
  });
  assert.deepEqual(state.outside,[]);assert.ok(state.tracking.every(d=>d>=.45&&d<.83),JSON.stringify(state.tracking));
  assert.deepEqual(state.lost,['недоступно']);
  assert.deepEqual(state.sight,[true,false,false,false]);assert.equal(state.quiet,0);assert.equal(state.heard,1);
  assert.ok(state.noise.преграда&&state.records[0].х===0&&state.records[0].метка==='сигнал');
  assert.deepEqual(state.nearby,[0,2.5]);assert.ok(state.diverted&&state.min>=.45&&!state.wallHit,JSON.stringify(state));
  assert.equal(state.budget,1);assert.deepEqual(state.end,[0,6]);assert.deepEqual(state.done,['прибыл']);
  assert.deepEqual(state.failed,['недоступно']);assert.ok(state.invalid.every(Boolean));
  assert.ok(state.rounds.length>=3&&state.rounds.every(t=>t==='точка')&&state.stopped&&state.cleared);
  const source=fs.readFileSync('EXAMPLES/STATION_GUIDE.ter','utf8');
  await p.evaluate(s=>{stop();load(s,'проводник.ter');run()},source);
  assert.ok(await p.evaluate(()=>running),await p.locator('#log').innerText());
  const html=await p.evaluate(()=>gameHTML());
  async function play(page){
   assert.equal(await page.evaluate(()=>engine.api.видит_нпс('гид','маяк')),false);
   await page.keyboard.press('e');
   try{
    await page.waitForFunction(()=>engine.api.гуи('табло').текст==='на посту',null,{timeout:15000});
   }catch(error){console.log(await page.evaluate(()=>[$('log').innerText.slice(-330),engine.api.события_нпс('гид')]));throw error}
   assert.equal(await page.evaluate(()=>rt.globals.точек),2);
   const events=await page.evaluate(()=>engine.api.события_нпс('гид').map(e=>e.тип));
   assert.deepEqual(events,['состояние','услышал','состояние','точка','точка','прибыл','состояние']);
  }
  await play(p);
  const game=await b.newPage();game.on('pageerror',e=>errors.push(e.message));
  await game.route('https://liter.invalid/**',r=>r.fulfill({contentType:'text/html',body:html}));
  await game.goto('https://liter.invalid/');await game.locator('#gameStart').click();
  await game.waitForFunction(()=>running);await play(game);
  assert.deepEqual(errors,[]);console.log('Navigation: sight, hearing, events, FSM, route blockage, crowd, replanning, patrol and Studio + HTML game PASS');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
