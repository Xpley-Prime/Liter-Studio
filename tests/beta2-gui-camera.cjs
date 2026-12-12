'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path');
const fs=require('node:fs/promises'),os=require('node:os'),{pathToFileURL}=require('node:url');
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-view-'));
 const browser=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 try{
  const p=await browser.newPage({viewport:{width:1500,height:940},hasTouch:true}),errors=[];
  p.setDefaultTimeout(6000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const code=p.locator('#code'),field=title=>p.locator('#guiProps').getByLabel(title,{exact:true});
  async function add(type){await p.locator('#guiType').selectOption(type);await p.locator('#guiAdd').click()}
  async function number(label,n){const el=field(label);await el.fill(String(n));await el.press('Tab')}
  const manual='меню(да)\nкуб("центр",0,0,4,2,2,2,"красный")\nсчёт = 0\nпри "гуи:кнопка1"\n    счёт = счёт + 1\nконец';
  await code.fill(manual);
  const obj='v -1 -1 0\nv 1 -1 0\nv 0 1 0\nf 1 2 3\nf 3 2 1\n';
  await p.locator('#assetFiles').setInputFiles({name:'badge.obj',mimeType:'text/plain',buffer:Buffer.from(obj)});
  await p.waitForFunction(()=>!workspaceBusy12&&LiterAssets.has('badge.obj'));
  await p.locator('[data-work10="GUI"]').click();await add('вид3д');
  await field('Источник камеры').selectOption('своя сцена');
  await field('Проекция камеры').selectOption('ортографическая');
  await number('Высота проекции',3);await number('Разрешение 3D',320);await number('Частота 3D',25);
  await field('Ввод в 3D').selectOption('да');
  async function pixels(page,selector){
   return page.locator(selector+' canvas').first().evaluate(c=>{
    const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    let opaque=0,red=0;
    for(let i=0;i<d.length;i+=4)if(d[i+3]){opaque++;if(d[i]>2*d[i+1]&&d[i]>2*d[i+2])red++}
    return {opaque,red,width:c.width}
   })
  }
  const preview='#guiPreview [data-widget="вид3д1"]';
  assert.ok((await pixels(p,preview)).opaque>100,'preview model must be rendered');
  await number('Частота 3D',61);assert.match(await p.locator('#guiMsg').innerText(),/60/);assert.equal(await field('Частота 3D').inputValue(),'25');
  await number('Поворот камеры',180);
  assert.equal((await pixels(p,preview)).opaque,0,'turning away must remove the model from the camera');
  await number('Поворот камеры',0);assert.ok((await pixels(p,preview)).opaque>100);
  for(const ratio of ['16/9','4/3','9/16']){
   await p.locator('#ratio84').selectOption(ratio);
   const rect=await p.locator('#guiPreview').boundingBox(),[x,y]=ratio.split('/').map(Number);
   assert.ok(Math.abs(rect.width/rect.height-x/y)<.03,JSON.stringify(rect));
  }
  await p.locator('#ratio84').selectOption('16/9');
  await p.locator('#snap84').check();
  // A ResizeObserver can replace the handle between locating it and reading
  // its bounding box. Wait for a stable hit target and read both in one frame.
  const grip=p.locator('#corner84');
  await grip.hover();
  const [bounds,corner]=await grip.evaluate(el=>[el.parentElement.getBoundingClientRect().toJSON(),el.getBoundingClientRect().toJSON()]);
  await p.mouse.move(corner.x+7,corner.y+7);await p.mouse.down();
  await p.mouse.move(corner.x+7+bounds.width*.05,corner.y+7+12,{steps:4});
  assert.ok(await p.locator('.guide84').count()>0);await p.mouse.up();
  assert.ok(Math.abs(Number(await field('Ширина').inputValue())-40)<.3);
  await p.locator('#guiUndo14').click();assert.equal(Number(await field('Ширина').inputValue()),35);
  await p.locator('#guiRedo14').click();
  await add('вид3д');await number('X',55);await add('кнопка');await number('Y',76);
  await p.locator('#guiProps').getByRole('button',{name:'Центр X',exact:true}).click();
  await field('Эффект GUI').selectOption('альфа');await field('Значение эффекта').selectOption('задать');await number('Сила эффекта',.8);
  await field('Эффект GUI').selectOption('аберрация');await field('Значение эффекта').selectOption('задать');await number('Сила эффекта',.4);
  await p.locator('#guiApply').click();
  const source=await code.inputValue();assert.ok(source.endsWith(manual));assert.match(source,/гуи_слой_сцены/);
  assert.match(source,/гуи_эффекты\("кнопка1".*альфа.*аберрация/);
  await p.locator('[data-work10="Код"]').click();
  const saved=p.waitForEvent('download');await code.press('Control+s');
  const projectFile=path.join(temp,'cameras.terproj');await (await saved).saveAs(projectFile);
  await code.fill('пиши 3');await p.locator('#projectFile').setInputFiles(projectFile);
  await p.waitForFunction(()=>!workspaceBusy12&&code.value.includes('гуи_слой_сцены'));
  await p.locator('[data-work10="GUI"]').click();
  await p.locator('#guiList').getByRole('button',{name:'вид3д1'}).click();
  assert.equal(await field('Модель камеры').inputValue(),'badge.obj');
  assert.equal(await field('Высота проекции').inputValue(),'3');
  await p.locator('#guiApply').click();assert.equal(await code.inputValue(),source);
  await p.locator('[data-work10="Код"]').click();await p.locator('#run').click();
  async function play(page){
   await page.waitForFunction(()=>running&&engine.api.есть('центр'));
   const model='[data-widget="вид3д1"]',world='[data-widget="вид3д2"]',button=page.locator('[data-widget="кнопка1"]');
   await page.waitForFunction(()=>!!document.querySelector('[data-widget="вид3д2"] canvas'));
   const a=await pixels(page,model),b=await pixels(page,world);
   assert.ok(a.opaque>100&&b.red>100,JSON.stringify({a,b}));
   const info=await page.evaluate(()=>{const a=engine.api,w=a.гуи('вид3д1');return [w.разрешение,w.частота,w.ввод,a.гуи_слой_сцены('вид3д2')]});
   assert.deepEqual(info,[320,25,true,'*']);
   await button.click();await page.waitForFunction(()=>rt.globals.счёт===1);
   await button.tap();await page.waitForFunction(()=>rt.globals.счёт===2);
   return {model:a.opaque,world:b.red}
  }
  const studio=await play(p);
  await p.locator('#stop').click();await p.locator('[data-menu11="Файл"]').click();
  const d=p.waitForEvent('download');await p.locator('#exportGame').click();
  const file=path.join(temp,'cameras.html');await (await d).saveAs(file);
  const runs=[];
  for(const [width,height] of [[1280,720],[1000,750],[420,760]]){
   const q=await browser.newPage({viewport:{width,height},hasTouch:true});q.setDefaultTimeout(7000);
   q.on('pageerror',e=>errors.push(e.message));await q.goto(pathToFileURL(file).href);
   await q.locator('#gameStart').click();runs.push(await play(q));await q.close()
  }
  assert.deepEqual(errors,[]);console.log('GUI cameras: model, live world, snap, resize, undo/redo, two effects, mouse/touch, 3 HTML sizes PASS',studio,runs)
 }finally{await browser.close();await fs.rm(temp,{recursive:true,force:true})}
})().catch(err=>{console.error(err.message.slice(0,320),err.stack.split('\n').slice(-2));process.exitCode=1});
