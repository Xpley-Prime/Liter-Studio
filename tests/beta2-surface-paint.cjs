const assert=require('node:assert/strict'),{chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),path=require('node:path');
const fs=require('node:fs'),fixture=JSON.parse(fs.readFileSync('EXAMPLES/MOSAIC_WORKSHOP.terproj','utf8')),obj=fixture.assets[0].data;
(async()=>{
 for(const mode of ['CPU','WebGL']){
  const browser=await chromium.launch({channel:'msedge',args:mode==='CPU'?['--disable-webgl']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
   const p=await browser.newPage({viewport:{width:1440,height:940}});const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
   await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
   await p.evaluate(async obj=>{
    const image=document.createElement('canvas');image.width=512;image.height=256;
    const ctx=image.getContext('2d');ctx.fillStyle='#eeeeee';ctx.fillRect(0,0,512,256);
    await restoreProject({version:2,name:'Облицовка.ter',code:'# панели',scripts:[],controls:[],assets:[
     {name:'панель.obj',kind:'model',data:obj},{name:'лист.png',kind:'image',data:image.toDataURL()}]});
    activateWork11('Текстуры');
   },obj);
   await p.locator('#paintAsset10').selectOption('лист.png');await p.locator('#paintLoad10').click();
   const size=await p.locator('#paint10').evaluate(el=>[el.width,el.height]);assert.deepEqual(size,[512,256]);
   await p.locator('#paintName10').fill('краска.png');await p.locator('#uvAsset43').selectOption('панель.obj');
   assert.equal(await p.locator('#uvCount43').textContent(),'из 2');
   await p.locator('#paintColor10').fill('#fa1818');await p.locator('#paintBrush10').fill('15');
   const model=p.locator('#uvModel43');await model.scrollIntoViewIfNeeded();
   const hit=await p.evaluate(()=>{
    const r=uvEngine43.api.луч_экрана(42,50,20,{твердые:false});
    if(!r)throw Error('Missing surface hit');return {uv:r.uv,mode:uvEngine43.metrics().режим};
   });
   assert.ok(hit.uv[0]>0&&hit.uv[0]<.5);assert.ok(Math.abs(hit.uv[1]-.5)<.01);
   const rect=await model.boundingBox();await p.mouse.click(rect.x+rect.width*.42,rect.y+rect.height*.5);
   const getPixel=async()=>p.evaluate(uv=>[...pc10.getImageData(Math.floor(uv[0]*paint.width),Math.floor((1-uv[1])*paint.height),1,1).data],hit.uv);
   assert.deepEqual(await getPixel(),[250,24,24,255]);
   async function surfaceRed(){
    const image=await model.screenshot();return p.evaluate(async raw=>{
     const im=new Image();im.src='data:image/png;base64,'+raw;await im.decode();const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;
     const ctx=cv.getContext('2d');ctx.drawImage(im,0,0);return [...ctx.getImageData(Math.floor(im.width*.42),Math.floor(im.height*.5),1,1).data];
    },image.toString('base64'));
   }
   const color=await surfaceRed();assert.ok(color[0]>100&&color[0]>2*color[1],JSON.stringify({mode,color}));
   await p.locator('#paintUndo10').click();assert.deepEqual(await getPixel(),[238,238,238,255]);await p.locator('#paintRedo10').click();
   const before=await p.evaluate(()=>modelDraft43.model.triangles.map(tr=>tr.uv));
   await p.locator('#uvU43').fill('.05');await p.locator('#uvApply43').click();
   let moved=await p.evaluate(()=>modelDraft43.model.triangles.map(tr=>tr.uv));
   assert.ok(Math.abs(moved[0][0][0]-before[0][0][0]-.05)<1e-8);assert.deepEqual(moved.slice(2),before.slice(2));
   await p.locator('#uvUndo43').click();assert.deepEqual(await p.evaluate(()=>modelDraft43.model.triangles[0].uv),before[0]);await p.locator('#uvRedo43').click();
   await p.locator('#paintTile43').check();const canvas=p.locator('#paint10');await canvas.scrollIntoViewIfNeeded();
   const at=await canvas.evaluate(el=>{const r=el.getBoundingClientRect(),s=Math.min(el.clientWidth/el.width,el.clientHeight/el.height);return [r.left+el.clientLeft+(el.clientWidth-el.width*s)/2+s*.5,r.top+r.height/2]});
   await p.mouse.click(...at);assert.deepEqual(await p.evaluate(()=>[...pc10.getImageData(511,128,1,1).data]),[250,24,24,255]);
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const seams=await p.locator('#uvTiles43').evaluate(el=>{const ctx=el.getContext('2d'),x=el.width/3,y=Math.floor(el.height/6);return [x-1,x].map(i=>[...ctx.getImageData(i,y,1,1).data])});
   assert.ok(seams.every(rgb=>rgb[0]>2*rgb[1]),JSON.stringify({seams,errors,state:await p.evaluate(()=>[uvPending43,tiles43.width,tiles43.height,$('textureDialog10').open,paint.width,paint.height,$('paintTile43').checked,uvEngine43?.metrics().режим])}));
   await p.locator('#uvSave43').click();await p.waitForFunction(()=>LiterAssets.has('панель-uv.obj')&&LiterAssets.has('краска.png'));
   const result=await p.evaluate(async()=>{
    const saved=pack();await restoreProject(saved);const original=LiterAssets.get('панель.obj'),m=LiterAssets.get('панель-uv.obj');
    return {original:original.data,texture:m.texture,uv:m.model.triangles.map(tr=>tr.uv),geometry:m.model.triangles.map(tr=>[tr.p,tr.n]),originalGeometry:original.model.triangles.map(tr=>[tr.p,tr.n])};
   });
   assert.equal(result.original,obj);assert.equal(result.texture,'краска.png');assert.deepEqual(result.uv,moved);assert.deepEqual(result.geometry,result.originalGeometry);
   await p.evaluate(()=>activateWork11('Текстуры'));
   await p.locator('#paintAsset10').selectOption('краска.png');await p.locator('#paintLoad10').click();await p.locator('#paintName10').fill('печать.png');
   await p.locator('#layerAdd43').click();await p.locator('#layerName43').fill('Патина');await p.locator('#layerName43').press('Tab');
   await p.locator('#paintTool10').selectOption('fill');await p.locator('#paintColor10').fill('#1864c8');await canvas.click();
   const sample=async()=>p.evaluate(()=>[...pc10.getImageData(0,0,1,1).data]);
   assert.deepEqual(await sample(),[24,100,200,255]);
   await p.locator('#layerOpacity43').fill('.5');await p.locator('#layerOpacity43').press('Tab');
   const blended=await sample();assert.ok(blended[0]>100&&blended[2]>200);
   await p.locator('#layerBlend43').selectOption('multiply');const multiplied=await sample();assert.ok(multiplied[2]<blended[2]&&multiplied.every((v,i)=>i===3||v<=blended[i]+1),JSON.stringify({blended,multiplied}));await p.locator('#layerBlend43').selectOption('source-over');assert.deepEqual(await sample(),blended);
   await p.locator('#layerVisible43').uncheck();assert.deepEqual(await sample(),[238,238,238,255]);await p.locator('#paintUndo10').click();assert.deepEqual(await sample(),blended);
   await p.locator('#layerDown43').click();assert.deepEqual(await sample(),[238,238,238,255]);await p.locator('#layerUp43').click();assert.deepEqual(await sample(),blended);
   await p.locator('#paintFilter43').selectOption('серый');const gray=await sample();assert.equal(gray[0],gray[1]);assert.equal(gray[0],gray[2]);
   await p.locator('#paintFilter43').selectOption('rgb555');assert.deepEqual(await sample(),blended.map((v,i)=>i===3?v:Math.round(Math.round(v*31/255)*255/31)));
   await p.locator('#paintFilter43').selectOption('дизеринг');const pattern=await p.evaluate(()=>[...pc10.getImageData(10,0,4,4).data]);assert.ok(new Set(pattern.filter((_,i)=>i%4===0)).size>1);
   await p.locator('#paintFilter43').selectOption('серый');
   await p.locator('#paintSave10').click();await p.waitForFunction(()=>LiterAssets.get('печать.png')?.paintDocument?.layers.length===2);
   const checks=await p.evaluate(async()=>{
    const project=pack(),src=project.assets.find(a=>a.name==='печать.png').paintDocument.layers[1].png;
    const cleanExport=!gameHTML().includes(src);
    const img=LiterAssets.get('печать.png').image,cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height;
    const ctx=cv.getContext('2d');ctx.drawImage(img,0,0);const pixel=[...ctx.getImageData(0,0,1,1).data];
    const bad=structuredClone(project);bad.assets.find(a=>a.name==='печать.png').paintDocument.h=4;
    let rejected=false;try{validateProject10(bad)}catch{rejected=true}
    await restoreProject(project);activateWork11('Текстуры');return {cleanExport,pixel,rejected};
   });
   assert.deepEqual(checks.pixel,gray);assert.ok(checks.rejected);assert.ok(checks.cleanExport);
   await p.locator('#paintAsset10').selectOption('печать.png');await p.locator('#paintLoad10').click();await p.waitForFunction(()=>layers43.length===2&&layers43[1].name==='Патина'&&filter43==='серый');
   await p.locator('#paintFilter43').selectOption('нет');assert.deepEqual(await sample(),blended);
   await p.locator('#layerVisible43').uncheck();assert.deepEqual(await sample(),[238,238,238,255]);
   await p.evaluate(async q=>{await restoreProject(q);run()},fixture);
   await p.getByRole('button',{name:'Повернуть вправо'}).click();await p.waitForFunction(()=>engine.api.объект('вывеска').поворот===15);
   assert.deepEqual(errors,[]);console.log(mode,'paint layers PASS: opacity, order, visibility, undo, editable PNG stack and reversible filter after reopening.');
   console.log(mode,'surface paint PASS: renderer pixel, UV at ray hit, seam brush and tiled preview, island transform/undo, OBJ normals/geometry and PNG project round trip.');
  }finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
