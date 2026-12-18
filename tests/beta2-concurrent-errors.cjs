'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
const scene=[
 'ящик=куб("secretName",0,1,1,1,1,1,"синий")',
 'удали(ящик)',
 'асинхронная функция работа()',
 ' ждать(0.01)',
 ' выбросить("secretJob")',
 'конец',
 'запрос=работа()',
 'при начало',
 ' ждать(0.01)',
 ' x=ящик.х',
 'конец',
 'при начало',
 ' ждать(0.01)',
 ' выбросить("secretEvent")',
 'конец',
 'вторая=работа()',
 'при начало',
 ' попробуй',
 '  знач=ожидай(работа())',
 ' поймай e',
 '  перехват=1',
 ' конец',
 'конец',
 'жив=0',
 'кадр',' жив+=1','конец'
].join('\n');
(async()=>{
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl','--mute-audio']});
 try{
  const p=await b.newPage({viewport:{width:1360,height:840}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(s=>{load(s,'lifetime.ter');run()},scene);
  await p.waitForFunction(()=>!running||rt.globals.жив>5,null,{timeout:5000});
  const result=await p.evaluate(()=>({running,text:$('log').innerText,reports:readFaults101()}));
  assert.equal(result.running,true,result.text);
  assert.match(result.text,/secretEvent/);assert.match(result.text,/Ошибка задачи .*secretJob/);assert.match(result.text,/удалён/);
  const rows=result.reports.map(r=>[r.scope,r.kind,r.line]);
  console.log('T03 concurrent faults',rows);
  assert.deepEqual(rows.sort(),[['event','invalid-reference',10],['event','script',14],['task','script',5]]);
  assert.ok(result.reports.find(r=>r.scope==='task').stack.some(f=>f.name==='работа'));
  assert.doesNotMatch(JSON.stringify(result.reports),/secretName|secretEvent|secretJob/);
  await p.click('#stop');
  await p.evaluate(()=>{load('жив=42','recovery.ter');run()});
  await p.waitForFunction(()=>running&&rt.globals.жив===42);
  await p.click('#stop');
  assert.deepEqual(errors,[]);
  console.log('T03 Stop and replay PASS');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
