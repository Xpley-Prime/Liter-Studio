const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{let b;try{b=await chromium.launch({channel:'msedge',headless:true})}catch{b=await chromium.launch({channel:'chrome',headless:true})}try{
 const p=await b.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
 await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
 await p.evaluate(()=>{load('x=0\nпри "q"\n x+=1\nконец','keys.ter');run();cancelAnimationFrame(raf);scene.focus();document.dispatchEvent(new KeyboardEvent('keydown',{key:'й',code:'KeyQ',bubbles:true}));loop(performance.now()+16);cancelAnimationFrame(raf)});
 assert.equal(await p.evaluate(()=>rt.globals.x),1);
 await p.evaluate(()=>document.dispatchEvent(new KeyboardEvent('keyup',{key:'q',code:'KeyQ',bubbles:true})));
 assert.equal(await p.evaluate(()=>engine.keys.has('q')),false);
 await p.evaluate(()=>{code.focus();code.dispatchEvent(new KeyboardEvent('keydown',{key:'й',code:'KeyQ',bubbles:true}))});
 assert.equal(await p.evaluate(()=>engine.keys.has('q')),false);
 await p.evaluate(()=>{scene.requestPointerLock=()=>Promise.reject(Error('denied'));engine.api.меню(true);engine.api.меню(false)});
 await p.waitForFunction(()=>$('overlay').textContent.includes('восстановить'));
 console.log('PASS physical KeyQ with Russian character, layout change on release, text input isolation, rejected pointer-lock guidance');
 await p.evaluate(async()=>{stop();dirty10=false;const id=newId10();await library10.put({id,name:'Focus test',updated:Date.now(),project:{version:2,name:'main.ter',code:'пиши 1',assets:[],scripts:[],controls:[]}});activateWork11('Проекты');await catalogOpen10(id);await library10.del(id)});
 assert.equal(await p.evaluate(()=>document.activeElement===code&&!code.readOnly&&!code.disabled&&code.getBoundingClientRect().width>0),true);
 await p.keyboard.press('Control+End');await p.keyboard.insertText('\nпиши 2');assert.match(await p.locator('#code').inputValue(),/пиши 2$/);
 assert.equal(await p.evaluate(()=>!!$('workspaceProgress12')?.open),false);
 console.log('PASS catalog workspace -> open -> visible editable code -> actual keyboard insertion');
 await p.evaluate(()=>{window.restoreBefore12=code.value;window.decodeBefore12=decodeAsset;window.failCount12=0;decodeAsset=async(...args)=>{if(!window.failCount12++)throw Error('test decoder failure');return window.decodeBefore12(...args)};window.restoreAttempt12=restoreProject({version:2,name:'retry.ter',code:'пиши 77',assets:[{name:'plane.obj',kind:'model',data:'v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n'}],scripts:[],controls:[]})});
 await p.locator('#workspaceError12').waitFor({state:'visible'});assert.equal(await p.evaluate(()=>code.value===window.restoreBefore12),true);await p.locator('#workspaceError12 [data-retry]').click();await p.evaluate(async()=>{await window.restoreAttempt12;decodeAsset=window.decodeBefore12});assert.equal(await p.locator('#code').inputValue(),'пиши 77');assert.equal(await p.evaluate(()=>workspaceBusy12),false);
 console.log('PASS failed decoding preserves prior project; visible retry completes actual load');
 await p.evaluate(()=>{dirty10=false;activateWork11('Проекты')});await p.locator('#projectNew10').click();await p.locator('#nameValue').fill('Новый проект P0');await p.locator('#nameValue').press('Enter');await p.waitForFunction(()=>settings10.workspace==='Код'&&document.activeElement===code&&!workspaceBusy12);await p.keyboard.press('Control+End');await p.keyboard.insertText('пиши 123');assert.match(await p.locator('#code').inputValue(),/пиши 123$/);console.log('PASS actual New Project dialog, catalog write, workspace activation and keyboard entry');
 const audio=await p.evaluate(async()=>{
  const RealAudio=window.Audio,created=[];window.Audio=class {constructor(src){this.src=src;this.currentTime=0;created.push(this)}async play(){this.paused=false}pause(){this.paused=true}removeAttribute(){this.src=''}load(){}};
  try{await preview12.play({name:'a',data:'a'});await preview12.play({name:'a',data:'a'});const repeated=created.length;await preview12.play({name:'b',data:'b'});const previousStopped=created[0].paused&&!created[0].src;preview12.pause();const paused=created[1].paused;activateWork11('Звук');await preview12.play({name:'c',data:'c'});activateWork11('Код');return {repeated,previousStopped,paused,stopped:preview12.audio===null&&created.at(-1).paused}}finally{window.Audio=RealAudio;preview12.stop()}
 });assert.deepEqual(audio,{repeated:1,previousStopped:true,paused:true,stopped:true});
 console.log('PASS audio lifecycle with instrumented Audio: repeated play, replacement, pause, workspace exit disposal');
 const race=await p.evaluate(async()=>{
  const RealAudio=window.Audio;let rejectOld,old;window.Audio=class {constructor(src){this.src=src}play(){if(this.src==='slow'){old=this;return new Promise((_,reject)=>rejectOld=reject)}this.paused=false;return Promise.resolve()}pause(){this.paused=true}removeAttribute(){this.src=''}load(){}};
  try{const pending=preview12.play({name:'old',data:'slow'});await preview12.play({name:'new',data:'fast'});rejectOld(Error('late rejection'));await pending;return preview12.name==='new'&&!preview12.audio.paused&&old.paused}finally{preview12.stop();window.Audio=RealAudio}
 });assert.equal(race,true);console.log('PASS late rejection from disposed audio cannot stop replacement');
 assert.deepEqual(errors,[]);
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
