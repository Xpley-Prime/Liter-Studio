'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
const fixture=JSON.parse(fs.readFileSync('EXAMPLES/SERVO_RIG.terproj','utf8'));
fixture.code='камера(0,5,-12,0,-12)';
(async()=>{
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl','--mute-audio']});
 try{
  const files=process.argv.slice(2);
  for(const file of files.length?files:['index.html']){
   const p=await b.newPage({viewport:{width:1250,height:840}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(path.resolve(file)).href);
   await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
   await p.evaluate(async data=>{await restoreProject(data);workspaceEnd12()},fixture);
   for(const count of [10,50,100]){
    for(let trial=0;trial<3;trial++){
     const out=await p.evaluate(({count,trial})=>{
      run();cancelAnimationFrame(raf);
      const a=engine.api,list=[];
      a.бюджет_маршрутов(4,100,.3,.5);
      a.отсечение_камеры(true);
      for(let i=0;i<count;i++){
       const x=2*(i%10)-9,z=6*Math.floor(i/10);
       const o=a.модель('р'+i,'сервопривод.obj',x,0,z,.65,'#75d5ad');
       a.состояние_аниматора(o,'ждёт','ходьба',true,1);
       a.состояние_аниматора(o,'спешит','бег',true,1);
       a.запусти_состояние(o,'ждёт');
       a.нпс(o,3);a.область_нпс(o,[[x-.9,z-.6,x+.9,z+4]],.5,true);
       a.иди_к(o,x,z+3);list.push({o,x,z});
      }
      const rows=[],sight=[],check=[],pose=[];
      for(let i=0;i<96;i++){
       if(i===24){a.камера(0,5,-12,180,0);for(let {o} of list)a.запусти_состояние(o,'спешит')}
       if(i===62)a.камера(0,5,-12,0,-12);
       const t=performance.now();engine.update(.05);
       const mid=performance.now();engine.render();const end=performance.now();
       const m=engine.metrics();
       rows.push([mid-t,end-t,m.маршруты.ожидают,m.маршруты.пересчитано]);
       if(i===22||i===52||i===85){
        sight.push(m.видимые);pose.push(a.поза_кости(list[0].o,'плечо').поворот[2]);
        check.push(list.filter(({o})=>a.текущее_состояние(o)===(i<24?'ждёт':'спешит')).length);
       }
      }
      const arrived=list.filter(({o,z})=>o.з>z+2.55).length;
      for(let {o,x,z} of list){a.иди_к(o,x,z);a.удали(o)}
      engine.update(.05);engine.render();
      const left=[engine.count,engine.metrics().маршруты.ожидают,rt.pending];
      const obj={build:ENGINE_VERSION53,count,trial,arrived,sight,pose,check,left,rows};stop();return obj;
     },{count,trial});
     if(files.length)console.log(JSON.stringify(out));
     else if(trial===2)console.log('T16',count,'NPC x 3: arrived',out.arrived,'visible',out.sight,'pending at end',out.left);
     assert.equal(out.arrived,count);assert.deepEqual(out.left,[0,0,0]);
     assert.ok(out.sight[0]>0&&out.sight[1]===0&&out.sight[2]>0);
     assert.deepEqual(out.check,[count,count,count]);assert.ok(out.pose.every(Number.isFinite));
     assert.ok(Math.abs(out.pose[0])<.01&&Math.abs(out.pose[1]-90)<.01&&Math.abs(out.pose[2]-90)<.01);
     assert.ok(out.rows.every(r=>r[3]<=4));assert.equal(out.rows.at(-1)[2],0);
    }
   }
   assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
