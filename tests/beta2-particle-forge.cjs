const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs');
const fixture=JSON.parse(require('node:fs').readFileSync('EXAMPLES/PARTICLE_FORGE.terproj','utf8'));
async function scenario(page){
 const button=name=>page.getByRole('button',{name,exact:true});
 await page.waitForFunction(()=>engine.api.состояние_эффекта('пар').живые>=2);
 assert.ok(await page.evaluate(()=>engine.api.снимок_эффекта('пар').some(x=>x.текстура?.startsWith('свет-'))));
 await button('Удар молота').click();
 await page.waitForFunction(()=>engine.api.состояние_эффекта('угли').создано>=30);
 await page.waitForFunction(()=>engine.api.состояние_эффекта('угли').столкновения>0,{},{timeout:14000});
 const spark=await page.evaluate(()=>engine.api.снимок_эффекта('угли'));
 assert.ok(spark.every(p=>p.позиция[1]>=-.002));
 const center=await page.evaluate(()=>engine.api.объект('руна').х);
 await button('Передвинуть руну').click();
 await page.waitForFunction(center=>engine.api.объект('руна').х===center+2,center);
 await page.waitForFunction(()=>{const a=engine.api.снимок_эффекта('ореол');return a.length>0&&a.every(p=>Math.abs(p.позиция[0])<2)});const local=await page.evaluate(()=>engine.api.снимок_эффекта('ореол'));
 assert.ok(local.length>0&&local.every(p=>Math.abs(p.позиция[0])<2));
 assert.ok(local.some(p=>p.текстура==='свет-a.png')||local.some(p=>p.текстура==='свет-b.png'));
 assert.ok(local.every(p=>p.альфа>=0&&p.альфа<=1&&p.размер>0));
}
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-particle-forge-'));let app;
 try{
 for(const mode of ['CPU','WebGL']){
  const browser=await chromium.launch({channel:'msedge',args:mode==='CPU'?['--disable-webgl']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
   let p;
   if(process.argv.includes('--desktop')&&mode==='CPU'){
    const installed=process.env.LITER_TEST_INSTALLED_EXE;app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--user-data-dir='+path.join(temp,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
    p=await app.firstWindow();await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1500,930));
   }else{p=await browser.newPage({viewport:{width:1500,height:930}});await p.goto(pathToFileURL(path.resolve('index.html')).href)}
   p.setDefaultTimeout(12000);const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
   await p.evaluate(q=>restoreProject(q),fixture);
   await p.locator('#particles44').click();
   await p.locator('#particleDialog44[open]').waitFor();
   await p.locator('#effectPreset44').selectOption('Дым');await p.locator('#effectName44').fill('Копоть');
   const value=async(id,n)=>{const f=p.getByLabel(id,{exact:true});await f.fill(String(n));await f.press('Tab')};
   await value('поток',24);await value('зерно',88);
   await p.locator('#effectCurves44 fieldset').filter({hasText:'масштаб'}).getByRole('button',{name:'+ Ключ',exact:true}).click();
   await value('масштаб значение 1',1.5);await p.locator('#effectImage44').selectOption('свет-a.png');await p.locator('#effectAddFrame44').click();
   await p.locator('#effectImage44').selectOption('свет-b.png');await p.locator('#effectAddFrame44').click();
   await p.locator('#effectSave44').click();
   await p.waitForFunction(()=>projectExtra10.particleEffects?.some(e=>e.name==='Копоть'));
   const edited=await p.evaluate(()=>pack());const config=edited.particleEffects.find(e=>e.name==='Копоть').config;
   assert.equal(config.поток,24);assert.equal(config.зерно,88);assert.equal(config.масштаб[1][1],1.5);assert.deepEqual(config.текстуры,['свет-a.png','свет-b.png']);
   await p.locator('#effectRestart44').click();
   await p.waitForFunction(()=>effectPreview44?.api.состояние_эффекта('preview').живые>=5,{},{timeout:12000});
   await p.locator('#effectPlay44').click();
   const stationary=await p.evaluate(()=>effectPreview44.api.снимок_эффекта('preview'));
   await p.waitForTimeout(180);assert.deepEqual(await p.evaluate(()=>effectPreview44.api.снимок_эффекта('preview')),stationary);
   const proof=await p.evaluate(()=>{
    const a=effectPreview44.api,canvas=effectPreviewCanvas44,r=canvas.getBoundingClientRect();
    a.эффект_частиц('probe',{поток:0,всплеск:1,скорость:0,разброс_скорости:0,жизнь:5,разброс_жизни:0,размер:1,разброс_вращения:0,цвет:[[0,'#ff0000'],[1,'#ff0000']],альфа:[[0,1],[1,1]],масштаб:[[0,1],[1,1]],наложение:'обычное'},0,1,0);
    a.удалить_эффект('preview');a.эффект_частиц('preview',{поток:0},0,0,0);effectPreview44.render();return {w:r.width,mode:effectPreview44.metrics().режим};
   });
   if(!app)assert.equal(proof.mode,mode==='CPU'?'CPU 3D':'WebGL');
   const image=await p.locator('#effectCanvas44').screenshot();
   const red=await p.evaluate(async b=>{const i=new Image();i.src='data:image/png;base64,'+b;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);const data=x.getImageData(0,0,c.width,c.height).data;let n=0;for(let j=0;j<data.length;j+=4)if(data[j]>120&&data[j]>data[j+1]*3&&data[j]>data[j+2]*3)n++;return n},image.toString('base64'));
   assert.ok(red>10,JSON.stringify({proof,red}));
   const deterministic=await p.evaluate(()=>{
    const a=effectPreview44.api,q={форма:'сфера',область:[1,2,3],поток:0,всплеск:8,зерно:91,конус:60,жизнь:1,локально:true};
    const parent=a.объект('центр');a.эффект_частиц('d',q,0,0,0,parent);const first=a.снимок_эффекта('d');
    a.эффект_частиц('d',q,0,0,0,parent);const second=a.снимок_эффекта('d');
    a.двигай(parent,3,0,0);effectPreview44.update(1/60);
    const moved=a.снимок_эффекта('d');a.удали(parent);effectPreview44.update(1/60);const retained=a.снимок_эффекта('d');
    a.эффект_частиц('cap',{поток:0,всплеск:360,лимит:12},0,10,0);a.всплеск_эффекта('cap',50);
    const cap=a.состояние_эффекта('cap');a.удалить_эффект('cap');
    a.эффект_частиц('whole',{поток:0,всплеск:360,лимит:360,скорость:0},0,10,0);
    const total=effectPreview44.metrics().частицы;a.удалить_эффект('whole');
    return {first,second,moved,retained,cap,total};
   });
   assert.deepEqual(deterministic.first,deterministic.second);assert.ok(deterministic.moved.every((o,i)=>Math.abs(o.позиция[0]-deterministic.first[i].позиция[0]-3)<.1));
   assert.ok(deterministic.retained.every((o,i)=>Math.abs(o.позиция[0]-deterministic.moved[i].позиция[0])<.1));assert.equal(deterministic.total,360);assert.equal(deterministic.cap.живые,12);assert.ok(deterministic.cap.пропущено>=398);
   await p.evaluate(q=>restoreProject(q),edited);
   if(app)await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(970,720));
   else await p.setViewportSize({width:800,height:610});
   await p.locator('#workMore11').click();
   await p.locator('[data-overflow-work11="Частицы"]').click();
   await p.locator('#particleDialog44[open]').waitFor();
   await p.locator('#effectLibrary44').selectOption('Копоть');assert.equal(await p.getByLabel('зерно',{exact:true}).inputValue(),'88');
   if(app)await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1500,930));
   else await p.setViewportSize({width:1500,height:930});
   await p.locator('[data-work10="Код"]').click();
   await p.locator('#code').fill(fixture.code.replace('"пар","Дым"','"пар","Копоть"'));
   await p.locator('#run').click();await scenario(p);
   const html=await p.evaluate(()=>gameHTML()),file=path.join(temp,'forge-'+mode+'.html');await fs.writeFile(file,html);
   const exported=await browser.newPage({viewport:{width:1280,height:800}});await exported.goto(pathToFileURL(file).href);await exported.locator('#gameStart').click();await scenario(exported);await exported.close();
   assert.deepEqual(errors,[]);console.log(mode,'Particle forge PASS: editor curves, textures, seed, pause, rendered pixels, local attachment, collision sparks, cap, reload and HTML gameplay.');
  }finally{await app?.close();app=null;await browser.close()}
 }
 }finally{await fs.rm(temp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
