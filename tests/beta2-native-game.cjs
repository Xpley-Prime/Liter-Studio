'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{_electron:electron}=require('./studio-playwright.cjs'),{createHash}=require('node:crypto'),{execFileSync}=require('node:child_process');
const {launchPortable}=require('./native-portable-run.cjs');
const code='меню(да)\nкамера(0,2,-7,0,-10)\nпол("поле",0,-0.5,3,8,8,"серый")\nкуб("груз",0,0,3,1,1,1,"зелёный")\nсчёт=0\nгуи_кнопка("go","Вперёд",5,10,35,14,"зелёный")\nгуи_текст("score","Счёт: 0",48,10,45,14,"белый")\nпри "гуи:go"\n    счёт+=1\n    двигай("груз",1,0,0)\n    гуи("score").текст=формат("Счёт: {0}",счёт)\nконец\n';
const settings={title:'Контрольная игра Литер',description:'Проверка настоящих игровых бинарников',version:'2.3.1',versionCode:20301,id:'org.liter.exportshowcase',width:960,height:600,orientation:'landscape',quality:'low',fixedAspect:true,fullscreen:false,loadingText:'Загрузка контрольной игры…',icon:'game-icon.png',iconMode:'crop'};
const sha=b=>createHash('sha256').update(b).digest('hex');
(async()=>{
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-native-game-')),dest=path.resolve(process.env.LITER_NATIVE_OUTPUT||path.join(tmp,'output')),target=process.argv.includes('--android')?'android':process.argv.includes('--kit')?'kit':'win';await fs.mkdir(dest,{recursive:true});
 let studio,game,output,root;const errors=[],existing=process.env.LITER_NATIVE_EXISTING_EXE;
 try{
  if(existing){assert.equal(target,'win');output=path.resolve(existing);root=path.dirname(output);assert.equal(path.dirname(root),dest);assert.equal(path.basename(output),'LiterGame.exe')}
  else{
  const installed=process.env.LITER_TEST_INSTALLED_EXE;studio=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--user-data-dir='+path.join(tmp,'studio-profile'),'--disable-gpu'],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});const p=await studio.firstWindow();p.setDefaultTimeout(20000);await studio.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1400,900));p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const icon=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#122832';g.fillRect(0,0,256,256);g.fillStyle='#ffc13b';g.fillRect(32,32,192,192);g.fillStyle='#16482e';g.fillRect(64,64,128,128);g.fillStyle='#ffffff';g.fillRect(96,96,64,64);return c.toDataURL('image/png')});
  const project={version:2,name:'Контрольная игра.ter',code,active:'',scripts:[],controls:[],assets:[{name:'game-icon.png',kind:'image',data:icon}],exportSettings58:{...settings,target}};
  await p.evaluate(q=>restoreProject(q),project);
  // Real Studio run before packaging: do not spend build resources on an invalid test game.
  await p.locator('#run').click();await p.waitForFunction(()=>running&&engine.api.есть('груз'));await p.locator('[data-widget="go"]').click();await p.waitForFunction(()=>engine.api.объект('груз').х===1&&rt.globals.счёт===1);await p.locator('#stop').click();await p.waitForFunction(()=>!running);
  await studio.evaluate(({dialog},dest)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[dest]})},dest);
  await p.locator('[data-menu11="Файл"]').click();await p.locator('#nativeExport').click();assert.equal(await p.locator('#buildName').inputValue(),settings.title);assert.equal(await p.locator('#buildId').inputValue(),settings.id);
  await p.locator(target==='win'?'#buildWin':target==='android'?'#buildAndroid':'#buildKit').click();
  await p.waitForFunction(()=>!$('buildWin').disabled&&/^(Готово: |Ошибка: |Отменено)/.test($('buildStatus').textContent),null,{timeout:600000});
  const status=await p.locator('#buildStatus').innerText();if(!status.startsWith('Готово: ')){let log=await p.locator('#buildLog').innerText().catch(()=>'<no log>');throw Error(status+'\n'+log.slice(-2500))}
  assert.deepEqual(errors,[]);output=status.slice('Готово: '.length);root=target==='kit'?output:path.dirname(output);assert.equal(path.dirname(root),dest);assert.match(path.basename(root),/^Liter-build-/);
  }
  let html,png;if(target==='android'){
   html=await fs.readFile(path.join(root,'android','app/src/main/assets/game.html'));png=await fs.readFile(path.join(root,'android','app/src/main/res/mipmap/liter_game_launcher.png'));
   const manifest=await fs.readFile(path.join(root,'android','app/src/main/AndroidManifest.xml'),'utf8'),gradle=await fs.readFile(path.join(root,'android','app/build.gradle'),'utf8');assert.ok(manifest.includes(settings.title)&&manifest.includes('android:icon="@mipmap/liter_game_launcher"'));assert.ok(gradle.includes(settings.id)&&gradle.includes(settings.version));await assert.rejects(fs.stat(path.join(root,'windows')));
  }else{
   html=await fs.readFile(path.join(root,'windows','game.html'));let pack=JSON.parse(await fs.readFile(path.join(root,'windows','package.json'),'utf8'));assert.equal(pack.version,settings.version);assert.equal(pack.build.productName,settings.title);assert.equal(pack.build.appId,settings.id);png=await fs.readFile(path.join(root,'windows','icon.png'));
   if(target==='win'&&!existing)await assert.rejects(fs.stat(path.join(root,'android')));
  }assert.equal(png.readUInt32BE(16),256);assert.equal(png.readUInt32BE(20),256);
  const result={target,root,gameHtmlSha256:sha(html),iconSha256:sha(png),settings,verified:[existing?'verification of previously built Studio EXE (no rebuild)':'real Studio export UI + IPC','actual native kit files/metadata/icon']};
  if(target==='win'){
   const b=await fs.readFile(output);assert.equal(b.toString('ascii',0,2),'MZ');const pe=b.readUInt32LE(0x3c);assert.equal(b.toString('latin1',pe,pe+4),'PE\x00\x00');assert.ok(b.length>1000000);
   result.artifact=output;result.size=b.length;result.sha256=sha(b);
   const icoScript="[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false); Add-Type -AssemblyName System.Drawing; $ico=[System.Drawing.Icon]::ExtractAssociatedIcon($env:LITER_GAME_EXE); $bmp=$ico.ToBitmap(); try { $pixels=@(); foreach($x in 0.05,0.20,0.30,0.50){$p=$bmp.GetPixel([int]($x*($bmp.Width-1)),[int](0.50*($bmp.Height-1)));$pixels+=,@($p.R,$p.G,$p.B,$p.A)}; [pscustomobject]@{pixels=$pixels;product=(Get-Item -LiteralPath $env:LITER_GAME_EXE).VersionInfo.ProductName;size=$bmp.Width}|ConvertTo-Json -Compress -Depth 4 }finally{$bmp.Dispose();$ico.Dispose()}";
   const actualIcon=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',icoScript],{encoding:'utf8',windowsHide:true,env:{...process.env,LITER_GAME_EXE:output}}));let [dark,gold,green,white]=actualIcon.pixels;assert.equal(actualIcon.product,settings.title);
   assert.ok(dark[2]>dark[0]&&gold[0]>150&&gold[1]>90&&gold[2]<120&&green[1]>green[0]*1.4&&white[0]>200&&white[1]>200&&white[2]>200,JSON.stringify(actualIcon));
   result.actualIcon=actualIcon;result.verified.push('real EXE associated icon pixels match user-provided image');
   console.log('Windows portable built: '+b.length+' bytes; launching actual EXE...');
   game=await launchPortable(output,dest);
   const g=game.page;g.setDefaultTimeout(20000);g.on('pageerror',e=>errors.push(e.message));g.on('dialog',d=>d.accept());assert.equal(await g.title(),settings.title);assert.equal(await g.locator('meta[name="liter-game-version"]').getAttribute('content'),settings.version);await g.locator('#gameStart').click();await g.waitForFunction(()=>running&&engine.api.есть('груз'));await g.locator('[data-widget="go"]').click();await g.locator('[data-widget="go"]').click();await g.waitForFunction(()=>engine.api.объект('груз').х===2&&rt.globals.счёт===2);
   const security=await game.main('(()=>{const p=win.webContents.getLastWebPreferences();return {sandbox:p.sandbox,contextIsolation:p.contextIsolation,nodeIntegration:p.nodeIntegration,webSecurity:p.webSecurity,width:win.getBounds().width,height:win.getBounds().height}})()');
   assert.deepEqual(security,{sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,width:960,height:600});assert.equal(await g.evaluate(()=>typeof require),'undefined');
   await game.main('win.minimize()');await g.waitForFunction(()=>gamePaused63()&&gameClock63.reasons.has('native:background'),null,{polling:100});const clockBefore=await g.evaluate(()=>gameClock63.elapsed);await new Promise(r=>setTimeout(r,300));assert.equal(await g.evaluate(()=>gameClock63.elapsed),clockBefore);
   await game.main('win.restore()');await g.waitForFunction(t=>!gamePaused63()&&gameClock63.elapsed>t,clockBefore);await g.locator('[data-widget="go"]').click();await g.waitForFunction(()=>engine.api.объект('груз').х===3&&rt.globals.счёт===3);
   result.verified.push('native minimize pauses clock, restore preserves gameplay');assert.deepEqual(errors,[]);result.verified.push('launched actual portable EXE','real gameplay two clicks object x=2 score=2','sandbox/context isolation and no Node globals','title/version/window size');result.security=security;
  }else if(target==='android'){let b=await fs.readFile(output);assert.equal(b.toString('ascii',0,2),'PK');assert.ok(b.length>10000);result.artifact=output;result.size=b.length;result.sha256=sha(b);result.verified.push('actual assembled APK, not emulator acceptance')}
  await fs.writeFile(path.join(dest,'native-'+target+'.json'),JSON.stringify(result,null,2));console.log('Native '+target+' PASS: '+result.verified.join('; '));
 }finally{await game?.close();await studio?.close();await fs.rm(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
})().catch(e=>{console.error(e);process.exitCode=1});
