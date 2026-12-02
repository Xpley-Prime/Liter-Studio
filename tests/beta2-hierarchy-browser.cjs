const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 let b;try{b=await chromium.launch({channel:'msedge',args:['--disable-webgl']})}catch{b=await chromium.launch({channel:'chrome',args:['--disable-webgl']})}
 try{
  const p=await b.newPage();await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof engine!=='undefined'&&engine);
  const source=fs.readFileSync('EXAMPLES/TRANSFORM_ARM.ter','utf8').replace(/^\uFEFF/,'');
  const r=await p.evaluate(async src=>{
   engine.reset();const a=engine.api,rt=Liter.runtime(a);rt.start(Liter.compile(src));
   engine.keys.add('w');for(let i=0;i<120;i++){rt.frame(1/120);engine.update(1/120)}
   const grip=a.объект('захват'),arm=[grip.х,grip.у,grip.крен];rt.dispose();
   engine.reset();
   const pa=a.куб('root',1,2,3,2,3,4),ch=a.куб('ch',0,0,0,1,1,1);
   a.вращай(pa,90,0,90);
   a.смени_родителя(ch,pa,false);a.локальная_позиция(ch,0,1,0);a.локальный_масштаб(ch,.5,2,1);a.локальный_поворот(ch,0,90,0);
   const pose=o=>[o.х,o.у,o.з,o.ширина,o.высота,o.глубина,...a.локальная_ось(o,'х'),...a.локальная_ось(o,'у'),...a.локальная_ось(o,'з')];
   const first=pose(ch);
   const other=a.куб('other',-8,3,9,.8,2,5);a.вращай(other,31,17,-51);
   a.смени_родителя(ch,other,true);const kept=pose(ch);
   let cycle=false;try{a.смени_родителя(other,ch)}catch{cycle=true}
   const group=a.группа_объектов('group',[ch,other]);
   a.компонент(ch,'хват',{тип:'зажим'});
   const shallow=a.дочерние_компоненты(group,'хват',false),deep=a.дочерние_компоненты(group,'хват');
   if(shallow.length||deep.length!==1||deep[0].объект!==ch)throw Error('Component traversal mismatch');
   a.шаблон('узел',group);const replica=a.создать_из_шаблона('узел',group.х,group.у,group.з,'копия');
   const cloned=a.дочерние_компоненты(replica,'хват')[0];
   if(cloned.данные.тип!=='зажим'||cloned.объект===ch)throw Error('Prefab component copy mismatch');
   const clonedWorld=pose(cloned.объект);
   const groupKept=pose(ch);a.двигай(group,2,0,-5);engine.render();const moved=pose(ch);
   const held=a.локальный_поворот(ch);held[0]+=99;
   const copySafe=held[0]!==a.локальный_поворот(ch)[0];
   a.смени_родителя(ch,null);a.удали(group);const survived=a.есть('ch')&&!a.есть('other');
   const data=await decodeAsset('arm.obj','model','v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3');
   data.rig={bones:[{name:'root',parent:-1,p:[0,0,0]},{name:'hand',parent:0,p:[.5,0,0]}],
    clips:{turn:[{b:0,t:0,a:[0,0,0]},{b:0,t:1,a:[0,0,90]}]}};
   LiterAssets.set('arm.obj',data);
   const body=a.модель('actor','arm.obj',0,0,0,2,'белый'),item=a.куб('item',0,0,0,1,1,1);
   a.к_кости(item,body,'hand');const bind=pose(item);
   a.анимация_костей(body,'turn',false);for(let i=0;i<121;i++)engine.update(1/120);engine.render();
   const animated=pose(item);
   a.стоп_костей(body);engine.render();const restored=pose(item);
   return {arm,first,clonedWorld,kept,groupKept,moved,cycle,copySafe,survived,bind,animated,restored};
  },source);
  const near=(a,b)=>{assert.equal(a.length,b.length);a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-6,JSON.stringify({a,b,i})))};
  near(r.arm,[-1.6*Math.SQRT1_2,2+1.6*Math.SQRT1_2,45]);
  near(r.first,[-2,2,3,1,6,4,0,-1,0,-1,0,0,0,0,-1]);near(r.first,r.kept);near(r.first,r.clonedWorld);near(r.kept,r.groupKept);
  near(r.moved,r.first.map((v,i)=>v+(i===0?2:i===2?-5:0)));assert.ok(r.cycle&&r.copySafe&&r.survived);
  near(r.bind.slice(0,3),[1,0,0]);near(r.animated.slice(0,3),[0,1,0]);near(r.animated.slice(6,9),[0,1,0]);near(r.restored,r.bind);
  console.log('PASS: articulated Liter game, rotated/nonuniform ancestors, world-preserving reparent, cycle, nested group, detach/delete, two-bone animation and bind restoration');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
