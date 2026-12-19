'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url');
async function exercise(p,label){
 const result=await p.evaluate(()=>{
  const a=engine.api,f='короткий.wav';
  const w=window.observed116={plays:0,starts:0,distinct:0,offsets:[]};
  const media=HTMLMediaElement.prototype.play,buffer=AudioBufferSourceNode.prototype.start;
  const seen=new WeakSet();
  HTMLMediaElement.prototype.play=function(...args){w.plays++;return media.apply(this,args)};
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer.numberOfChannels===2)w.stereo=[this.buffer.getChannelData(0)[0],this.buffer.getChannelData(1)[0]];
  w.starts++;if(!seen.has(this.buffer)){seen.add(this.buffer);w.distinct++}
   if(w.offsets.length<5)w.offsets.push(args[1]||0);
   return buffer.apply(this,args)
  };
  const left=a.куб('слева',-.2,0,1),right=a.куб('справа',.2,0,1);
  a.звук3д(f,left,.5,20,false,'шаги');a.звук3д(f,right,.5,20,false,'шаги');
  a.удали(left);
  return {voices:a.источники_звука().map(x=>x.объект),...w}
 });
 console.log(label,JSON.stringify(result));
 assert.deepEqual(result.voices,['справа']);assert.equal(result.distinct,1);
 assert.equal(result.starts,2);assert.equal(result.plays,0);
 await p.waitForFunction(()=>engine.api.состояние_шины('шаги').rms>.001);
 await p.evaluate(()=>{
  const a=engine.api;a.тон3д('короткий.wav',.5);a.пауза3д('короткий.wav',true)
 });
 await p.waitForTimeout(600);
 const resumed=await p.evaluate(()=>{
  const a=engine.api,paused=a.источники_звука()[0].пауза;
  a.пауза3д('короткий.wav',false);
  return {paused,offset:observed116.offsets.at(-1),distinct:observed116.distinct}
 });
 assert.ok(resumed.paused&&resumed.offset>0&&resumed.offset<.5);assert.equal(resumed.distinct,1);
 await p.waitForFunction(()=>!engine.api.источники_звука().length);
 const stats=await p.evaluate(()=>{
  const a=engine.api,f='короткий.wav',right=a.объект('справа');
  for(let i=0;i<500;i++){
   a.звук3д(f,right);a.стоп_звук3д(f);
   a.аудио(f);a.стоп_аудио(f)
  }
  return {...observed116,active:engine.metrics().звуки}
 });
 assert.equal(stats.distinct,1);assert.equal(stats.active,0);assert.equal(stats.plays,0);assert.equal(stats.starts,1003);
 await p.evaluate(()=>{engine.api.стоп_звуков();engine.api.аудио('короткий.wav')});
 await p.waitForFunction(()=>engine.api.состояние_шины('музыка').rms>.001);
 assert.equal(await p.evaluate(()=>observed116.distinct),2);
 const loop=await p.evaluate(()=>{
  const a=engine.api,f='короткий.wav';
  a.стоп_звуков();a.лимит_звуков(2);
  a.аудио(f);a.аудио(f);a.аудио(f);
  const limit=engine.metrics().звуки;
  a.стоп_аудио(f);a.аудио(f,.2,true);
  return [limit,observed116.plays]
 });
 assert.deepEqual(loop,[2,1]);await p.evaluate(()=>engine.api.стоп_звуков());
 const stereo=await p.evaluate(()=>{
  const a=engine.api;
  gamePauseReason63('script',true);
  a.аудио('пара.wav');
  const before=engine.metrics().звуки;
  gamePauseReason63('script',false);
  return [before,observed116.stereo,observed116.distinct]
 });
 assert.deepEqual(stereo,[0,[-1,32767/32768],4]);
 await p.waitForFunction(()=>engine.metrics().звуки===0);
 await p.waitForTimeout(2100);
 const afterIdle=await p.evaluate(()=>{engine.api.аудио('пара.wav');return observed116.distinct});
 assert.equal(afterIdle,5);
 await p.evaluate(()=>engine.api.стоп_звуков());
 console.log(label,'PASS 1000 repeats, independent emitters, RMS, pause/offset, pitch, budget and loop fallback')
}
(async()=>{
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl','--mute-audio','--autoplay-policy=no-user-gesture-required']});
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-audio-')),errors=[];
 try{
  const p=await b.newPage();p.setDefaultTimeout(7500);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve('index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  const raw=JSON.parse(await fs.readFile('EXAMPLES/AUDIO_LAB.terproj','utf8'));
  // Two interleaved channels at the opposite signed 16-bit extremes.
  const pcm=Buffer.from(raw.assets.find(a=>a.name==='короткий.wav').data.split(',')[1],'base64');
  pcm.writeUInt16LE(2,22);pcm.writeUInt32LE(44100*4,28);pcm.writeUInt16LE(4,32);
  pcm.writeInt16LE(-32768,44);pcm.writeInt16LE(32767,46);
  raw.assets.push({name:'пара.wav',kind:'audio',data:'data:audio/wav;base64,'+pcm.toString('base64')});
  raw.code='камера(0,0,0,0,0)';raw.scripts=[];raw.sceneLibrary=[];
  await p.evaluate(async raw=>{await restoreProject(raw);run()},raw);
  await exercise(p,'Studio');
  const html=path.join(dir,'sounds.html');await fs.writeFile(html,await p.evaluate(()=>gameHTML()));
  const web=await b.newPage();web.setDefaultTimeout(7500);web.on('pageerror',e=>errors.push(e.message));
  await web.goto(pathToFileURL(html).href);await web.locator('#gameStart').click();
  await exercise(web,'HTML');assert.deepEqual(errors,[]);
 }finally{await b.close();await fs.rm(dir,{recursive:true,force:true})}
})().catch(err=>{console.error(err);process.exitCode=1});
