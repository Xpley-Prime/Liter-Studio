'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {topics,lessons}=require('../tools/lessons.cjs');
(async()=>{
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 try{
  const p=await b.newPage({viewport:{width:1500,height:950}}),errors=[];
  p.setDefaultTimeout(7500);
  p.on('pageerror',e=>errors.push(e.message));
  let decline=true;
  p.on('dialog',d=>{
   if(d.type()!=='confirm')errors.push(d.message());
   if(decline)return d.dismiss();
   return d.accept()
  });
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const rows=JSON.parse(lessons());
  assert.equal(rows.length,18);
  assert.equal(await p.locator('#examples optgroup option').count(),18);
  async function select(i){
   await p.locator('[data-menu11="Проект"]').click();
   await p.locator('#examples').selectOption('@lesson/'+topics[i][1]);
  }
  await p.locator('#code').fill('# Черновик');
  await select(0);assert.equal(await p.locator('#code').inputValue(),'# Черновик');decline=false;
  async function open(i){
   await select(i);
   const proj=rows[i].project;
   proj.code=proj.code.replaceAll('\r\n','\n');
   try{await p.waitForFunction(c=>!workspaceBusy12&&code.value===c,proj.code)}
   catch(error){
    console.log(errors,await p.evaluate(c=>[workspaceBusy12,filename,code.value.length,c.length,code.value.slice(0,68),document.querySelector('dialog[open]')?.id,document.activeElement?.id],proj.code));throw error
   }
   const status=await p.evaluate(()=>[LiterAssets.size,scripts.size,dirty10,managedId10]);
   assert.deepEqual(status,[proj.assets.length,proj.scripts.length+1,true,null]);
  }
  for(const [i,row] of rows.entries()){
   console.log(row.file);await open(i);
   if(row.project.addonLock){
    const denied=await p.evaluate(()=>Object.entries(addonLock53()).every(([id,a])=>!isAddonApproved53(id,a)));
    assert.ok(denied);
    await p.evaluate(()=>activateWork11('Аддоны'));
    for(const [id,label] of [['xpley.merchant','Торговец-js'],['xpley.helper','Помощник-liter']]){
     await p.locator('#addonList53 section').filter({hasText:label}).getByRole('button',{name:'Включить / разрешить',exact:true}).click();
     await p.waitForFunction(id=>isAddonApproved53(id,addonLock53()[id]),id);
    }
    await p.evaluate(()=>$('addonDialog53').close());
   }
   await p.evaluate(()=>run());
   await p.waitForTimeout(200);
   assert.ok(await p.evaluate(()=>running),await p.locator('#log').innerText());
   if(i===0){
    const html=await p.evaluate(()=>gameHTML());
    assert.ok(!html.includes('NIGHT_CALL.terproj')&&!html.includes('xpley.merchant'));
    await p.keyboard.press('e');await p.waitForFunction(()=>rt.globals.скорость<0);
   }
   if(i===1){
    const btn=p.locator('[data-widget="взять"]');
    for(let n=0;n<3;n++)await btn.click();
    await p.waitForFunction(()=>rt.globals.масса===10&&engine.api.гуи('итог').текст.endsWith('20'));
   }
   if(i===5||i===9){await p.keyboard.press('e');
    await p.waitForFunction(i=>i===5?rt.globals.голы===1:rt.globals.счёт===1,i)}
   if(i===8){await p.keyboard.press('e');await p.waitForFunction(()=>rt.globals.закрыто&&rt.globals.звонки===3&&engine.api.гуи('пост').текст==='Шаги стихли',null,{timeout:25000})}
   if(i===14){
    assert.equal(await p.evaluate(()=>engine.api.источники_звука().length),0);
    await p.evaluate(()=>{window.voices96=[];const a=engine.api;const timer=setInterval(()=>{
     const voices=a.источники_звука();
     if(voices.length){window.voices96=voices.map(v=>v.файл);clearInterval(timer)}
    },5);setTimeout(()=>clearInterval(timer),5000)});
    await p.keyboard.press('e');
    await p.waitForFunction(()=>window.voices96.includes('звонок.wav'));
   }
   if(i===17){await p.locator('[data-widget="расчёт"]').click();await p.waitForFunction(()=>rt.globals.итог===128)}
   assert.ok(await p.evaluate(()=>running),await p.locator('#log').innerText());
   assert.doesNotMatch(await p.locator('#log').innerText(),/Ошибка (события|кадра|выполнения)/);
   if(i===5&&process.env.LITER_FOOTBALL_PROOF)await p.screenshot({path:process.env.LITER_FOOTBALL_PROOF});
   await p.evaluate(()=>stop());
   assert.deepEqual(errors,[]);
  }
  await open(0);
  await p.locator('#code').fill('# Моя версия');
  await open(0);
  console.log('18 editable projects from Studio menu, change isolation, runtime, permissions and selected game actions PASS');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
