const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium,_electron:electron}=require('playwright-core');
function tone(f,sec,amp){const sr=44100,n=Math.round(sr*sec),b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(Math.sin(2*Math.PI*f*i/sr)*amp*32767),44+i*2);return b}
function readWav(data){const b=Buffer.isBuffer(data)?data:Buffer.from(data.split(',')[1],'base64');assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WAVE');assert.equal(b.readUInt16LE(22),2);assert.equal(b.readUInt32LE(24),44100);assert.equal(b.readUInt16LE(34),16);return {bytes:b,frames:(b.length-44)/4,rms:(start,end,ch)=>{let sum=0,n=0;for(let i=Math.floor(start*44100);i<Math.min(Math.floor(end*44100),(b.length-44)/4);i++){let x=b.readInt16LE(44+i*4+ch*2)/32768;sum+=x*x;n++}return Math.sqrt(sum/n)}}}
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'liter-sound-')),browser=await chromium.launch({channel:'msedge',args:['--disable-webgl','--autoplay-policy=no-user-gesture-required']});let app;
 try{
  let p;if(process.argv.includes('--desktop')){
   const installed=process.env.LITER_TEST_INSTALLED_EXE;app=await electron.launch({executablePath:installed||require('electron'),args:[...(installed?[]:[path.resolve('.')]),'--user-data-dir='+path.join(temp,'profile'),'--autoplay-policy=no-user-gesture-required'],env:{...process.env,ELECTRON_RUN_AS_NODE:undefined}});
   p=await app.firstWindow();await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1500,930));
  }else{p=await browser.newPage({viewport:{width:1500,height:930},acceptDownloads:true});await p.goto(pathToFileURL(path.resolve('index.html')).href)}
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());p.setDefaultTimeout(12000);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);await p.evaluate(()=>activateWork11('Звук'));
  const id=n=>p.locator('#'+n),click=n=>id(n).click(),field=n=>id('soundInspector50').getByLabel(n,{exact:true}),edit=async(n,v)=>{let f=field(n);await f.fill(String(v));await f.press('Tab')},set=async(n,v)=>{let f=id(n);await f.fill(String(v));await f.press('Tab')};
  await p.locator('#assetFiles').setInputFiles([{name:'тон440.wav',mimeType:'audio/wav',buffer:tone(440,2,.4)},{name:'тон880.wav',mimeType:'audio/wav',buffer:tone(880,1,.32)}]);
  await p.waitForFunction(()=>!workspaceBusy12&&LiterAssets.has('тон440.wav')&&LiterAssets.has('тон880.wav'));
  const original=await p.evaluate(()=>[LiterAssets.get('тон440.wav').data,LiterAssets.get('тон880.wav').data]);
  await set('soundName50','Радиомонтаж');await set('soundDuration50',4);await set('soundCursor50',.25);await id('soundAsset50').selectOption('тон440.wav');await click('soundAddClip50');await field('Вход исходника').waitFor();
  await edit('Выход исходника',1.25);await edit('Вход исходника',.25);await edit('Повторы',2);await edit('Громкость клипа',.7);await edit('Нарастание',.2);await edit('Затухание',.2);await edit('Панорама',-1);
  await click('soundAddTrack50');await id('soundInspector50').getByRole('button',{name:'+ Шина',exact:true}).click();await id('nameValue').fill('Радио');await id('nameDialog').locator('button[value="ok"]').click();
  await p.waitForFunction(()=>soundDraft50.buses.some(b=>b.name==='Радио')&&!$('nameDialog').open);await id('soundTrack50').selectOption('1');await p.waitForFunction(()=>soundTrackIndex50===1);await field('Выходная шина').selectOption('Радио');await p.waitForFunction(()=>soundDraft50.tracks[1].bus==='Радио');await edit('Шина Радио',.5);await edit('Панорама',1);await edit('НЧ (дБ)',-6);await edit('ВЧ (дБ)',3);await edit('Реверберация',.7);await edit('Хвост реверберации (с)',.8);
  await set('soundCursor50',1);await id('soundAsset50').selectOption('тон880.wav');await click('soundAddClip50');await field('Вход исходника').waitFor();await set('soundCursor50',1.5);await click('soundSplit50');
  assert.equal(await p.evaluate(()=>soundDraft50.tracks[1].clips.length),2);await click('soundUndo50');assert.equal(await p.evaluate(()=>soundDraft50.tracks[1].clips.length),1);await click('soundRedo50');
  // Move the second clip by the real pointer; preserve its content and cut continuity.
  const canvas=id('soundCanvas50'),rect=await canvas.boundingBox(),move=await p.evaluate(()=>({w:$('soundCanvas50').width,h:$('soundCanvas50').height,seconds:soundDraft50.duration})),sx=rect.x+(120+1.75/move.seconds*(move.w-135))*rect.width/move.w,sy=rect.y+(31+74+35)*rect.height/move.h,dx=.2/move.seconds*(move.w-135)*rect.width/move.w;
  await p.mouse.move(sx,sy);await p.mouse.down();await p.mouse.move(sx+dx,sy,{steps:5});await p.mouse.up();assert.ok(Math.abs(await p.evaluate(()=>soundDraft50.tracks[1].clips[1].start)-1.7)<.025);
  await p.waitForFunction(()=>audioWave50.has(LiterAssets.get('тон440.wav'))&&audioWave50.has(LiterAssets.get('тон880.wav')));
  const waveform=await p.evaluate(()=>{let c=$('soundCanvas50'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]>115&&d[i]<175&&d[i+1]>185&&d[i+2]>120&&d[i+2]<210)n++;return n});assert.ok(waveform>100);
  const draft=await p.evaluate(()=>pack());assert.equal(draft.audioDraft50.draft.tracks[1].clips.length,2);
  await p.evaluate(async q=>{await restoreProject(q);activateWork11('Звук')},draft);assert.equal(await p.evaluate(()=>soundDirty50),true);assert.deepEqual(await p.evaluate(()=>soundDraft50),draft.audioDraft50.draft);assert.equal(await p.evaluate(()=>soundDraft50.tracks[1].clips.length),2);
  await click('soundSave50');await set('soundCursor50',0);await click('soundPreview50');await p.waitForFunction(()=>preview12.name.startsWith('Монтаж:')&&preview12.audio&&!preview12.audio.paused&&preview12.audio.currentTime>.05);
  await click('soundPause50');assert.equal(await p.evaluate(()=>preview12.audio.paused),true);await click('soundStop50');assert.equal(await p.evaluate(()=>preview12.audio),null);
  await click('soundPreview50');await p.waitForFunction(()=>preview12.audio&&!preview12.audio.paused);await p.evaluate(()=>activateWork11('Ресурсы'));assert.equal(await p.evaluate(()=>preview12.audio),null);await p.evaluate(()=>activateWork11('Звук'));
  await set('soundOutput50','радио.wav');await click('soundRender50');await p.waitForFunction(()=>!soundBusy50&&LiterAssets.has('радио.wav'));
  let saved=await p.evaluate(()=>pack()),w=readWav(saved.assets.find(a=>a.name==='радио.wav').data);assert.equal(w.frames,176400);
  const levels={silence:w.rms(0,.2,0),fade:w.rms(.25,.29,0),left:w.rms(.6,.9,0),leftRepeat:w.rms(1.6,1.9,0),rightBefore:w.rms(.6,.9,1),right:w.rms(1.15,1.4,1),rightTail:w.rms(2.3,2.5,1),end:w.rms(3.5,3.9,1)};
  assert.ok(levels.silence<1e-6&&levels.fade<levels.left/4&&levels.left>.15&&Math.abs(levels.left-levels.leftRepeat)<.03&&levels.rightBefore<.002&&levels.right>.04&&levels.rightTail>.001&&levels.end<1e-6,JSON.stringify(levels));
  assert.deepEqual(saved.assets.filter(a=>a.name.startsWith('тон')).map(a=>a.data),original);assert.equal(saved.audioEdits50[0].tracks.length,2);
  // Offline comparison verifies actual effect of mixer bus, EQ and reverb, not just serialized knobs.
  const dsp=await p.evaluate(async()=>{let q=audioTools50.copy(soundDraft50),a=new Map(LiterAssets),normal=await audioTools50.render(q,a);q.buses[1].gain=0;let muted=await audioTools50.render(q,a);q.buses[1].gain=.5;q.tracks[1].reverb=0;q.tracks[1].low=0;q.tracks[1].high=0;let dry=await audioTools50.render(q,a);q.tracks[1].mid=12;let eq=await audioTools50.render(q,a);
   let rms=(b,s,e)=>{let a=b.buffer.getChannelData(1),sum=0,n=0;for(let i=s*44100|0;i<e*44100;i++){sum+=a[i]*a[i];n++}return Math.sqrt(sum/n)};return {normal:rms(normal,1.1,1.4),muted:rms(muted,1.1,1.4),wet:rms(normal,2.3,2.5),dry:rms(dry,2.3,2.5),eq:rms(eq,1.1,1.4),flat:rms(dry,1.1,1.4)}});
  assert.ok(dsp.normal>.04&&dsp.muted<.0001&&dsp.wet>.001&&dsp.dry<.0001&&dsp.eq>dsp.flat*1.5,JSON.stringify(dsp));
  if(!process.argv.includes('--desktop')){const downloaded=p.waitForEvent('download');await click('soundWav50');const d=await downloaded;await d.saveAs(path.join(temp,'mix.wav'));assert.equal(readWav(await fs.readFile(path.join(temp,'mix.wav'))).frames,176400)}
  const script='# Радиоголос за закрытой дверью. Нажмите кнопку, чтобы открыть проход.\nкамера(0,1,-4)\nкуб("радио",0,1,3,.4,.5,.4,"#b1ad86")\nстена("дверь",0,1,0,4,3,.3,"#687b81")\nакустика(.6,.25,да)\nзвук3д("радио.wav","радио",1,20,да,"эффекты")\nменю(да)\nгуи_кнопка("открыть","Открыть дверь",15,80,70,12,"зелёный")\nпри "гуи:открыть"\n    удали("дверь")\nконец\n';
  saved={...saved,code:script,name:'радиостанция.ter'};if(process.argv.includes('--write-example'))await fs.writeFile('EXAMPLES/RADIO_MIX.terproj',JSON.stringify(saved,null,2)+'\n');
  await p.evaluate(async q=>{await restoreProject(q);activateWork11('Звук')},saved);assert.equal(await id('soundName50').inputValue(),'Радиомонтаж');await id('soundTrack50').selectOption('1');assert.equal(await field('Реверберация').inputValue(),'0.7');
  const html=await p.evaluate(()=>gameHTML()),file=path.join(temp,'radio.html');await fs.writeFile(file,html);const web=await browser.newPage({viewport:{width:1000,height:700}});web.on('pageerror',e=>errors.push(e.message));await web.goto(pathToFileURL(file).href);await web.locator('#gameStart').click();
  await web.waitForFunction(()=>engine.api.источники_звука().length===1&&engine.api.источники_звука()[0].преграда);assert.equal(await web.evaluate(()=>projectExtra10.audioEdits50),undefined);assert.equal(await web.evaluate(()=>projectExtra10.audioDraft50),undefined);
  await web.locator('[data-widget="открыть"]').click();await web.waitForFunction(()=>!engine.api.источники_звука()[0].преграда);
  assert.deepEqual(errors,[]);console.log('Audio editor PASS: real WAV imports, two tracks, waveform click/drag/cut, trim/loop/fades, EQ/reverb/mixer, undo/redo, managed preview, non-destructive reopen, PCM export and audible spatial obstacle state.',JSON.stringify({levels,dsp}));
 }finally{await app?.close();await browser.close();await fs.rm(temp,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
})().catch(e=>{console.error(e);process.exitCode=1});

