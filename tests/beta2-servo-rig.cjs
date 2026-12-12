const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs');
const fixture=JSON.parse(require('node:fs').readFileSync('EXAMPLES/SERVO_RIG.terproj','utf8'));
const near=(a,b,e=.025)=>assert.ok(Math.abs(a-b)<e,JSON.stringify({actual:a,expected:b}));
async function play(page){
 await page.waitForFunction(()=>engine.api.есть('робот'));
 const start=await page.evaluate(()=>[engine.api.поза_кости('робот','плечо').поворот[2],engine.api.объект('маркер').у,engine.api.объект('робот').х]);
 await page.getByRole('button',{name:'Начать движение'}).click();
 await page.waitForFunction(()=>engine.api.текущее_состояние('робот')==='движение');
 await page.waitForFunction(()=>{const a=engine.api.поза_кости('робот','плечо').поворот[2];return a>41&&a<49});
 const walking=await page.evaluate(()=>[engine.api.поза_кости('робот','плечо').поворот[2],engine.api.объект('маркер').у,engine.api.объект('робот').х]);
 near(start[0],0);near(walking[0],45,4);assert.ok(walking[1]>start[1]+.35);assert.ok(walking[2]>start[2]+.1);
 await page.getByRole('button',{name:'Ускорить'}).click();
 await page.waitForFunction(()=>engine.api.текущее_состояние('робот')==='бег');
 await page.waitForFunction(()=>{const angle=engine.api.поза_кости('робот','плечо').поворот[2];return angle>50&&angle<85});
 await page.waitForFunction(()=>Math.abs(engine.api.поза_кости('робот','плечо').поворот[2]-90)<1);
 await page.getByRole('button',{name:'Сервопривод: удар'}).click();
 await page.waitForFunction(()=>rt.globals.ударов===1);
 await page.waitForFunction(()=>engine.api.время_аниматора('робот','атака')>.96);
 assert.equal(await page.evaluate(()=>rt.globals.ударов),1);
 near(await page.evaluate(()=>engine.api.поза_кости('робот','плечо').поворот[2]),-90,1);
 await page.getByRole('button',{name:'Снять слой'}).click();
 await page.waitForFunction(()=>engine.api.текущее_состояние('робот')==='ожидание');
 await page.waitForFunction(()=>Math.abs(engine.api.поза_кости('робот','плечо').поворот[2])<2);
 return {start,walking};
}
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-servo-'));let app;
 try{for(const mode of ['CPU','WebGL']){
  const browser=await chromium.launch({channel:'msedge',args:mode==='CPU'?['--disable-webgl']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
   let p;
   if(process.argv.includes('--desktop')&&mode==='CPU'){
    const installed=process.env.LITER_TEST_INSTALLED_EXE;app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--user-data-dir='+path.join(temp,'profile')],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
    p=await app.firstWindow();await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1500,930));
   }else{p=await browser.newPage({viewport:{width:1500,height:930}});await p.goto(pathToFileURL(path.resolve('index.html')).href)}
   p.setDefaultTimeout(12000);const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
   await p.evaluate(async q=>{await restoreProject(q);openModel(LiterAssets.get('сервопривод.obj'))},fixture);
   const model=p.locator('#modelDialog');
   await model.locator('#clipName').fill('проверка');await model.locator('#boneSelect').selectOption('1');await model.locator('#boneTime').fill('0');
   await model.locator('#rz').fill('0');await model.locator('#keyAdd').click();await model.locator('#boneTime').fill('1');await model.locator('#rz').fill('90');await model.locator('#keyAdd').click();
   await model.locator('#boneTime').fill('.5');await model.locator('#rigEventName46').fill('точка');await model.locator('#rigEventAdd46').click();
   await model.locator('#rigVertex46').fill('1');await model.locator('#rigWeight46').fill('.5');await model.locator('#rigWeightApply46').click();
   await model.locator('#rigPreview').check();await model.locator('#rigBlendClip46').selectOption('покой');
   const canvas=model.locator('#modelCanvas');await canvas.scrollIntoViewIfNeeded();
   await model.locator('#rigBlendWeight46').fill('0');const one=await canvas.screenshot();
   await model.locator('#rigBlendWeight46').fill('1');const two=await canvas.screenshot();assert.ok(!one.equals(two),'blended model pose should move actual rendered geometry');
   if(mode==='CPU'&&!process.argv.includes('--desktop')){
    const download=p.waitForEvent('download');await model.locator('#modelExport89').click();
    const file=JSON.parse(await fs.readFile(await (await download).path(),'utf8'));
    const send=payload=>model.locator('#modelFile89').setInputFiles({name:'robot.model.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload))});
    assert.ok(file.asset.rig.events.проверка.length>0);
    const bad=structuredClone(file);bad.asset.rig.bones[0].parent=98;
    await send(bad);
    await p.waitForFunction(()=>document.getElementById('modelInfo').textContent.includes('Ошибка импорта'));
    assert.equal(await p.evaluate(()=>md.bones[0].parent),-1);
    file.asset.name='повтор.obj';await send(file);
    await p.waitForFunction(()=>document.getElementById('modelName').value==='повтор.obj');
    await model.locator('#modelUndo48').click();
    assert.equal(await model.locator('#modelName').inputValue(),'сервопривод.obj');
    await model.locator('#modelRedo48').click();
    assert.equal(await model.locator('#modelName').inputValue(),'повтор.obj');
    assert.deepEqual(await p.evaluate(()=>md.events.проверка),file.asset.rig.events.проверка);
   }
   await model.locator('#modelName').fill('сервопривод-edit.obj');await model.locator('#modelSave').click();
   await p.waitForFunction(()=>LiterAssets.has('сервопривод-edit.obj'));
   if(mode==='CPU'){
    await p.evaluate(()=>{document.getElementById('modelDialog').close();openModel()});
    for(const [i,name] of ['основа','рычаг','конец'].entries()){
     await model.locator('#boneName').fill(name);await model.locator('#bx').fill(String(-.4+i*.4));await model.locator('#boneParent').selectOption(String(i-1));await model.locator('#boneAdd').click();
    }
    for(const [clip,angle] of [['медленно',25],['быстро',80]]){
     await model.locator('#clipName').fill(clip);await model.locator('#boneSelect').selectOption('1');
     await model.locator('#boneTime').fill('0');await model.locator('#rz').fill('0');await model.locator('#keyAdd').click();
     await model.locator('#boneTime').fill('1');await model.locator('#rz').fill(String(angle));await model.locator('#keyAdd').click();
    }
    await model.locator('#modelName').fill('новый-риг.obj');await model.locator('#modelSave').click();await p.waitForFunction(()=>LiterAssets.has('новый-риг.obj'));
    const made=await p.evaluate(()=>LiterAssets.get('новый-риг.obj').rig);assert.equal(made.bones.length,3);assert.equal(Object.keys(made.clips).length,2);
   }
   const edited=await p.evaluate(()=>pack()),rig=edited.assets.find(a=>a.name==='сервопривод-edit.obj').rig;
   assert.equal(rig.bones.length,3);assert.equal(rig.clips.проверка.length,2);assert.deepEqual(rig.events.проверка,[[.5,'точка']]);assert.ok(rig.weights[0].some(w=>w[0]===1&&Math.abs(w[1]-.5)<1e-5));
   await p.evaluate(async q=>{document.getElementById('modelDialog').close();await restoreProject(q);run()},edited);
   const gameplay=await play(p);
   const proof=await p.evaluate(()=>{
    const a=engine.api,o=a.модель('test-rig','сервопривод-edit.obj',0,0,8,2,'#ffffff'),peer=a.модель('peer','сервопривод-edit.obj',0,0,9,2);a.слой_аниматора(peer,'основной','удар',1,null,false,0);
    a.слой_аниматора(o,'основной','покой',1,null,false,0);
    a.переход_костей(o,'бег',.5,false,0);engine.update(.25);
    const half=a.поза_кости(o,'плечо').поворот[2];engine.update(.25);const full=a.поза_кости(o,'плечо').поворот[2];
    a.слой_аниматора(o,'основной','бег',1,null,false,-1);a.время_аниматора(o,'основной',.75);engine.update(.25);const reverse=a.время_аниматора(o,'основной');
    a.слой_аниматора(o,'основной','бег',1,null,false,1);a.корневое_движение(o,true);const origin=o.х;engine.update(.5);
    const root=o.х-origin,rootPose=a.поза_кости(o,'корень').точка;
    a.корневое_движение(o,false);a.слой_аниматора(o,'основной','покой',1,null,false,0);
    a.ик_кости(o,'кисть','плечо',[-.1,.4,0],1,false);
    const ik=a.поза_кости(o,'кисть').точка;
    a.ик_кости(o,'кисть','плечо',null);a.поза_кости(o,'плечо',[0,0,30],null,1);
    const manual=a.поза_кости(o,'плечо').поворот[2];
    return {half,full,reverse,root,rootPose,ik,manual,peer:a.поза_кости(peer,'плечо').поворот[2]};
   });
   near(proof.half,45);near(proof.full,90);near(proof.reverse,.5);near(proof.root,.4);near(proof.rootPose[0],-.4);near(proof.ik[0],-.1);near(proof.ik[1],.4);near(proof.manual,30);near(proof.peer,-90);
   const html=await p.evaluate(()=>gameHTML()),file=path.join(temp,'servo-'+mode+'.html');await fs.writeFile(file,html);
   const web=await browser.newPage({viewport:{width:1280,height:800}});await web.goto(pathToFileURL(file).href);await web.locator('#gameStart').click();await play(web);await web.close();
   assert.deepEqual(errors,[]);console.log(mode,'Servo rig PASS:',JSON.stringify({gameplay,proof}));
  }finally{await app?.close();app=null;await browser.close()}
 }}finally{await fs.rm(temp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
