'use strict';
const net=require('node:net'),fs=require('node:fs/promises'),path=require('node:path'),{spawn,execFile}=require('node:child_process'),{promisify}=require('node:util'),{chromium}=require('playwright-core'),WebSocket=require('ws');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const freePort=()=>new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(e=>e?reject(e):resolve(p))})});
async function endpoint(port,route,child){let until=Date.now()+90000,last='';while(Date.now()<until){if(child.exitCode!==null)throw Error('Portable launcher exited: '+child.exitCode);try{let r=await fetch('http://127.0.0.1:'+port+route,{signal:AbortSignal.timeout(1000)});if(r.ok)return await r.json();last=String(r.status)}catch(e){last=e.cause?.code||e.message}await wait(300)}throw Error('Portable debug endpoint did not start: '+route+' '+last)}
class Inspector{
 constructor(ws){this.ws=ws;this.id=0;this.pending=new Map();ws.on('message',data=>{let m;try{m=JSON.parse(data)}catch{return}let p=this.pending.get(m.id);if(!p)return;this.pending.delete(m.id);clearTimeout(p.timer);if(m.error)p.reject(Error(m.error.message));else p.resolve(m.result)});ws.on('close',()=>{for(let p of this.pending.values()){clearTimeout(p.timer);p.reject(Error('Inspector closed'))}this.pending.clear()})}
 async evaluate(expression){let id=++this.id;const m=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{this.pending.delete(id);reject(Error('Inspector timeout'))},10000);this.pending.set(id,{resolve,reject,timer});this.ws.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression,returnByValue:true,awaitPromise:true}}))});if(m.exceptionDetails)throw Error(m.exceptionDetails.exception?.description||m.exceptionDetails.text);return m.result?.value}
 close(){this.ws.close()}
}
async function launchPortable(exe,base){
 const runtime=await fs.mkdtemp(path.join(path.resolve(base),'runtime-')),temp=path.join(runtime,'temp'),profile=path.join(runtime,'profile');await fs.mkdir(temp);
 const port=await freePort(),inspectPort=await freePort();
 const child=spawn(exe,['--remote-debugging-address=127.0.0.1','--remote-debugging-port='+port,'--inspect=127.0.0.1:'+inspectPort,'--user-data-dir='+profile,'--disable-gpu'],{stdio:'ignore',windowsHide:false,env:{...process.env,TEMP:temp,TMP:temp,ELECTRON_RUN_AS_NODE:undefined}});
 let spawnError=null;child.on('error',e=>{spawnError=e});
 let browser,inspector,closed=false;
 const close=async()=>{if(closed)return;closed=true;
  if(inspector){try{await inspector.evaluate("(()=>{const e=typeof require==='function'?require('electron'):process.mainModule.require('electron');e.app.quit();return true})()")}catch{}try{inspector.close()}catch{}}
  try{await browser?.close()}catch{}
  for(let i=0;i<20&&child.exitCode===null;i++)await wait(100);
  if(child.exitCode===null&&child.pid){try{await promisify(execFile)('taskkill.exe',['/pid',String(child.pid),'/t','/f'],{windowsHide:true})}catch{try{child.kill()}catch{}}}
  for(let i=0;i<15&&child.exitCode===null;i++)await wait(100);
  if(runtime.startsWith(path.resolve(base)+path.sep)&&path.basename(runtime).startsWith('runtime-'))await fs.rm(runtime,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{})
 };
 try{
  if(spawnError)throw spawnError;
  await endpoint(port,'/json/version',child);
  browser=await chromium.connectOverCDP('http://127.0.0.1:'+port,{timeout:15000});
  const targets=await endpoint(inspectPort,'/json/list',child),url=targets[0]?.webSocketDebuggerUrl;if(!url||!url.startsWith('ws://127.0.0.1:'))throw Error('Invalid main inspector endpoint');
  const ws=new WebSocket(url);await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject)});inspector=new Inspector(ws);
  let page;for(let i=0;i<50&&!page;i++){page=browser.contexts().flatMap(c=>c.pages()).find(p=>p.url().includes('game.html'));if(!page)await wait(200)}
  if(!page)throw Error('Portable game window not found');
  // Main inspector is enabled only by these test command-line arguments.
  const main=expr=>inspector.evaluate("(()=>{const e=typeof require==='function'?require('electron'):process.mainModule.require('electron');const win=e.BrowserWindow.getAllWindows()[0];return ("+expr+")})()");
  return {page,main,close}
 }catch(e){await close();throw e}
}
module.exports={launchPortable};
