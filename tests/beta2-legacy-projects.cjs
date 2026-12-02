const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fixtureDir=process.argv[2],reportFile=process.argv[3];
if(!fixtureDir)throw Error('Укажите каталог исходных игровых .terproj');
const cases={
 AetherBlade:async page=>{
  const before=await page.evaluate(()=>rt.globals.выносливость);
  await page.keyboard.press('q');
  await page.waitForFunction(before=>rt.globals.выносливость<before,before,{timeout:8000});
  return 'Клавиша Q израсходовала выносливость на рывок.';
 },
 'MidnightShow_1.3':async page=>{
  await page.locator('[data-widget="new"]').click();
  await page.waitForFunction(()=>rt.globals.режим===1);
  const before=await page.evaluate(()=>rt.globals.левая);
  await page.locator('[data-widget="doorL"]').click();
  await page.waitForFunction(before=>rt.globals.левая!==before,before);
  return 'Через меню начата ночь, кнопка двери изменила её состояние.';
 },
 Station09:async page=>{
  const before=await page.evaluate(()=>rt.globals.отсечение);
  await page.keyboard.press('F3');
  await page.waitForFunction(before=>rt.globals.отсечение!==before,before,{timeout:8000});
  return 'Клавиша F3 переключила отсечение в запущенной сцене.';
 },
 Threshold:async page=>{
  await page.locator('[data-widget="settings"]').click();
  await page.waitForFunction(()=>rt.globals.режим===1);
  const sound=await page.evaluate(()=>rt.globals.звук_вкл);
  await page.locator('[data-widget="sound"]').click();
  await page.waitForFunction(sound=>rt.globals.звук_вкл!==sound,sound);
  await page.locator('[data-widget="back"]').click();
  await page.waitForFunction(()=>rt.globals.режим===0);
  return 'Настройки открыты, звук переключён, возвращено главное меню.';
 }
};
(async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'liter-legacy-export-'));
 const b=await chromium.launch({channel:'msedge',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const report={sourceSha256:crypto.createHash('sha256').update(fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n')).digest('hex'),sha:require('node:child_process').execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),renderer:'Chromium WebGL SwiftShader',games:[]};
 try{
  for(const [name,play] of Object.entries(cases)){
   const context=await b.newContext({viewport:{width:1050,height:720}}),entry={name,errors:[],pass:false};
   try{
    const page=await context.newPage();page.setDefaultTimeout(12000);
    page.on('pageerror',e=>entry.errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve('index.html')).href);
    await page.waitForFunction(()=>typeof engine!=='undefined'&&engine);
    const bytes=fs.readFileSync(path.resolve(fixtureDir,name+'.terproj'));
    entry.projectSha256=crypto.createHash('sha256').update(bytes).digest('hex');
    const html=await page.evaluate(async p=>{await restoreProject(p);return gameHTML()},JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/,'')));
    const filename=path.join(directory,name+'.html');fs.writeFileSync(filename,html);
    await page.goto(pathToFileURL(filename).href);await page.locator('#gameStart').click();
    await page.waitForFunction(()=>running&&profiler20.snapshot().samples>=20,null,{timeout:45000});
    entry.scenario=await play(page);
    const state=await page.evaluate(()=>({running,frames:profiler20.snapshot().samples,objects:engine.count,mode:engine.api.статистика_сцены().режим}));
    Object.assign(entry,state);assert.ok(state.running&&state.frames>=20&&state.objects>0);assert.equal(state.mode,'WebGL');assert.deepEqual(entry.errors,[]);
    entry.pass=true;
   }catch(e){entry.failure=e.message}
   finally{await context.close()}
   report.games.push(entry);console.log(name,entry.pass,entry.scenario||entry.failure);
  }
 }finally{await b.close();fs.rmSync(directory,{recursive:true,force:true});if(reportFile)fs.writeFileSync(reportFile,JSON.stringify(report,null,2))}
 if(!report.games.every(g=>g.pass))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
