'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl','--mute-audio']});
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-cancel-')),errors=[];
 const project=JSON.parse(await fs.readFile('EXAMPLES/OBSERVATORY.terproj','utf8'));
 project.code+='\nгуи_кнопка("отмена","Остаться",4,40,65,15)\nпри "гуи:отмена"\n    принят = перейти_в_сцену("Первый зал")\n    отменён = отменить_переход()\n    повтор = отменить_переход()\nконец\n';
 async function verify(p,label){
  const button=n=>p.locator('[data-widget="'+n+'"]');
  await button('отмена').click();
  await p.waitForFunction(()=>rt.globals.отменён===true);
  assert.deepEqual(await p.evaluate(()=>[rt.globals.принят,rt.globals.повтор,engine.api.загрузка_сцены()]),[true,false,null]);
  // Trigger a lost transfer while the real compiler is running.
  const failed=await p.evaluate(()=>{
   const a=engine.api;
   a.перейти_в_сцену('Первый зал');
   const request=pendingScene28;
   request.worker.dispatchEvent(new MessageEvent('messageerror'));
   return [request.ready,request.abort.signal.aborted,request.worker,request.url,request.workerTimer]
  });
  assert.deepEqual(failed,[true,true,null,null,null]);
  await p.waitForFunction(()=>pendingScene28===null);
  await button('вход').click();await button('дальше').waitFor();
  const stats=await p.evaluate(async()=>{
   const a=engine.api,scene=a.текущая_сцена(),live=rt,key=a.ресурс_сцены('экспонат.obj');
   const old=residentSceneAssets30.get(key),crystal=a.объект('кристалл');
   const terminated=new Set(),released=new Set();
   let double=0,busy=0,cancelled=0,stale=0;
   const terminate=Worker.prototype.terminate,revoke=URL.revokeObjectURL;
   Worker.prototype.terminate=function(){
    if(terminated.has(this))double++;
    terminated.add(this);return terminate.call(this)
   };
   URL.revokeObjectURL=function(url){
    if(released.has(url))double++;
    released.add(url);return revoke.call(this,url)
   };
   try{
    let late;
    for(let i=0;i<64;i++){
     if(!a.перейти_в_сцену('Второй зал',[i]))throw Error('queue stayed busy');
     const req=pendingScene28;
     if(!a.перейти_в_сцену('Второй зал'))busy++;
     if(late){
      late({data:{error:'late response'}});
      if(pendingScene28===req&&!req.error)stale++;
     }
     late=req.worker.onmessage;
     if(a.отменить_переход()&&!a.отменить_переход()&&!req.worker&&!req.url&&req.workerTimer===null&&req.abort.signal.aborted)cancelled++;
     if(i%8===7)await new Promise(r=>requestAnimationFrame(r));
    }
    await new Promise(r=>requestAnimationFrame(r));
    return {busy,cancelled,stale,double,terminated:terminated.size,released:released.size,
     same:scene===a.текущая_сцена()&&live===rt&&old===residentSceneAssets30.get(key)&&crystal===a.объект('кристалл')&&!a.есть('пирамида')&&!pendingScene28}
   }finally{Worker.prototype.terminate=terminate;URL.revokeObjectURL=revoke}
  });
  assert.deepEqual(stats,{busy:64,cancelled:64,stale:63,double:0,terminated:64,released:64,same:true});
  // Let a real worker finish and cancel after compilation but before commit.
  const prepared=await p.evaluate(async()=>{
   const a=engine.api;
   gamePauseReason63('script',true);
   try{
    a.перейти_в_сцену('Второй зал');
    const req=pendingScene28;
    const end=performance.now()+5000;
    while(!req.ready&&performance.now()<end)await new Promise(r=>setTimeout(r,10));
    return [!!req.ast,req.assets?.size,req.workerTimer,a.отменить_переход(),a.есть('кристалл')]
   }finally{gamePauseReason63('script',false)}
  });
  assert.deepEqual(prepared,[true,1,null,true,true]);
  await button('дальше').click();await button('выход').waitFor();
  assert.deepEqual(await p.evaluate(()=>[engine.api.есть('кристалл'),engine.api.есть('пирамида'),residentSceneAssets30.size]),[true,true,2]);
  await button('выход').click();await button('вход').waitFor();
  assert.equal(await p.evaluate(()=>residentSceneAssets30.size),0);
  console.log(label,JSON.stringify(stats),'messageerror, retry, prepared cancellation, committed transfer PASS')
 }
 try{
  const p=await browser.newPage();p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(async data=>{await restoreProject(data);run()},project);
  await verify(p,'Studio');
  const file=path.join(dir,'game.html');await fs.writeFile(file,await p.evaluate(()=>gameHTML()));
  const game=await browser.newPage();game.on('pageerror',e=>errors.push(e.message));
  await game.goto(pathToFileURL(file).href);await game.locator('#gameStart').click();
  await verify(game,'HTML');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();await fs.rm(dir,{recursive:true,force:true})}
})().catch(err=>{console.error(err);process.exitCode=1});
