'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
const fixture=require('node:fs').readFileSync('EXAMPLES/VOXEL_WORKSHOP.terproj','utf8');
async function center(p,expected){
 for(let i=0;i<40;i++){let raw=await p.locator('#scene').screenshot();let pixel=await p.evaluate(async b64=>{let im=new Image();im.src='data:image/png;base64,'+b64;await im.decode();let c=document.createElement('canvas');c.width=im.width;c.height=im.height;let g=c.getContext('2d');g.drawImage(im,0,0);return Array.from(g.getImageData(Math.floor(c.width/2),Math.floor(c.height/2),1,1).data)},raw.toString('base64'));
 if(expected===0&&pixel[0]>120&&pixel[0]>pixel[1]*2||expected===1&&pixel[1]>120&&pixel[1]>pixel[0]*2)return pixel;await p.waitForTimeout(40);if(i===39)throw Error('Unexpected central pixel '+pixel)}
}
async function exercise(p,walk){
 await p.waitForFunction(()=>engine.api.статистика_блоков('мастерская').треугольники===24);
 const click=n=>p.getByRole('button',{name:n,exact:true}).click();
 const red=await center(p,0);await click('Разрушить');await p.waitForFunction(()=>rt.globals.после?.блок===3);
 assert.equal(await p.evaluate(()=>rt.globals.удар.з),3);const green=await center(p,1);
 await click('Поставить');await p.waitForFunction(()=>engine.api.получи_блок('мастерская',0,0,4)===2);await center(p,0);
 await click('Восстановить');await p.waitForFunction(()=>rt.globals.сохранён);assert.equal(await p.evaluate(()=>engine.api.получи_блок('мастерская',0,0,3)),2);
 await click('12 288 блоков');await p.waitForFunction(()=>rt.globals.стат?.ячейки===12288);
 const stat=await p.evaluate(()=>rt.globals.стат);assert.deepEqual([stat.чанки,stat.объекты,stat.грани,stat.треугольники,stat.ожидают],[3,3,3584,28,0]);
 await click('Стриминг');await p.waitForFunction(()=>rt.globals.стат?.ячейки===8192);assert.equal(await p.evaluate(()=>rt.globals.стат.треугольники),24);
 await click('Загрузить чанк');await p.waitForFunction(()=>rt.globals.стат?.ячейки===12288);
 assert.equal(await p.evaluate(()=>engine.api.статистика_блоков('объём').ячейки),12288);
 if(walk){
  await click('Пройти стену');await p.waitForFunction(()=>engine.api.глаз().у===1.6);
  await p.locator('#scene').focus();await p.keyboard.down('w');await p.waitForTimeout(1500);await p.keyboard.up('w');
  const stopped=await p.evaluate(()=>engine.api.глаз().з);assert.ok(stopped>3&&stopped<4,JSON.stringify({stopped}));
  await p.keyboard.press('F6');await p.waitForFunction(()=>engine.api.получи_блок('пол',6,2,4)===0);
  await p.keyboard.down('w');await p.waitForTimeout(900);await p.keyboard.up('w');const passed=await p.evaluate(()=>engine.api.глаз().з);assert.ok(passed>4.4,JSON.stringify({passed}));console.log('voxel controller collision:',{stopped,passed});
  await p.evaluate(()=>{engine.api.меню(true)});await click('Очистить');await p.waitForFunction(()=>{try{engine.api.статистика_блоков('мастерская');return false}catch{return true}});
  assert.equal(await p.evaluate(()=>engine.metrics().объекты),0)
 }
 return {red,green,stat};
}
(async()=>{let temp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-voxel-'));
try{for(const mode of ['CPU','WebGL']){
 const b=await chromium.launch({channel:'msedge',args:mode==='CPU'?['--disable-webgl']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{const p=await b.newPage({viewport:{width:1500,height:930}}),errors=[];p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);await p.evaluate(async q=>{await restoreProject(JSON.parse(q));run()},fixture);
 const result=await exercise(p,true);assert.equal(await p.evaluate(()=>engine.metrics().режим),mode==='CPU'?'CPU 3D':'WebGL');
 const html=await p.evaluate(()=>gameHTML()),file=path.join(temp,mode+'.html');await fs.writeFile(file,html);const web=await b.newPage({viewport:{width:1280,height:800}});web.setDefaultTimeout(10000);web.on('pageerror',e=>errors.push(e.message));await web.goto(pathToFileURL(file).href);await web.locator('#gameStart').click();await exercise(web,false);
 assert.deepEqual(errors,[]);console.log(mode,'Voxel game PASS',JSON.stringify(result));
 }finally{await b.close()}
}}finally{await fs.rm(temp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});
