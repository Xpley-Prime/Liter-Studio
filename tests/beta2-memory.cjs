'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const full=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');
const start=full.indexOf('const Liter=(()=>{'),end=full.indexOf("if(typeof module!=='undefined')module.exports=Liter;",start);
const bundles={node:require('../language/index.cjs'),standalone:new Function(full.slice(start,end)+';return Liter;')()};
for(const [target,L] of Object.entries(bundles)){
 const run=(source,options={},bindings={})=>{
  const r=L.runtime({текст:n=>'а'.repeat(n),добавь:(a,v)=>a.push(v),...bindings},{filename:'память.ter',scriptMemoryBytes:8192,...options});
  r.start(L.compile(source,'память.ter'));return r;
 };
 test(target+': aliases and cycles count once, discarded data is reclaimed',()=>{
  const r=run('x=[текст(2300)]\nдобавь(x,x)\ny=x\nz=x\nповтори 450\n t=текст(700)\nконец\nпри "e"\n x=пусто\n y=пусто\n z=пусто\nконец');
  assert.equal(r.globals.x[1],r.globals.x);
  const a=r.memoryUsage();assert.ok(a.bytes>=6000&&a.bytes<7000);assert.ok(a.collections>1);
  r.event('e');assert.ok(r.memoryUsage().bytes<1900);
 });
 test(target+': preflight prevents a partial multi-write, append and sparse extension',()=>{
  for(const debug of [false,()=>false]){
   for(const action of ['x,y=7,текст(2600)','добавь(z,текст(2600))','z[9001]=2','z[0]=текст(5000)']){
    const r=run('x=1\ny=2\nz=[текст(2000)]\nпри "e"\n '+action+'\nконец\nпри "clear"\n z=[]\nконец',{debug});
    assert.throws(()=>r.event('e'),e=>/лимит памяти/.test(e.message)&&e.message.includes('5'));
    assert.equal(r.globals.x,1);assert.equal(r.globals.y,2);
    assert.equal(r.globals.z.length,1);assert.equal(r.globals.z[0].length,2000);
    r.event('clear');assert.ok(r.memoryUsage().bytes<1000);
   }
  }
 });
 test(target+': module scopes, closure, private fields and sleeping tasks retain data',()=>{
  const check=r=>{
   assert.ok(r.memoryUsage().bytes>4000);
   assert.throws(()=>r.event('e'),/лимит памяти/);
   assert.equal(r.globals.extra,undefined);
   r.dispose();return r;
  };
  const action='\nпри "e"\n глобально extra=текст(2400)\nконец';
  check(run('импорт "a.ter" как мод'+action,{modules:{'a.ter':'секрет=текст(2000)\nэкспорт число x=1'}}));
  check(run('функция создать()\n локально s=текст(2000)\n функция взять()\n  верни s\n конец\n верни взять\nконец\nf=создать()'+action));
  check(run('класс Ящик\n закрытый тайник=текст(2000)\nконец\nящик=Ящик()'+action));
  const r=check(run('асинхронная функция работа()\n локально s=текст(2000)\n ждать(30)\nконец\nt=работа()'+action));
  assert.equal(r.pending,0);assert.ok(r.memoryUsage().bytes<2000);
 });
 test(target+': traversal ignores host getters, protects mapped output, isolated budgets',()=>{
  let reads=0;
  const r=run('o=источник()\na=1',{}, {источник:()=>({get value(){reads++;throw Error('getter')}})});
  r.memoryUsage();assert.equal(reads,0);
  assert.throws(()=>run('функция f(x,i)\n верни текст(1200)\nконец\nv=отобрази([1,2,3,4],f)'),/лимит памяти/);
  assert.equal(run('v=текст(3000)').globals.v.length,3000);
  assert.throws(()=>L.runtime({},{scriptMemoryBytes:Infinity}),/Лимит данных/);
 });
}
