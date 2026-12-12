const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs');
const script='# Экспедиция: пройти дорогу через каменное укрытие, осмотреть русло и холмы.\nигрок(0,1.6,-3,4)\nфон("#202c3e")\nсвет(1)\nстена("устой левый",-1.85,1.25,8,0.8,2.5,3,"#8a8279")\nстена("устой правый",1.85,1.25,8,0.8,2.5,3,"#8a8279")\nстена("свод",0,2.65,8,4.5,.5,3,"#8a8279")\n';
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-terrain-')),browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});let gpu,app;
 try{
  let p;if(process.argv.includes('--desktop')){
   const installed=process.env.LITER_TEST_INSTALLED_EXE;app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--user-data-dir='+path.join(temp,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
   p=await app.firstWindow();await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1500,930));
  }else{p=await browser.newPage({viewport:{width:1500,height:930}});await p.goto(pathToFileURL(path.resolve('index.html')).href)}
  p.setDefaultTimeout(12000);const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(code=>load(code,'экспедиция.ter'),script);
  const grass=await p.evaluate(()=>{let c=document.createElement('canvas');c.width=c.height=8;let g=c.getContext('2d');g.fillStyle='#ffffff';g.fillRect(0,0,8,8);g.fillStyle='#007a20';g.fillRect(0,0,4,4);g.fillRect(4,4,4,4);return c.toDataURL().split(',')[1]});
  await p.locator('#assetFiles').setInputFiles({name:'трава.png',mimeType:'image/png',buffer:Buffer.from(grass,'base64')});await p.waitForFunction(()=>!workspaceBusy12&&LiterAssets.has('трава.png'));await p.evaluate(()=>activateWork11('Сцена'));
  const id=n=>p.locator('#'+n),click=n=>id(n).click(),field=n=>id('lvProps').getByLabel(n,{exact:true}),action=n=>id('lvProps').getByRole('button',{name:n,exact:true}).click();
  const edit=async(n,v)=>{let x=field(n);await x.fill(String(v));await x.press('Tab')};
  const row=n=>id('lvList').locator('[data-level-name="'+n+'"]').click();
  await id('lvType').selectOption('местность');await click('lvAdd');await edit('Имя','долина');
  await edit('Seed ландшафта',142);await edit('Амплитуда рельефа',3);await action('Генерировать высоты');
  const h0=await p.evaluate(()=>lv.find(o=>o.name==="долина").heights.slice());assert.ok(Math.max(...h0)-Math.min(...h0)>1);
  await click('lvUndo');await row('долина');assert.ok(await p.evaluate(()=>lv.find(o=>o.name==="долина").heights.every(v=>v===0)));await click('lvRedo');await row('долина');assert.deepEqual(await p.evaluate(()=>lv.find(o=>o.name==="долина").heights),h0);
  await field('Количество слоёв').selectOption('2');await edit('Цвет слоя 0','#269832');await edit('Цвет слоя 1','#ca9d45');await field('Текстура слоя 0').selectOption('трава.png');await edit('Повтор слоя 0',8);await action('Применить слои');
  const point=async(x,z)=>{const pos=await p.evaluate(([x,z])=>{const a=projectPoint(x,z),b=map.getBoundingClientRect();return {x:b.left+a[0]*b.width/map.width,y:b.top+a[1]*b.height/map.height}},[x,z]);await p.mouse.click(pos.x,pos.y)};
  await id('lvBrush').selectOption('1');await id('lvStrength49').fill('.8');await point(6,4);let raised=await p.evaluate(()=>lv.find(o=>o.name==="долина").heights[8*17+13]);assert.ok(raised>h0[8*17+13]+.4);
  await id('lvBrush').selectOption('3');await id('lvStrength49').fill('1');await point(6,4);let smooth=await p.evaluate(()=>lv.find(o=>o.name==="долина").heights[8*17+13]);assert.ok(smooth<raised);
  await id('lvBrush').selectOption('4');await id('lvLayer49').selectOption('1');await point(5,1);assert.ok(await p.evaluate(()=>Math.max(...lv.find(o=>o.name==="долина").splat49.weights.filter((_,i)=>i%2))>.9));
  // A road drawn on the plan, preserving exact center height and painting the road layer.
  await field('Вид маршрута').selectOption('road');
  await edit('Ширина маршрута',5);await edit('Уровень дороги / воды',0);await action('Рисовать маршрут на плане');await point(0,-3);await point(0,4);await point(0,11);
  assert.equal(await p.evaluate(()=>routeDraft49.points.length),3);await id('lvFalloff49').selectOption('жёсткий');await action('Применить маршрут');
  assert.ok(await p.evaluate(()=>lv.find(o=>o.name==="долина").heights.filter((_,i)=>i%17===8).slice(3,14).every(h=>Math.abs(h)<1e-9)));
  await field('Вид маршрута').selectOption('river');await edit('Ширина маршрута',4);await edit('Уровень дороги / воды',-.15);await edit('Глубина русла',1.2);
  await field('Точки маршрута (X,Z)').fill('[[-6,-2],[-6,4],[-6,10]]');await action('Применить маршрут');assert.equal(await p.evaluate(()=>lv.filter(x=>x.name.includes('_вода')).length),5);
  await edit('Количество растений',12);await edit('Ширина растения',.25);await edit('Высота растения',.7);await action('Расставить растения');
  await edit('LOD ближняя дистанция',10);await edit('LOD дальняя дистанция',20);await action('Применить LOD');
  await click('lvMode');assert.equal(await id('lv3D').isVisible(),true);assert.ok(await p.evaluate(()=>preview.api.есть('@растения:долина:11')));await click('lvMode');
  await click('lvApply');let saved=await p.evaluate(()=>pack());assert.ok(saved.code.includes('материалы_земли("долина"'));assert.ok(saved.code.includes('растительность_земли("долина"'));
  if(process.argv.includes('--write-example'))await fs.writeFile('EXAMPLES/TERRAIN_EXPEDITION.terproj',JSON.stringify(saved,null,2)+'\n');
  await p.evaluate(async q=>{await restoreProject(q);activateWork11('Сцена')},saved);await row('долина');assert.equal(await field('Количество растений').inputValue(),'12');assert.equal(await field('LOD дальняя дистанция').inputValue(),'20');await click('lvApply');
  const html=await p.evaluate(()=>gameHTML()),file=path.join(temp,'expedition.html');await fs.writeFile(file,html);
  const web=await browser.newPage({viewport:{width:1050,height:720}});web.on('pageerror',e=>errors.push(e.message));await web.goto(pathToFileURL(file).href);await web.locator('#gameStart').click();await web.waitForFunction(()=>engine.api.есть('долина'));
  const info=await web.evaluate(()=>{let a=engine.api,o=a.объект('долина'),p=a.объект('@растения:долина:0');return {road:a.высота_земли(o,0,4),river:a.высота_земли(o,-6,4),weights:a.веса_земли(o,0,4),plant:p.у-a.высота_земли(o,p.х,p.з)-p.высота/2,objects:engine.count}});
  assert.equal(info.road,0);assert.ok(Math.abs(info.river+1.35)<1e-6);assert.ok(info.weights[1]>.95);assert.ok(Math.abs(info.plant)<1e-7);assert.equal(info.objects,21);
  await web.keyboard.down('w');await web.waitForFunction(()=>engine.api.объект('игрок').з>9.7,{},{timeout:12000});await web.keyboard.up('w');
  const walked=await web.evaluate(()=>{let p=engine.api.объект('игрок');return {z:p.з,y:p.у}});assert.ok(Math.abs(walked.y-1.6)<.08);
  // Runtime API separately tests seam generation, exact collision/raycast, LOD and unload.
  async function isolated(page){
   return page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=640;c.height=480;let wrap=document.createElement('div'),hud=document.createElement('div');wrap.style.cssText="position:absolute;left:-2000px;width:640px;height:480px";c.style.cssText="width:640px;height:480px";wrap.append(c,hud);document.body.append(wrap);let e=makeEngine(c,hud,()=>{},{targetSize41:{width:640,height:480}}),a=e.api;
    let left=a.местность('a',-16,0,0,32,32,32,32,'#ffffff'),right=a.местность('b',16,0,0,32,32,32,32,'#ffffff');
    a.генерируй_рельеф(left,719,4,.13,4);a.генерируй_рельеф(right,719,4,.13,4);
    let seam=Math.max(...Array.from({length:33},(_,i)=>Math.abs(a.высота_вершины(left,32,i)-a.высота_вершины(right,0,i))));
    let h=a.высота_земли(right,16,0);a.кисть_ландшафта(right,16,0,'поднять',2,1);let changed=a.высота_земли(right,16,0)-h;
    a.удали(left);a.лод_земли(right,6,16);a.камера(16,12,-15,0,-25);e.render();let near=e.metrics().треугольники;
    a.камера(16,22,-47,0,-23);e.render();let far=e.metrics().треугольники,after=a.высота_земли(right,16,0),hit=a.луч_точный([16,20,0],[0,-1,0],50),ray=hit?.точка?.у??hit?.точка?.[1];
    a.растительность_земли(right,{seed:77,count:8});let plant=a.объект('@растения:b:0'),p0=plant.у;
    a.кисть_ландшафта(right,plant.х,plant.з,'поднять',4,1);let moved=plant.у-p0;
    a.сетка_высот(right,Array.from({length:1089},(_,i)=>Math.floor(i/33)*.08));
    const y0=a.высота_земли(right,16,-10)+1.6;a.камера(16,y0,-10,0,0);a.игрок(16,y0,-10,4);e.keys.add('w');for(let i=0;i<100;i++)e.update(.016);e.keys.delete('w');
    let eye=a.объект('игрок'),slope={dy:eye.у-y0,z:eye.з,delta:eye.у-a.высота_земли(right,eye.х,eye.з)-1.6};
    a.удали(right);let removed=e.count;a.камера(16,22,-47,0,-23);
    a.бесконечный_мир(16,1,1,.1,'#668844');let start=a.чанки(),old=a.есть('@земля:'+Math.floor(16/16)+','+Math.floor(-47/16));
    a.камера(100,3,100);e.update(.016);let end=a.чанки(),gone=!a.есть('@земля:1,-3');e.dispose();wrap.remove();
    return {seam,changed,near,far,after,expected:h+1,ray,moved,removed,start,end,gone,old,slope};
   })
  }
  let cpu=await isolated(web);assert.equal(cpu.seam,0);assert.ok(Math.abs(cpu.changed-1)<1e-9);assert.equal(cpu.near,2048);assert.ok(cpu.far>0&&cpu.far<cpu.near/3,JSON.stringify(cpu));assert.ok(Math.abs(cpu.after-cpu.expected)<1e-9);assert.ok(cpu.moved>.6);assert.equal(cpu.removed,0);assert.equal(cpu.start,9);assert.equal(cpu.end,9);assert.ok(cpu.old&&cpu.gone);assert.ok(cpu.slope.z>-4&&cpu.slope.dy>.45&&Math.abs(cpu.slope.delta)<.01,JSON.stringify(cpu));assert.ok(Math.abs(cpu.ray-cpu.after)<1e-6,JSON.stringify(cpu));
  // Raster acceptance: actually render two equally weighted material regions in CPU and WebGL.
  gpu=await chromium.launch({channel:'msedge',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const gl=await gpu.newPage({viewport:{width:1050,height:720}});await gl.goto(pathToFileURL(file).href);await gl.locator('#gameStart').click();await gl.waitForFunction(()=>engine.api.есть('долина'));
  const measure=async(page)=>{
   return page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=600;c.height=480;let wrap=document.createElement('div'),hud=document.createElement('div');wrap.style.cssText="position:absolute;left:-2000px;width:640px;height:480px";c.style.cssText="width:640px;height:480px";wrap.append(c,hud);document.body.append(wrap);let e=makeEngine(c,hud,()=>{},{targetSize41:{width:640,height:480}}),a=e.api;
    let o=a.местность('test',0,0,0,14,14,16,16,'#111111');
    a.материалы_земли(o,{layers:[{color:'#ff2828'},{color:'#2828ff'}],weights:Array.from({length:578},(_,i)=>{let n=(Math.floor(i/2)%17);return i%2?n/16:1-n/16}),resolution:64});
    a.камера(0,9,-5,0,-60);a.свет(1);e.render();const dst=document.createElement('canvas');dst.width=c.width;dst.height=c.height;const ctx=dst.getContext('2d');ctx.drawImage(c,0,0);let d=ctx.getImageData(0,0,c.width,c.height).data,r=0,b=0,rx=0,bx=0;
    for(let i=0;i<d.length;i+=4){const R=d[i],G=d[i+1],B=d[i+2],x=i/4%c.width;if(R>90&&R>B*1.7&&R>G*1.7){r++;rx+=x}if(B>90&&B>R*1.7&&B>G*1.7){b++;bx+=x}}
    a.материалы_земли(o,{layers:[{color:'#ffffff',texture:'трава.png',repeat:4}],resolution:128});
    e.render();ctx.drawImage(c,0,0);d=ctx.getImageData(0,0,c.width,c.height).data;let light=0,dark=0;
    for(let i=0;i<d.length;i+=4){let R=d[i],G=d[i+1],B=d[i+2];if(R>65&&Math.abs(R-G)<5&&Math.abs(R-B)<5)light++;if(G>30&&G>R*1.8&&G>B*1.8)dark++}
    const m={r,b,rx:rx/r,bx:bx/b,light,dark,mode:e.mode};e.dispose();wrap.remove();return m;
   })
  };
  const r1=await measure(web),r2=await measure(gl);const gpuLOD=await isolated(gl);assert.equal(gpuLOD.near,cpu.near);assert.equal(gpuLOD.far,cpu.far);assert.equal(gpuLOD.seam,0);for(let r of [r1,r2]){assert.ok(r.r>500&&r.b>500,JSON.stringify(r));assert.ok(r.rx+50<r.bx,JSON.stringify(r));assert.ok(r.light>1000&&r.dark>1000,JSON.stringify(r))}
  assert.equal(r1.mode,'CPU 3D');assert.equal(r2.mode,'WebGL');assert.deepEqual(errors,[]);
  console.log('Terrain PASS: editor seed, raise/smooth/material, route and water, undo/redo, vegetation, LOD, save/reopen and HTML walk through cave; runtime seams, live heights, removal and chunk unload; CPU/WebGL painted pixels.',JSON.stringify({info,walked,cpu,r1,r2}));
 }finally{await app?.close();await gpu?.close();await browser.close();await fs.rm(temp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});


