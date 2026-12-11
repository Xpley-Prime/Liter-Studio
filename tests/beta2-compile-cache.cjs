'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8'),a=html.indexOf('const Liter=(()=>{'),b=html.indexOf("if(typeof module!=='undefined')module.exports=Liter;",a),L=new Function(html.slice(a,b)+';return Liter;')();
test('bounded compilation cache returns isolated trees, preserves locations and changed files',()=>{
 const src='x=1\nфункция f()\n верни 2\nконец\nx=f()',one=L.compile(src,'a.ter'),two=L.compile(src,'a.ter');assert.deepEqual(one,two);assert.notEqual(one,two);assert.notEqual(one[1].b,two[1].b);
 one[1].b[0].a[1]=99;let rt=L.runtime();rt.start(L.compile(src,'a.ter'));assert.equal(rt.globals.x,2);
 let other=L.compile(src,'b.ter');assert.equal(other[0].file,'b.ter');assert.equal(two[0].file,'a.ter');
 assert.ok(L.compilationStats().hits>=2);for(let i=0;i<45;i++)L.compile('x='+i,'file'+i+'.ter');let st=L.compilationStats();assert.ok(st.entries<=32&&st.sourceChars<=524288);
 assert.throws(()=>L.compile('x = (','bad.ter'),e=>e.file==='bad.ter'&&e.kind35==='компиляция');
});
test('cached trees are not mutated by other runtimes or hot reload',()=>{
 const src='x=0\nфункция f()\n верни 1\nконец\nкадр\n x+=f()\nконец',first=L.runtime(),second=L.runtime();
 first.start(L.compile(src,'main.ter'));second.start(L.compile(src,'main.ter'));
 assert.ok(first.hotReload(L.compile(src.replace('верни 1','верни 5'),'main.ter')).ok);
 first.frame(.016);second.frame(.016);assert.equal(first.globals.x,5);assert.equal(second.globals.x,1);
 const third=L.runtime();third.start(L.compile(src,'main.ter'));third.frame(.016);assert.equal(third.globals.x,1);
});
