'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
const {World,ChunkStream}=require('../engine/voxel-world.cjs');
function check(){
 const w=new World({chunkSize:8,maxChunks:32}),s=w.stream=new ChunkStream(w);
 const list=Array.from({length:32},(_,i)=>[i-16,0,0]),start=[.5,1,1],reverse=[-127,1,1],runs=[512,1];
 s.plan(list);
 const first=s.next(start);assert.deepEqual(first.координаты,[0,0,0]);
 assert.throws(()=>s.submit(first.номер,[511,1]),/RLE/);
 assert.throws(()=>s.plan([[1,0,0],[1,0,0]]),/повтор/);
 assert.ok(s.submit(first.номер,runs));assert.equal(w.chunks.size,0);
 const old=s.next(start);s.plan([]);s.plan(list);
 assert.equal(s.submit(old.номер,runs),false);
 assert.equal(s.submit(first.номер,runs),false);
 for(let i=0;i<8;i++)assert.ok(s.next(start));
 assert.equal(s.next(start),null);
 const nearest=s.next(reverse);assert.deepEqual(nearest.координаты,[-16,0,0]);
 assert.ok(s.submit(nearest.номер,runs));
 s.step(reverse,1);assert.equal(w.get(-128,0,0),1);
 s.plan([]);s.plan([[1,0,0],[2,0,0]],1);
 const a=s.next(start),b=s.next(start);
 s.submit(b.номер,runs);s.submit(a.номер,runs);s.step(start,1);
 assert.equal(w.get(8,0,0),1);assert.equal(w.get(16,0,0),0);
 w.set(16,1,0,1);s.step(start,1);assert.equal(w.get(16,0,0),0);
 assert.equal(w.get(16,1,0),1);
 const plan=[[0,0,0],[-1,0,0]];
 for(let i=0;i<100;i++){
  const c=plan[i%2];
  s.plan([c]);const req=s.next(start);assert.ok(req);
  assert.ok(s.submit(req.номер,runs));
  s.plan([plan[1-i%2]]);s.step(start,1);
  assert.equal(w.get(c[0]*8,0,0),0);
 }
 assert.equal(s.stats(null).выданы,0);
 const req=s.next(start);
 w.unload(...req.координаты);
 assert.equal(s.submit(req.номер,runs),false);
 const empty=s.next(start);
 assert.ok(s.submit(empty.номер,[512,0]));s.step(start,1);
 assert.equal(s.next(start),null);
 const small=new World({chunkSize:8,maxChunks:1}),stream=small.stream=new ChunkStream(small);
 small.set(0,0,0,1);stream.plan([[2,0,0]]);
 const job=stream.next(start);stream.submit(job.номер,runs);stream.step(start,1);
 assert.match(stream.stats(null).ошибка,/Освободите/);assert.equal(small.get(0,0,0),1);
 small.unload(0,0,0);stream.step(start,1);
 assert.equal(small.get(16,0,0),1);assert.equal(stream.stats(null).ошибка,'');
}
async function exercise(page){
 await page.waitForFunction(()=>!running||rt.globals.сводка?.применено===12,null,{timeout:12000});
 const state=()=>page.evaluate(()=>running?[rt.globals.смещение,engine.api.статистика_блоков('мост').ячейки,engine.count]:$('log').innerText);
 assert.deepEqual(await state(),[0,768,12]);
 await page.focus('#scene');await page.keyboard.press('e');
 await page.waitForFunction(()=>!running||rt.globals.сводка?.применено===24,null,{timeout:12000});
 assert.deepEqual(await state(),[1,768,12]);
}
(async()=>{
 check();
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-chunks-'));
 const browser=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 try{
  const p=await browser.newPage({viewport:{width:1250,height:840}});
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(s=>{load(s,'мост.ter');run()},await fs.readFile('EXAMPLES/CHUNK_BRIDGE.ter','utf8'));
  await exercise(p);
  const html=await p.evaluate(()=>gameHTML());
  const file=path.join(tmp,'bridge.html');await fs.writeFile(file,html);
  const guarded=await p.evaluate(()=>{
   stop();const a=engine.api;
   a.блочный_мир('м',1,8);a.поставь_блок('м',0,7,0,1);
   a.игрок(.5,9.6,.5);a.план_чанков('м',[]);
   const first=a.поток_чанков('м').выгружаемые;
   let blocked=false;
   try{a.выгрузи_чанк('м',0,0,0)}catch(e){blocked=e.message.includes('игрока')}
   a.камера(12,9.6,.5);
   return [first,blocked,a.поток_чанков('м').выгружаемые,a.выгрузи_чанк('м',0,0,0)?.coord];
  });
  assert.deepEqual(guarded,[[],true,[[0,0,0]],[0,0,0]]);
  await p.goto(pathToFileURL(file).href);await p.click('#gameStart');await exercise(p);
  console.log('T10/T12 PASS: 100 reversals, priority, cancellation, stale reply, protected ground, Studio + HTML E transition');
 }finally{await browser.close();await fs.rm(tmp,{recursive:true,force:true,maxRetries:4})}
})().catch(err=>{console.error(err);process.exitCode=1});
