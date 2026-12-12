'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {_electron:electron}=require('./studio-playwright.cjs'),{launchPortable}=require('./native-portable-run.cjs');
const project='камера(0,1.1,-3.7,0,-4)\nфон("#121b25")\nпол("пол",0,0,0,10,9,"#27332f")\nкуб("чаша",0,.18,0,1.15,.36,1.15,"#465762")\nэффект_частиц("свет","Костёр",0,.4,0)\nменю(да)';
async function frame(p,selector,file){
 // Decode the actual composited screenshot. The editor itself uses the canvas directly.
 const png=await p.locator(selector).screenshot({path:file});
 return p.evaluate(async encoded=>{
  const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  const img=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
  const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
  const g=c.getContext('2d');g.drawImage(img,0,0);img.close();
  const data=g.getImageData(0,0,c.width,c.height).data;
  let warm=0,dark=0,green=0,hash=0;
  for(let i=0;i<data.length;i+=4){
   const [r,g,b]=[data[i],data[i+1],data[i+2]];
   if(r>118&&r>g+18&&g>b+4){warm++;hash=(Math.imul(hash,31)+i+r+b)|0}
   if(g>105&&g>r+55&&g>b+55)green++;
   if(r<85&&g<95&&b<95)dark++
  }
  return {warm,green,dark:Math.round(dark*100/(c.width*c.height)),hash,w:c.width,h:c.height}
 },png.toString('base64'));
}
async function pixels(p,selector,dir,name){
 let first;
 for(let i=0;i<5;i++){
  await p.waitForTimeout(i?220:630);
  const a=await frame(p,selector,path.join(dir,name+(first?'-b':'')+'.png'));
  assert.ok(a.dark>30,JSON.stringify({name,a}));
  if(a.warm<6)continue;
  if(first&&first.hash!==a.hash)return [first,a];
  first=a
 }
 throw Error('No animated fire in '+name+' '+JSON.stringify(first))
}
(async()=>{
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-preview-')),out=path.resolve(process.env.LITER_PARTICLE_OUT||path.join(tmp,'evidence'));
 await fs.mkdir(out,{recursive:true});
 let app,portable;
 const report={},errors=[],exe=process.env.LITER_TEST_INSTALLED_EXE;
 try{
  app=await electron.launch({executablePath:exe||require('electron'),args:[...(exe?[]:[path.resolve('.')]),'--user-data-dir='+path.join(tmp,'studio')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
  const p=await app.firstWindow();p.setDefaultTimeout(9500);p.on('pageerror',e=>errors.push(e.message));
  const resize=(w,h)=>app.evaluate(({BrowserWindow},s)=>BrowserWindow.getAllWindows()[0].setContentSize(...s),[w,h]);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);await resize(1280,720);
  const code=p.locator('[data-work10="Код"]'),tab=p.locator('#particles44');
  async function open(){
   if(await tab.isVisible())await tab.click();
   else{await p.locator('#workMore11').click();await p.locator('[data-overflow-work11="Частицы"]').click()}
   await p.locator('#particleDialog44[open]').waitFor();
   if(process.argv.includes('--cpu'))await p.locator('#previewDevice85').selectOption('cpu');
   await p.locator('#effectPreset44').selectOption('Огонь');await p.locator('#effectRestart44').click();
   await p.waitForFunction(()=>effectPreview44&&effectPreview44.api.состояние_эффекта('preview').живые>=6);
   assert.equal(await p.locator('#effectTextures44 option').count(),0);
  }
  await p.locator('#code').fill(project);
  const texture=await p.evaluate(()=>{let c=document.createElement('canvas');c.width=c.height=16;
   const g=c.getContext('2d');g.fillStyle='#00ff00';g.fillRect(0,0,16,16);return c.toDataURL().split(',')[1]});
  await p.locator('#assetFiles').setInputFiles({name:'зелёный.png',mimeType:'image/png',buffer:Buffer.from(texture,'base64')});
  await p.waitForFunction(()=>!workspaceBusy12&&LiterAssets.has('зелёный.png'));await open();
  const surface='#effectCanvas44';
  const original=await p.locator(surface).elementHandle();
  for(const [index,theme] of ['Classic','Graphite','Amber','Midnight','Paper','Custom'].entries()){
   await code.click();await p.waitForFunction(()=>!effectPreview44);
   await p.locator('#settings10').click();await p.locator('#theme10').selectOption(theme);
   if(theme==='Custom')await p.locator('#palette83 input').nth(5).evaluate(e=>{e.value='#4286ed';e.dispatchEvent(new Event('input',{bubbles:true}))});
   await p.locator('[data-close10="settingsDialog10"]').click();
   await open();assert.ok(!await original.evaluate(e=>e.isConnected));
   if(index===0)await p.locator('#effectOrbit44').press('ArrowRight');
   report[theme]=await pixels(p,surface,out,theme);
   await p.screenshot({path:path.join(out,'editor-'+theme+'.png')});
   const info=await p.evaluate(()=>{
    const labels=[...document.querySelectorAll('#effectFields44>label')],r=labels.map(l=>l.getBoundingClientRect());
    return {gap:Math.max(...r.slice(1).map((b,i)=>b.top-r[i].bottom)),mode:effectPreview44.metrics().режим,canvases:document.querySelectorAll('.effectDisplay44 canvas').length}
   });
   assert.equal(info.canvases,1);assert.ok(info.gap<10,JSON.stringify(info));
   if(process.argv.includes('--cpu'))assert.equal(info.mode,'CPU 3D');
   report[theme].push(info)
  }
  await p.locator('#effectImage44').selectOption('зелёный.png');await p.locator('#effectAddFrame44').click();
  await p.locator('#effectCanvas44').scrollIntoViewIfNeeded();await p.waitForTimeout(780);
  report.textured=await frame(p,surface,path.join(out,'green.png'));assert.ok(report.textured.green>10,JSON.stringify(report.textured));
  await p.locator('#effectTextures44').selectOption({index:0});await p.locator('#effectRemoveFrame44').click();
  await p.locator('#effectCanvas44').scrollIntoViewIfNeeded();report.cleared=await pixels(p,surface,out,'cleared');
  if(await p.evaluate(()=>effectPreview44.metrics().режим==='WebGL')){
   const lost=await p.evaluate(()=>{let ext=effectPreviewCanvas44.getContext('webgl').getExtension('WEBGL_lose_context');if(!ext)return false;ext.loseContext();return true});
   if(lost){
    await p.waitForFunction(()=>effectPreview44?.metrics().режим==='CPU 3D'&&document.getElementById('previewMode85').textContent.includes('резерв'));
    report.contextLost=await pixels(p,surface,out,'recovered')
   }
  }
  await p.locator('#previewDevice85').selectOption('cpu');
  report.cpu=await pixels(p,surface,out,'cpu');assert.equal(await p.evaluate(()=>effectPreview44.metrics().режим),'CPU 3D');
  await p.locator('#previewDevice85').selectOption('auto');
  await code.click();await resize(820,640);await open();
  report.small=await pixels(p,surface,out,'small');await p.screenshot({path:path.join(out,'narrow.png')});
  await resize(1450,900);await p.locator('#particleDialog44').evaluate(d=>d.scrollTop=0);
  await p.locator('#effectName44').fill('Костёр');await p.locator('#effectSave44').click();
  await p.waitForFunction(()=>projectExtra10.particleEffects?.some(q=>q.name==='Костёр'&&q.config.текстуры.length===0));
  await code.click();await p.locator('#run').click();
  await p.waitForFunction(()=>running&&engine.api.состояние_эффекта('свет').живые>=5);
  report.studio=await pixels(p,'#scene',out,'studio');await p.locator('#stop').click();assert.deepEqual(errors,[]);
  console.log('BUG-008 desktop PASS',report.Classic[2],Object.keys(report));
  if(process.argv.includes('--export')){
   let game=process.env.LITER_PARTICLE_EXE;
   if(!game){
    await app.evaluate(({dialog},out)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[out]})},out);
    await p.locator('[data-menu11="Файл"]').click();await p.locator('#nativeExport').click();await p.locator('#buildWin').click();
    await p.waitForFunction(()=>!$('buildWin').disabled&&/^(Готово: |Ошибка: |Отменено)/.test($('buildStatus').textContent),null,{timeout:600000});
    const status=await p.locator('#buildStatus').innerText();assert.ok(status.startsWith('Готово: '),status);game=status.slice('Готово: '.length);
   }
   await app.close();app=null;portable=await launchPortable(game,out);const g=portable.page;g.setDefaultTimeout(12000);
   g.on('pageerror',e=>errors.push(e.message));await g.locator('#gameStart').click();
   await g.waitForFunction(()=>running&&engine.api.состояние_эффекта('свет').живые>=5);
   report.export=await pixels(g,'#scene',out,'portable');assert.deepEqual(errors,[]);
   report.sha256=require('node:crypto').createHash('sha256').update(await fs.readFile(game)).digest('hex');
   console.log('Portable EXE PASS',report.export,report.sha256);
  }
  await fs.writeFile(path.join(out,'particles.json'),JSON.stringify(report,null,2)+'\n');
 }finally{await portable?.close();await app?.close();await fs.rm(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
})().catch(err=>{console.error(err.message.slice(0,350),err.stack.split('\n').slice(-2));process.exitCode=1});
