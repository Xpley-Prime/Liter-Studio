'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl','--mute-audio']});
 try{
  const p=await b.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||'index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const state=await p.evaluate(()=>{
   load('меню(да)','pool.ter');run();cancelAnimationFrame(raf);
   const a=engine.api;
   const source=a.куб('source',0,0,6);a.пул_создай('unit',source,1);a.удали(source);
   a.пространственный_индекс(true,2);a.камера(0,0,0,0,0);
   const target=a.куб('target',5,0,0);
   const old=a.пул_возьми('unit'),id=old.имя,base=a.компоненты(old);
   a.физика(old);a.нпс(old);a.следуй(old,target);a.боец(old);a.боец(target);a.враг(old,target);
   a.тег(old,'old');a.компонент(old,'extra',{health:1});old.data=[1,2];
   const before=a.компоненты(old);
   a.пул_верни('unit',old);
   const fresh=a.пул_возьми('unit'),after=a.компоненты(fresh);
   const events=engine.pressed.has('уничтожение:'+id)&&engine.pressed.has('создание:'+fresh.имя)&&
    !engine.pressed.has('уничтожение:'+fresh.имя);
   const stale=Reflect.set(old,'х',77);
   const clean=!fresh.твердый&&fresh.х===0&&!fresh.data&&a.теги(fresh).length===0&&id!==fresh.имя;
   a.твердый(fresh,true);const ray=()=>a.луч(15)===fresh.имя;
   const hits=[ray()];fresh.х=40;hits.push(ray());fresh.ширина=82;hits.push(ray());
   fresh.ширина=1;fresh.х=0;fresh.з=80;hits.push(ray());fresh.з=6;hits.push(ray());
   const copy=a.копия(fresh,'copy');a.удали(copy);
   a.удали(fresh);a.удали(target);engine.pressed.clear();
   const timings={plain:[],pool:[]},accessors={plain:0,pool:0};
   const sample=(type,count)=>{
    const pooled=type==='pool';
    const start=performance.now();
    for(let i=0;i<count;i++){
     const item=pooled?a.пул_возьми('unit',i,0,6):a.куб('plain'+i,i,0,6);
     item.у=1;
     if(pooled)a.пул_верни('unit',item);else a.удали(item);
     if((i&63)===63)engine.pressed.clear()
    }
    const dt=performance.now()-start;engine.pressed.clear();return dt
   };
   for(const type of ['plain','pool']){
    sample(type,500);
    const define=Object.defineProperty;
    try{
     Object.defineProperty=(o,k,d)=>{
      if(d.get&&d.set&&['х','з','ширина','высота','глубина','тип'].includes(k))accessors[type]++;
      return define(o,k,d)
     };
     sample(type,1000)
    }finally{Object.defineProperty=define}
   }
   for(let i=0;i<12;i++){
    for(const type of i%2?['pool','plain']:['plain','pool'])timings[type].push(+sample(type,512).toFixed(2))
   }
   const median=x=>x.sort((a,b)=>a-b)[6];
   return {before,base,after,clean,stale,events,hits,accessors,ms512:[median(timings.plain),median(timings.pool)],objects:engine.metrics().объекты}
  });
  console.log(JSON.stringify(state));
  assert.deepEqual(errors,[]);assert.ok(state.before.length>state.base.length);
  assert.deepEqual(state.after,state.base);assert.ok(state.clean&&!state.stale&&state.events);
  assert.deepEqual(state.hits,[true,false,true,false,true]);assert.equal(state.objects,0);
  assert.deepEqual(state.accessors,{plain:6000,pool:0});
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
