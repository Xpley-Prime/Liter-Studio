const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

(async () => {
  let browser;
  for (const channel of ['msedge', 'chrome']) {
    try { browser = await chromium.launch({channel, args:['--disable-webgl']}); break; }
    catch (error) { if (channel === 'chrome') throw error; }
  }
  try {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    await page.waitForFunction(() => typeof engine !== 'undefined' && engine);
    const source = fs.readFileSync(path.resolve(__dirname,'../EXAMPLES/CONTINUOUS_COLLISION.ter'),'utf8').replace(/^\uFEFF/,'');
    const results = await page.evaluate(source => {
      const a = engine.api;
      function simulate({enabled=true, angle=0, round=false, miss=false, second=false, index=true, vertical=false}) {
        engine.reset();
        const runtime=Liter.runtime(a);
        runtime.start(Liter.compile(source));
        const ball=a.объект('шарик'), wall=a.объект('стенка'), v=a.скорость_тела(ball);
        a.пространственный_индекс(index);
        a.непрерывная_коллизия(ball,enabled);
        v.гравитация=0;
        wall.поворот=angle;
        if(round){a.размер(wall,1,3,1);a.коллайдер(wall,'сфера')}
        if(miss)ball.з=5;
        if(second)a.стена('левая',-4.2,2,0,.08,4,4,'белый');
        if(vertical){ball.х=0;ball.у=7;v.х=0;v.у=-960;}
        engine.update(1/120);
        runtime.dispose();
        return [ball.х,ball.у,ball.з,v.х,v.у,v.з];
      }
      return [simulate({enabled:false}),simulate({}),simulate({angle:45}),simulate({round:true}),
              simulate({miss:true}),simulate({index:false}),simulate({vertical:true}),simulate({second:true})];
    },source);
    const [old,wall,angled,round,miss,full,vertical] = results;
    assert.equal(old[0],4);
    assert.ok(Math.abs(wall[0]+4.28)<1e-6);
    assert.equal(wall[3],-960);
    assert.ok(Math.abs(angled[3])<1e-7 && Math.abs(angled[5])>959);
    assert.ok(Math.abs(round[3]+960)<1e-8);
    assert.equal(results[7][3],960);
    assert.equal(miss[0],4);
    assert.deepEqual(full,wall);
    assert.equal(vertical[4],960);
    const pairSource=fs.readFileSync(path.resolve(__dirname,'../EXAMPLES/BODY_CONTACTS.ter'),'utf8').replace(/^\uFEFF/,'');
    const pairs=await page.evaluate(source=>{
      const a=engine.api;
      return [['шар','шар'],['шар','коробка'],['коробка','шар'],['коробка','коробка']].map(([one,two])=>{
        engine.reset();
        const rt=Liter.runtime(a);
        rt.start(Liter.compile(source));
        a.контакты_тела('левый',one);a.контакты_тела('правый',two);
        for(let i=0;i<120;i++)engine.update(1/120);
        rt.dispose();
        return [a.скорость_тела('левый').х,a.скорость_тела('правый').х];
      });
    },pairSource);
    for(const [v1,v2] of pairs){assert.ok(Math.abs(v1+3.5)<1e-8);assert.ok(Math.abs(v2-1.5)<1e-8)}
    console.log('PASS: four sphere/box shape orders give analytic elastic velocities for unequal masses.');
    const fastSource=fs.readFileSync(path.resolve(__dirname,'../EXAMPLES/FAST_BODY_CONTACTS.ter'),'utf8');
    const sweeps=await page.evaluate(source=>{
      const a=engine.api;
      function runCase(first,second,mode){
        engine.reset();
        const rt=Liter.runtime(a);rt.start(Liter.compile(source));
        const left=a.объект('левый'),right=a.объект('правый');
        a.контакты_тела(left,first);a.контакты_тела(right,second);
        if(mode==='off')a.непрерывная_коллизия(right,false);
        if(mode==='corner'){right.з=.9;right.у+=.9}
        if(mode==='layers'){a.слой(left,'a');a.слой(right,'b');a.слои_сталкиваются('a','b',false)}
        if(mode==='wall')a.стена('стена',-.8,2,0,.1,3,3,'белый');
        engine.update(1/120);
        rt.dispose();
        return [left.х,right.х,a.скорость_тела(left).х,a.скорость_тела(right).х];
      }
      return {pairs:['шар','коробка'].flatMap(a=>['шар','коробка'].map(b=>runCase(a,b))),off:runCase('шар','шар','off'),corner:runCase('шар','коробка','corner'),layers:runCase('шар','шар','layers'),wall:runCase('шар','шар','wall')};
    },fastSource);
    for(const pair of sweeps.pairs)for(const [i,value] of [-4.5,3.5,-840,360].entries())assert.ok(Math.abs(pair[i]-value)<1e-7,JSON.stringify(pair));
    for(const miss of [sweeps.off,sweeps.corner,sweeps.layers])assert.deepEqual(miss,[6,0,960,-240]);
    assert.ok(sweeps.wall[0]<-.8 && sweeps.wall[2]===-960);
    console.log('PASS: swept moving pairs, four shape orders, time of impact, remaining motion, rounded corner miss, disabled modes and earlier wall.');
    const filtered=await page.evaluate(source=>{
      engine.reset();
      const a=engine.api,rt=Liter.runtime(a);
      rt.start(Liter.compile(source));
      a.слой('левый','один');a.слой('правый','два');a.слои_сталкиваются('один','два',false);
      for(let i=0;i<120;i++)engine.update(1/120);
      rt.dispose();
      return [a.скорость_тела('левый').х,a.скорость_тела('правый').х];
    },pairSource);
    assert.deepEqual(filtered,[4,-1]);
    const springSource=fs.readFileSync(path.resolve(__dirname,'../EXAMPLES/SPRING.ter'),'utf8');
    const spring=await page.evaluate(source=>{
      engine.reset();
      const a=engine.api, rt=Liter.runtime(a);
      rt.start(Liter.compile(source));
      const weight=a.объект('груз');
      for(let i=0;i<40;i++)engine.update(1/120);
      const lifted=weight.у;
      a.удали('опора');
      const removed=a.удали_пружину(rt.globals.связь);
      rt.dispose();
      engine.reset();
      a.шаг_физики(.01);
      const first=a.шар('first',0,0,0,.1),second=a.шар('second',3,0,0,.1);
      const va=a.физика(first,2),vb=a.физика(second,4);
      va.гравитация=vb.гравитация=0;
      const id=a.пружина(first,second,1,10,0);
      engine.update(.01);
      return {lifted,removed,va:va.х,vb:vb.х,detached:a.удали_пружину(id),twice:a.удали_пружину(id)};
    },springSource);
    assert.ok(spring.lifted>3.4);
    assert.deepEqual([spring.removed,spring.detached,spring.twice],[false,true,false]);
    assert.deepEqual([spring.va,spring.vb],[.1,-.05]);
    console.log('PASS: spring lifts weight, applies equal opposite impulses and releases both anchors.');
    console.log('PASS: legacy tunnelling reproduced; swept collision matches expected rebound, rotation, round collider, vertical hit, miss and full search.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
