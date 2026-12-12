'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('./studio-playwright.cjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const script='меню(да)\nпол("земля",0,0,0,40,40,"серый")\nигрок(0,1.7,0,4)\nкуб("ориентир",0,1,6,1,2,1,"красный")\nдействие("ход",["w","arrowup"])\nнажЭ=0\nнажК=0\nотпЭ=0\nотпК=0\nудерж=нет\nшН=0\nшО=0\nфН=0\nфО=0\nмН=0\nмО=0\nпри "w"\n    если нажата("w") и действие_нажато("ход")\n        нажЭ+=1\n    конец\nконец\nпри "отпущена:w"\n    если отпущена("w") и действие_отпущено("ход")\n        отпЭ+=1\n    конец\nконец\nпри "shift"\n    шН+=1\nконец\nпри "отпущена:shift"\n    шО+=1\nконец\nпри "f6"\n    если нажата("f6")\n        фН+=1\n    конец\nконец\nпри "отпущена:f6"\n    если отпущена("f6")\n        фО+=1\n    конец\nконец\nпри "мышь1"\n    мН+=1\nконец\nпри "отпущена:мышь1"\n    мО+=1\nконец\nкадр\n    если нажата("w")\n        нажК+=1\n    конец\n    если отпущена("w")\n        отпК+=1\n    конец\n    удерж=действие_удержано("ход")\nконец\n';
const project={version:2,name:'Проверка ввода.ter',code:script,active:'',scripts:[],controls:[],assets:[]};
(async()=>{
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-input65-')),browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});let errors=[],app;
 try{
  let p;if(process.argv.includes('--desktop')){const installed=process.env.LITER_TEST_INSTALLED_EXE;app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--user-data-dir='+path.join(tmp,'profile'),'--disable-gpu'],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});p=await app.firstWindow();await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1400,900))}
  else{p=await browser.newPage({viewport:{width:1400,height:900}});await p.goto(pathToFileURL(path.resolve('index.html')).href)}
  p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
  await p.evaluate(()=>{window.testPads65=[{index:0,connected:true,axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))}];Object.defineProperty(navigator,'getGamepads',{value:()=>testPads65,configurable:true})});await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);await p.evaluate(q=>restoreProject(q),project);await p.locator('#run').click();await p.waitForFunction(()=>running&&!padNeutral65);
  const state=()=>p.evaluate(()=>({press:rt.globals.нажЭ,pressFrame:rt.globals.нажК,release:rt.globals.отпЭ,releaseFrame:rt.globals.отпК,held:rt.globals.удерж}));
  const waitCounts=async(press,release,held)=>p.waitForFunction(([a,b,h])=>rt.globals.нажЭ===a&&rt.globals.нажК===a&&rt.globals.отпЭ===b&&rt.globals.отпК===b&&rt.globals.удерж===h,[press,release,held]);
  const key=(type,code,key)=>p.evaluate(({type,code,key})=>scene.dispatchEvent(new KeyboardEvent(type,{code,key,bubbles:true,cancelable:true})),{type,code,key});
  // Real physical-code dispatch with simulated Russian key value (not a physical Russian keyboard).
  await key('keydown','KeyW','ц');await waitCounts(1,0,true);await sleep(100);assert.deepEqual(await state(),{press:1,pressFrame:1,release:0,releaseFrame:0,held:true});assert.equal(await p.evaluate(()=>engine.api.нажата('w')),false);
  await key('keyup','KeyW','ц');await waitCounts(1,1,false);await sleep(100);assert.equal(await p.evaluate(()=>engine.api.отпущена('w')),false);
  // Actual browser keyboard events; repeated keydown cannot create a second edge.
  await p.keyboard.down('w');await waitCounts(2,1,true);await p.keyboard.down('w');await sleep(100);assert.equal((await state()).press,2);
  // A virtual gamepad shares the same action. Releasing the keyboard must not release the key.
  await p.evaluate(()=>testPads65[0].axes[1]=-1);await p.waitForFunction(()=>padHeld.has('pad:0|w'));await p.keyboard.up('w');await sleep(100);assert.deepEqual(await state(),{press:2,pressFrame:2,release:1,releaseFrame:1,held:true});
  await p.evaluate(()=>testPads65[0].axes[1]=0);await waitCounts(2,2,false);
  // Left/right modifiers share a logical token, but have separate physical sources.
  await key('keydown','ShiftLeft','Shift');await key('keydown','ShiftRight','Shift');await p.waitForFunction(()=>rt.globals.шН===1&&engine.api.клавиша('shift'));
  await key('keyup','ShiftLeft','Shift');await sleep(100);assert.equal(await p.evaluate(()=>engine.api.клавиша('shift')&&rt.globals.шО===0),true);
  await key('keyup','ShiftRight','Shift');await p.waitForFunction(()=>rt.globals.шО===1&&!engine.api.клавиша('shift'));
  await p.keyboard.press('F6');await p.waitForFunction(()=>running&&rt.globals.фН===1&&rt.globals.фО===1);
  // Focus reset drops all edges, and a held pad must come back to neutral before new input.
  await p.evaluate(()=>{testPads65[0].axes[1]=-1});await waitCounts(3,2,true);await p.evaluate(()=>window.dispatchEvent(new Event('blur')));await p.waitForFunction(()=>!inputFocused65&&!engine.keys.size&&!engine.released.size&&!rt.globals.удерж);assert.equal((await state()).release,2);
  await p.evaluate(()=>window.dispatchEvent(new Event('focus')));await sleep(150);assert.equal((await state()).held,false);await p.evaluate(()=>testPads65[0].axes[1]=0);await p.waitForFunction(()=>!padNeutral65);
  await p.evaluate(()=>testPads65[0].axes[1]=-1);await waitCounts(4,2,true);await p.evaluate(()=>testPads65[0].axes[1]=0);await waitCounts(4,3,false);
  if(app){assert.deepEqual(errors,[]);console.log('Input devices desktop PASS: released/held/pressed, F6, physical key code, distinct modifier sources, keyboard plus virtual controller union, reset and neutral.');return}
  // Produce the actual game HTML and verify multi-touch on two emulated screen orientations.
  await p.evaluate(async q=>{stop();q.code=q.code.replace('меню(да)','меню(нет)');await restoreProject(q)},project);
  const html=await p.evaluate(()=>gameHTML('web')),file=path.join(tmp,'touch.html');await fs.writeFile(file,html);
  const joystickProject={...project,code:script.replace('меню(да)','меню(нет)\nмобильный_джойстик(да,18,78,24,.12)')+'\nеН=0\nеО=0\nпри "e"\n    еН+=1\nконец\nпри "отпущена:e"\n    еО+=1\nконец\n'};
  await p.evaluate(q=>restoreProject(q),joystickProject);const joystickFile=path.join(tmp,'joystick.html');await fs.writeFile(joystickFile,await p.evaluate(()=>gameHTML('web')));await p.close();
  // Actual Chromium pointer lock and mouse held/released edges in the exported game.
  const desktop=await browser.newPage({viewport:{width:1100,height:750}});desktop.on('pageerror',e=>errors.push(e.message));desktop.setDefaultTimeout(15000);await desktop.goto(pathToFileURL(file).href);await desktop.locator('#gameStart').click();await desktop.waitForFunction(()=>running);
  if(!await desktop.evaluate(()=>document.pointerLockElement===scene))await desktop.locator('#scene').click();
  await desktop.waitForFunction(()=>document.pointerLockElement===scene);
  const mouseStart=await desktop.evaluate(()=>[rt.globals.мН,rt.globals.мО]);await desktop.mouse.down({button:'left'});await desktop.waitForFunction(n=>rt.globals.мН===n+1&&engine.api.клавиша('мышь1'),mouseStart[0]);await desktop.mouse.up({button:'left'});await desktop.waitForFunction(n=>rt.globals.мО===n+1&&!engine.api.клавиша('мышь1'),mouseStart[1]);
  await desktop.evaluate(()=>document.exitPointerLock());await desktop.waitForFunction(()=>document.pointerLockElement===null&&!engine.keys.size);await desktop.close();

  for(const [width,height] of [[900,600],[390,844]]){
   const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,isMobile:true}),g=await context.newPage();g.on('pageerror',e=>errors.push(e.message));g.setDefaultTimeout(15000);await g.goto(pathToFileURL(file).href);await g.locator('#gameStart').click();await g.waitForFunction(()=>running&&engine.api.есть('ориентир'));
   const w=await g.locator('.mobile [data-key="w"]').boundingBox(),sceneBox=await g.locator('#scene').boundingBox();assert.ok(w&&w.width>0&&sceneBox);
   const x=w.x+w.width/2,y=w.y+w.height/2,lx=sceneBox.x+sceneBox.width*.62,ly=sceneBox.y+sceneBox.height*.42;
   const cdp=await context.newCDPSession(g),pos=()=>g.evaluate(()=>engine.api.состояние_камеры()),start=await pos();
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1},{x:lx,y:ly,id:2}]});
   await g.waitForFunction(()=>engine.api.клавиша('w')&&touchLook10!==null);await sleep(250);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y,id:1},{x:lx+48,y:ly+12,id:2}]});
   await g.waitForFunction(start=>{let c=engine.api.состояние_камеры();return Math.abs(c.поворот-start.поворот)>3&&Math.hypot(c.х-start.х,c.з-start.з)>.15},start);
   let moved=await pos();await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await g.waitForFunction(()=>!engine.api.клавиша('w')&&touchLook10===null);assert.equal(await g.evaluate(()=>getSelection().toString()),'');
   console.log('Touch '+width+'x'+height+' PASS: movement '+Math.hypot(moved.х-start.х,moved.з-start.з).toFixed(2)+', look '+(moved.поворот-start.поворот).toFixed(1)+'°, cancel clears both. Emulated, not physical.');
   await g.goto(pathToFileURL(joystickFile).href);await g.locator('#gameStart').click();await g.waitForFunction(()=>running&&engine.api.мобильный_джойстик().включен);await g.locator('#touchStick65').waitFor();
   assert.equal(await g.locator('.mobile [data-key="w"]').isVisible(),false);assert.equal(await g.locator('.mobile [data-key="e"]').isVisible(),true);
   const stick=await g.locator('#touchStick65').boundingBox(),eb=await g.locator('.mobile [data-key="e"]').boundingBox(),sb=await g.locator('#scene').boundingBox();assert.ok(stick&&stick.width>=56&&eb&&sb);
   const sx=stick.x+stick.width/2,sy=stick.y+stick.height/2,ex=eb.x+eb.width/2,ey=eb.y+eb.height/2,tx=sb.x+sb.width*.62,ty=sb.y+sb.height*.40;
   const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points}),point=(x,y,id)=>({x,y,id});
   await touch('touchStart',[point(sx,sy,11),point(tx,ty,12),point(ex,ey,13)]);
   await g.waitForFunction(()=>engine.api.ось_джойстика().активен&&engine.api.ось_джойстика().у===0&&engine.api.клавиша('e')&&touchLook10!==null&&rt.globals.еН===1);
   await touch('touchMove',[point(sx,sy-stick.height*.20,11),point(tx,ty,12),point(ex,ey,13)]);
   await g.waitForFunction(()=>{const a=engine.api.ось_джойстика();return a.у<-.3&&a.у>-.8&&engine.api.клавиша('w')});
   const snapshot=()=>g.evaluate(()=>({cam:engine.api.состояние_камеры(),t:gameClock63.elapsed,axis:engine.api.ось_джойстика()}));let partialStart=await snapshot();await sleep(300);let partialEnd=await snapshot();
   const speed=(a,b)=>Math.hypot(b.cam.х-a.cam.х,b.cam.з-a.cam.з)/(b.t-a.t);let partialSpeed=speed(partialStart,partialEnd);assert.ok(partialSpeed>1&&partialSpeed<3.5,JSON.stringify({partialSpeed,axis:partialEnd.axis}));
   await touch('touchMove',[point(sx,sy-stick.height*.46,11),point(tx+45,ty+8,12),point(ex,ey,13)]);
   await g.waitForFunction(start=>{const a=engine.api.ось_джойстика(),c=engine.api.состояние_камеры();return a.у<-.95&&Math.abs(c.поворот-start)>3&&engine.api.клавиша('e')},partialEnd.cam.поворот);
   let fullStart=await snapshot();await sleep(200);let fullEnd=await snapshot();let fullSpeed=speed(fullStart,fullEnd);assert.ok(fullSpeed>partialSpeed*1.35&&fullSpeed>3.5,JSON.stringify({partialSpeed,fullSpeed}));
   await touch('touchCancel',[]);await g.waitForFunction(()=>!engine.api.ось_джойстика().активен&&engine.api.ось_джойстика().у===0&&!engine.api.клавиша('w')&&!engine.api.клавиша('e')&&touchLook10===null&&rt.globals.еО===1);
   assert.equal(await g.evaluate(()=>getSelection().toString()),'');console.log('Joystick '+width+'x'+height+' PASS: three touches; analog speed '+partialSpeed.toFixed(2)+'→'+fullSpeed.toFixed(2)+'; independent look + E; cancel resets axis and release edge.');
   await context.close()
  }
  assert.deepEqual(errors,[]);console.log('Input devices PASS: Russian physical codes, real F6, key repeat and release visible in event & frame, keyboard/pad union, two modifiers, focus reset+neutral, actual pointer lock/mouse; two simultaneous emulated touch points and three-finger analog joystick/look/action in landscape & portrait.')
 }finally{await app?.close();await browser.close();await fs.rm(tmp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
