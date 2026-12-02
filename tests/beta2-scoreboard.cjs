const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-score-'));
 try{
  const project=JSON.parse(await fs.readFile('EXAMPLES/SCOREBOARD.terproj','utf8'));
  const p=await browser.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(raw=>restoreProject(raw),project);
  await p.evaluate(()=>run());
  async function play(page){
   const widget=page.locator('[data-widget="счёт"]');
   await widget.locator('canvas').waitFor();
   const before=await widget.evaluate(e=>{
    const c=e.querySelector('canvas'),ctx=c.getContext('2d'),face=[...document.fonts].find(f=>f.family.startsWith('LiterFont_'));
    if(!face||!ctx.font.includes(face.family))throw Error('Табло не использует импортированный шрифт');
    ctx.save();ctx.font='100px '+face.family;const width=ctx.measureText('08').width;ctx.restore();
    return {width,image:c.toDataURL(),face:face.status};
   });
   assert.ok(Math.abs(before.width-160)<1);assert.equal(before.face,'loaded');
   await page.locator('[data-widget="лево"]').click();await page.locator('[data-widget="право"]').click();
   await page.waitForFunction(()=>document.querySelector('[data-widget="счёт"]')?.getAttribute('aria-label')==='1 : 1');
   assert.notEqual(await widget.locator('canvas').evaluate(c=>c.toDataURL()),before.image);
  }
  await play(p);
  const exported=path.join(dir,'match.html');await fs.writeFile(exported,await p.evaluate(()=>gameHTML()));
  const game=await browser.newPage();await game.goto(pathToFileURL(exported).href);await game.locator('#gameStart').click();await play(game);await game.close();
  await p.evaluate(()=>{stop();engine.reset()});assert.equal(await p.evaluate(()=>document.fonts.size),0);
  const raw=project.assets[0],buf=Buffer.from(raw.data.split(',')[1],'base64');
  await p.locator('#assetFiles').setInputFiles({name:'second.ttf',mimeType:'application/octet-stream',buffer:buf});
  await p.waitForFunction(()=>LiterAssets.has('second.ttf')&&!workspaceBusy12);
  assert.equal(await p.evaluate(()=>pack().assets.find(a=>a.name==='second.ttf').data),raw.data);
  assert.equal(await p.evaluate(async()=>{try{await decodeAsset('bad.ttf','font','data:font/ttf;base64,QUJD');return false}catch{return true}}),true);
  await p.evaluate(async()=>{const next=pack();next.code='меню(да)';await restoreProject(next);$('guiEditor').click()});
  await p.locator('#guiType').selectOption('поле');await p.locator('#guiAdd').click();
  const fonts=p.getByLabel('Шрифт',{exact:true});await fonts.selectOption('second.ttf');
  const input=p.locator('#guiPreview [data-widget] input').last();
  assert.match(await input.evaluate(e=>getComputedStyle(e).fontFamily),/LiterFont_/);
  assert.match(await p.evaluate(()=>guiCode()),/second\.ttf/);
  await p.locator('#guiUndo14').click();assert.equal(await fonts.inputValue(),'');
  await p.locator('#guiRedo14').click();assert.equal(await fonts.inputValue(),'second.ttf');
  await p.locator('#guiApply').click();await p.evaluate(()=>run());
  assert.match(await p.locator('#code').inputValue(),/second\.ttf/);
  await p.evaluate(()=>stop());
  const scoped=JSON.parse(await fs.readFile('EXAMPLES/OBSERVATORY.terproj','utf8'));
  scoped.sceneLibrary[0].assets=[raw];scoped.scripts[0][1]=project.code.replace('"цифры.ttf"', 'ресурс_сцены("цифры.ttf")');
  await p.evaluate(raw=>restoreProject(raw),scoped);await p.evaluate(()=>{run();engine.api.перейти_в_сцену('Первый зал')});await play(p);
  await p.evaluate(()=>engine.api.перейти_в_сцену('главная'));await p.locator('[data-widget="вход"]').waitFor();
  assert.equal(await p.evaluate(()=>document.fonts.size),0);
  assert.deepEqual(errors,[]);console.log('Scoreboard PASS: real font metrics, retro pixels, inherited style, clicks, editor + undo, native control, import, project roundtrip, invalid font, standalone HTML, scene lifetime.');
 }finally{await browser.close();await fs.rm(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
