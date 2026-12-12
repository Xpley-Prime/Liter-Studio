const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium,_electron:electron}=require('./studio-playwright.cjs');
const fs=require('node:fs/promises'),os=require('node:os');

(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-handles-'));
 let app,browser;
 try{
  let page;
  if(process.argv.includes('--desktop')){
   const installed=process.env.LITER_TEST_INSTALLED_EXE;
   app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--user-data-dir='+dir],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
   page=await app.firstWindow();await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1500,930));
  }else{
   browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
   page=await browser.newPage({viewport:{width:1500,height:930}});await page.goto(pathToFileURL(path.resolve('index.html')).href);
  }
  await page.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await page.evaluate(()=>{load('# Мастерская','стенд.ter');activateWork11('Сцена')});
  const button=id=>page.locator('#'+id).click();
  const field=name=>page.locator('#lvProps').getByLabel(name,{exact:true});
  const set=async(name,value)=>{await field(name).fill(String(value));await field(name).press('Tab')};
  const number=async name=>Number(await field(name).inputValue());
  const row=name=>page.locator('#lvList [data-level-name="'+name+'"]').click();
  const near=(a,b,eps=.02)=>assert.ok(Math.abs(a-b)<eps,JSON.stringify({actual:a,expected:b}));
  await button('lvAdd');await set('Имя','площадка');await set('Ширина',9);await set('Глубина',9);await set('Y',-.5);
  await set('Крен',12);
  await button('lvAdd');await set('Имя','груз');await set('Y',3);await set('X',1);
  await button('lvDrop');
  const height=await number('Y');
  near(height,Math.tan(12*Math.PI/180)+.5/Math.cos(12*Math.PI/180),.001);
  await button('lvUndo');await row('груз');near(await number('Y'),3);
  await button('lvRedo');await row('груз');near(await number('Y'),height);
  await button('lvCenter');await button('lvMode');
  async function points(axis,indices){
   const target=page.locator('#lvHandles [data-axis="'+axis+'"]');
   await target.waitFor({state:'attached'});
   return target.evaluate((line,indices)=>{
    const transform=line.getScreenCTM(),list=[...line.points];
    return indices.map(i=>{
     const a=list.at(Math.trunc(i)),b=list.at(Math.min(list.length-1,Math.trunc(i)+1)),k=i%1;
     const p=new DOMPoint(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k).matrixTransform(transform);return [p.x,p.y];
    });
   },indices);
  }
  async function linear(axis,multiple=0.6,cancel=false){
   const [a,b]=await points(axis,[.72,1]);
   const d=b.map((v,i)=>(v-a[i])*multiple/.28);
   await page.mouse.move(...a);await page.mouse.down();await page.mouse.move(a[0]+d[0],a[1]+d[1],{steps:5});
   if(cancel)await page.keyboard.press('Escape');await page.mouse.up();
  }
  const originalX=await number('X');
  await linear('X');const moved=await number('X');assert.ok(moved>originalX+.2);
  await linear('Y',.6,true);near(await number('Y'),height);
  await button('lvUndo');await row('груз');near(await number('X'),originalX);
  await button('lvRedo');await row('груз');near(await number('X'),moved);
  await page.locator('#lvTool').selectOption('rotate');
  let start,end;
  for(let i=1;i<57;i++){
   [start,end]=await points('Y',[i,i+6]);
   if(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.getAttribute('data-axis')==='Y',start))break;
  }
  assert.equal(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.getAttribute('data-axis'),start),'Y');
  await page.mouse.move(...start);await page.mouse.down();await page.mouse.move(...end,{steps:8});await page.mouse.up();
  const yaw=await number('Поворот');near(Math.abs(yaw),33.75,2);
  await page.locator('#lvAxes').selectOption('local');await page.locator('#lvTool').selectOption('scale');
  await linear('X');const width=await number('Ширина');assert.ok(width>1.15);
  near(await number('Глубина'),1);near(await number('Высота'),1);
  await page.locator('#lvTool').selectOption('move');const x=await number('X'),z=await number('Z');
  await linear('X');const dx=await number('X')-x,dz=await number('Z')-z;
  assert.ok(Math.abs(dx)>.15);near(dz/dx,-Math.tan(yaw*Math.PI/180),.015);
  await button('lvApply');
  const game=await page.evaluate(async()=>{const project=pack();await restoreProject(project);run();const o=engine.api.объект('груз');return [o.у,o.ширина,o.поворот]});
  near(game[0],height);near(game[1],width);near(game[2],yaw);
  await page.evaluate(()=>{stop();load('# Стыковка','стыковка.ter');activateWork11('Сцена')});
  for(const [name,x] of [['первый',0],['второй',2],['скрытая панель',4],['упор',6]]){
   await button('lvAdd');await set('Имя',name);await set('X',x);
   if(name==='скрытая панель')await field('Скрыть в редакторе').check();
  }
  await row('первый');await page.locator('[data-level-name="второй"]').click({modifiers:['Control']});
  await page.locator('#lvSnapDir').selectOption('+X');await button('lvDrop');
  await row('первый');near(await number('X'),3);
  await row('второй');near(await number('X'),5);await button('lvUndo');
  await row('первый');near(await number('X'),0);
  console.log('Group snap PASS: group contacts the first visible mesh along +X, retains spacing and undoes in one step.');
  console.log('Level gizmos PASS: sloping triangle snap, pointer translation, cancel, undo/redo, axis ring rotation, local scaling and local translation persist into the game.');
 }finally{await app?.close();await browser?.close();await fs.rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
