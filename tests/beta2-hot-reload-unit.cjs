const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8'),start=html.indexOf('const Liter=(()=>{'),end=html.indexOf("if(typeof module!=='undefined')module.exports=Liter;",start),Liter=new Function(html.slice(start,end)+';return Liter;')();
const old='x=0\nрез=0\nкадры=0\nфункция шаг(число n): число\n    верни n+1\nконец\nссылка=шаг\nпри "двигай"\n    x+=ссылка(2)\nконец\nпри "долго"\n    ждать(0.2)\n    рез=1\nконец\nкадр\n    кадры+=1\nконец';
test('live body update retains function identity, globals, future events/frames and old suspended tasks',()=>{
 const r=Liter.runtime();r.start(Liter.compile(old));const f=r.globals.шаг,ref=r.globals.ссылка;r.event('двигай');r.event('долго');assert.equal(r.globals.x,3);assert.equal(r.pending,1);
 const next=old.replace('n+1','n+5').replace('x+=ссылка(2)','x+=ссылка(3)').replace('рез=1','рез=2').replace('кадры+=1','кадры+=2'),result=r.hotReload(Liter.compile(next));assert.equal(result.ok,true);assert.deepEqual([result.functions,result.events,result.frames,result.activeTasks],[1,2,1,1]);assert.equal(r.globals.шаг,f);assert.equal(r.globals.ссылка,ref);assert.equal(f(2),7);
 r.event('двигай');assert.equal(r.globals.x,11);r.frame(.3);assert.equal(r.globals.рез,1);assert.equal(r.globals.кадры,2);r.event('долго');r.frame(.3);assert.equal(r.globals.рез,2);assert.equal(r.globals.кадры,4);
 const again=next.replace('n+5','n+6');assert.equal(r.hotReload(Liter.compile(again)).ok,true);assert.equal(ref(2),8)
});
test('incompatible initialization/signature/handler/module changes decline without any partial mutation',()=>{
 const modules=new Map([['module.ter','функция x()\n верни 1\nконец']]),r=Liter.runtime({}, {modules});r.start(Liter.compile(old));let f=r.globals.шаг;
 for(let src of [old.replace('x=0','x=99').replace('n+1','n+9'),old.replace('число n','строка n'),old.replace('при "двигай"','при "новый"'),old+'\nпиши 7']){let result=r.hotReload(Liter.compile(src));assert.equal(result.ok,false);assert.equal(result.requiresRestart,true);assert.equal(f(2),3)}
 assert.equal(r.hotReload(Liter.compile(old.replace('n+1','n+9')),{modules:new Map([['module.ter','changed']])}).ok,false);assert.equal(f(2),3);
 assert.throws(()=>Liter.compile(old.replace('верни n+1','верни (')));assert.equal(f(2),3);r.event('двигай');assert.equal(r.globals.x,3)
});

