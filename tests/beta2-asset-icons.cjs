'use strict';
const fs=require('node:fs/promises'),assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl','--mute-audio']});
 try{
  const p=await b.newPage({viewport:{width:1180,height:840}}),errors=[];
  p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const assets=[];
  for(const [fixture,kind] of [['MATERIAL_SIGN','image'],['AUDIO_LAB','model'],['AUDIO_LAB','audio'],['SCOREBOARD','font']]){
   const file=JSON.parse(await fs.readFile('EXAMPLES/'+fixture+'.terproj','utf8'));
   const a=file.assets.find(v=>v.kind===kind);delete a.texture;assets.push(a)
  }
  await p.evaluate(async assets=>{
   await restoreProject({version:2,name:'icons.ter',code:'пиши 1',scripts:[],assets,controls:[]});
   document.getElementById('assets').click()
  },assets);
  const dialog=p.locator('#assetDialog'),rows=dialog.locator('.assetrow');
  await dialog.waitFor();
  const valid=()=>p.waitForFunction(()=>document.querySelector('#assetList img')?.naturalWidth>0);
  await valid();assert.equal(await rows.count(),4);
  const copy=await p.evaluate(()=>{
   const image=[...LiterAssets.values()].find(a=>a.kind==='image');
   window.realImage114=image;
   LiterAssets.set(image.name,{...image,retro:null,image:null});
   assetList();
   return document.querySelectorAll('#assetList .assetrow').length
  });
  assert.equal(copy,4);
  await rows.first().getByRole('img',{name:/Миниатюра недоступна/}).waitFor();
  await p.evaluate(()=>{
   const image=window.realImage114;
   LiterAssets.set(image.name,{...image,retro:'data:image/png;base64,AAAA'});
   const model=[...LiterAssets.values()].find(a=>a.kind==='model');
   model.texture='удалено.png';assetList()
  });
  await rows.first().getByRole('img',{name:/Миниатюра недоступна/}).waitFor();
  assert.equal(await dialog.locator('img').count(),0);
  const texture=rows.nth(1).locator('select');
  assert.match(await texture.locator('option:checked').innerText(),/удалено.png/);
  assert.equal(await rows.count(),4);
  if(process.env.LITER_ICON_PROOF)await dialog.screenshot({path:path.join(process.env.LITER_ICON_PROOF,'damaged.png')});
  await texture.selectOption(assets[0].name);
  await p.evaluate(()=>{const a=window.realImage114;LiterAssets.set(a.name,a);assetList()});
  await valid();assert.equal(await texture.inputValue(),assets[0].name);
  for(const [i,name] of ['Изображение','Модель','Звук','Шрифт'].entries()){
   const icon=rows.nth(i).getByRole('img',{name:new RegExp(name)});
   await icon.waitFor();const bounds=await icon.boundingBox();
   assert.ok(bounds.width>=32&&bounds.height>=32)
  }
  if(process.env.LITER_ICON_PROOF)await dialog.screenshot({path:path.join(process.env.LITER_ICON_PROOF,'restored.png')});
  await p.locator('#assetSearch').fill('.wav');assert.equal(await rows.count(),1);
  await p.locator('#assetSearch').fill('');await valid();assert.equal(await rows.count(),4);
  await p.setViewportSize({width:800,height:640});
  const themes=await p.evaluate(()=>{
   const results=[];
   for(const option of document.querySelectorAll('#theme10 option')){
    settings10.theme=option.value;applySettings10();
    const dialog=document.querySelector('#assetDialog');
    const icons=[...dialog.querySelectorAll('svg.assetIcon114')];
    const visible=icons.every(svg=>{
     const path=svg.querySelector('path'),style=getComputedStyle(path);
     return path.getBoundingClientRect().width>0&&style.stroke!=='none'&&style.stroke!==getComputedStyle(svg).backgroundColor
    });
    results.push([option.value,icons.length,visible,dialog.scrollWidth-dialog.clientWidth])
   }
   return results
  });
  assert.ok(themes.length>1);
  for(const [name,count,visible,overflow] of themes){
   assert.equal(count,3,name);assert.ok(visible,name);assert.ok(overflow<=1,name+' overflow '+overflow)
  }
  console.log('800x640',themes.map(t=>t[0]).join(', '));
  assert.deepEqual(errors,[]);console.log('PASS real PNG, OBJ, WAV and TTF; unavailable image, invalid PNG, missing texture, rebinding and search')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
