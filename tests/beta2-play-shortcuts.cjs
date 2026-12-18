'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 try{
  const p=await b.newPage({viewport:{width:1270,height:840},deviceScaleFactor:1.25});
  const downloads=[],errors=[];
  p.on('download',d=>downloads.push(d.suggestedFilename()));p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const game=['w','a','s','d','e','f6','f5','f1','f3'].map(k=>'при "'+k+'"\n счет+=1\nконец').join('\n');
  const source='счет=0\n'+game;
  await p.evaluate(s=>load(s,'ввод.ter'),source);
  await p.click('#run');await p.waitForFunction(()=>running&&!rt.initializing);
  await p.focus('#scene');
  for(const key of ['w','a','s','d','e','F6','F5','F1','F3'])await p.keyboard.press(key);
  await p.waitForFunction(()=>running&&rt.globals.счет===9,null,{timeout:5000});
  // Ctrl+S is delivered to the game as S and must not invoke Studio Save.
  await p.keyboard.press('Control+s');
  await p.waitForFunction(()=>running&&rt.globals.счет===10,null,{timeout:5000});
  await p.keyboard.press('Control+Enter');
  assert.deepEqual(await p.evaluate(()=>[running,code.value,rt.globals.счет,$('docs').open]),[true,source,10,false]);
  await p.keyboard.press('Control+Shift+F6');
  await p.waitForFunction(()=>!running&&rt===null&&document.activeElement===code,null,{timeout:5000});
  const lines=Array.from({length:5000},(_,i)=>'х='+i+' # кириллица'),long=lines.join('\n');
  await p.evaluate(s=>{load(s,'длинный.ter');code.focus()},long);
  await p.keyboard.press('Control+End');await p.keyboard.press('Home');
  await p.keyboard.insertText('я');
  await p.waitForTimeout(300);
  const r=await p.evaluate(()=>[code.value.split('\n').at(-1),code.selectionStart,code.scrollTop,$('highlight').scrollTop,$('nums').scrollTop]);
  assert.equal(r[0],'я'+lines.at(-1));assert.equal(r[1],long.lastIndexOf('\n')+2);
  assert.ok(r[2]>5000&&Math.abs(r[2]-r[3])<=2&&Math.abs(r[2]-r[4])<=2,JSON.stringify(r));
  assert.deepEqual(downloads,[]);assert.deepEqual(errors,[]);
  console.log('T19 PASS: Play WASD/E/F6/F5/F1/F3, no Ctrl+S or Ctrl+Enter side effects, emergency Stop, line 5000 selection and scroll at 125% DPI',JSON.stringify(r));
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
