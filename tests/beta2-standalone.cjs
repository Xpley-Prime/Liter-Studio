'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),crypto=require('node:crypto'),{SourceMap}=require('node:module');
const {LiterGrid22,LiterSpatial18,LiterPhysicsClock23}=require('../studio/spatial.js');
test('the scene grid, OBB and fixed clock load without a DOM or renderer',()=>{
 const o={х:1,у:2,з:3,ширина:2,высота:2,глубина:2,поворот:90};
 const grid=new LiterGrid22(2);grid.track(o);
 assert.deepEqual(grid.query(0,2,2,4),[o]);
 o.х=11;assert.deepEqual(grid.query(0,2,2,4),[]);
 const box=LiterSpatial18.obb(o,{data:[-.5,-.5,-.5,0,0,0,0,0,.5,.5,.5,0,0,0,0,0]});
 assert.deepEqual(box.center,[11,2,3]);assert.deepEqual(box.half,[1,1,1]);
 assert.equal(LiterSpatial18.overlap(box,{...box,center:[5,2,3]}),false);
 const clock=new LiterPhysicsClock23();clock.configure(1/60,8);
 assert.ok(clock.step>0);
});
test('all mapped Studio lines match the source modules on disk',()=>{
 const read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
 const report=require('../verification/studio-lines.json'),html=read('index.html');
 const map=new SourceMap(JSON.parse(read('verification/studio.js.map')));
 assert.equal(crypto.createHash('sha256').update(html).digest('hex'),report.sha256LF);
 const out=html.split('\n'),files=new Set();
 for(const segment of report.segments){
  const {source,start,end,original,column}=segment;
  files.add(source);
  const input=read(source).replaceAll('__LITER_BUILD__',report.version).split('\n');
  for(let i=start;i<=end;i++){
   const col=i===start?column:0,expected=original+i-start-1;
   const entry=map.findEntry(i-1,col);
   assert.ok(entry.originalSource.endsWith(source),source);
   assert.equal(entry.originalLine,expected,source);
   assert.equal(out[i-1].slice(col),input[expected],source+' line '+i);
  }
 }
 assert.equal(files.size,16);
});
