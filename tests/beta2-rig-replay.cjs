'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
const project=JSON.parse(require('node:fs').readFileSync('EXAMPLES/SERVO_RIG.terproj','utf8'));
project.code=[
 'камера(0,0,0)','меню(да)','р=модель("рычаг","сервопривод.obj",0,0,4,2)',
 'м=шар("индикатор",0,0,4,.1,"красный")','к_кости(м,р,"кисть")',
 'анимация_костей(р,"покой",да)','слой_аниматора(р,"жест","удар",1,["плечо"],нет,1,0)',
 'гуи_кнопка("restart","Сменить основной клип",10,70,55,14,"синий")',
 'гуи_кнопка("replay","Повтор",66,70,28,14,"зелёный")',
 'готов=нет','повторено=нет','при "гуи:restart"',' анимация_костей(р,"покой",нет)',' сохранён=вес_аниматора(р,"жест")',' готов=да','конец',
 'при "гуи:replay"',' анимация_костей(р,"покой",нет)',' фаза=время_аниматора(р,"основной")',' повторено=да','конец'
].join('\n');
async function play(p){
 await p.waitForFunction(()=>running&&rt.globals.м?.у<-.75);
 await p.locator('[data-widget="restart"]').click();
 await p.waitForFunction(()=>!running||rt.globals.готов||$('log').innerText.includes('Ошибка'));
 assert.ok(await p.evaluate(()=>rt?.globals.готов&&rt.globals.сохранён===1),await p.locator('#log').innerText());
 await p.waitForFunction(()=>engine.api.время_аниматора('рычаг','основной')===1);
 await p.locator('[data-widget="replay"]').click();await p.waitForFunction(()=>rt.globals.повторено);
 assert.equal(await p.evaluate(()=>rt.globals.фаза),0);
 assert.ok(await p.evaluate(()=>Math.abs(rt.globals.м.у+.8)<.001))
}
(async()=>{
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-rig-replay-')),b=await chromium.launch({channel:'msedge',args:['--disable-webgl']});
 try{
  const p=await b.newPage({viewport:{width:1440,height:910}});p.setDefaultTimeout(7500);await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);await p.evaluate(q=>restoreProject(q),project);
  for(let i=0;i<2;i++){await p.locator('#run').click();await play(p);await p.locator('#stop').click()}
  const file=path.join(tmp,'rig.html');await fs.writeFile(file,await p.evaluate(()=>gameHTML()));await p.goto(pathToFileURL(file).href);await p.locator('#gameStart').click();await play(p);
  console.log('BUG-007: independent masked layer, bone attachment, replay of finished clip, Studio restart and exported HTML PASS')
 }finally{await b.close();await fs.rm(tmp,{recursive:true,force:true,maxRetries:4})}
})().catch(err=>{console.error(err);process.exitCode=1});
