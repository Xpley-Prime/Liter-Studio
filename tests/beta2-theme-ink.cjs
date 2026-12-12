'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
function luminance(rgb){
 const [r,g,b]=rgb.match(/\d+/g).slice(0,3).map(Number).map(n=>n/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return .2126*r+.7152*g+.0722*b;
}
function contrast(a,b){
 const light=luminance(a),dark=luminance(b);
 return (Math.max(light,dark)+.05)/(Math.min(light,dark)+.05);
}
(async()=>{
 const browser=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 try{
  const p=await browser.newPage({viewport:{width:1250,height:800}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||'index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(()=>{log('Контрольное сообщение');log('Ошибка проверки',true)});
  const sample=async name=>{
   const colors=await p.evaluate(()=>{
    const box=document.querySelector('#log'),panel=getComputedStyle(box).backgroundColor;
    const bg=getComputedStyle(document.querySelector('#studioShell11 .editor')).backgroundColor;
    const pairs={normal:[getComputedStyle(box.lastElementChild.previousElementSibling).color,panel],error:[getComputedStyle(box.lastElementChild).color,panel]};
    const pre=document.querySelector('#studioShell11 .editor pre');
    pairs.plain=[getComputedStyle(pre).color,bg];
    pairs.caret=[getComputedStyle(document.getElementById('code')).caretColor,bg];
    for(const kind of ['kw','num','fn','str','comment']){
     const span=document.createElement('span');span.className=kind;span.textContent='пример';pre.append(span);
     pairs[kind]=[getComputedStyle(span).color,bg];span.remove();
    }
    return pairs;
   });
   const ratios=Object.entries(colors).map(([k,v])=>[k,contrast(...v)]);
   console.log(name,ratios.map(([k,r])=>k+'='+r.toFixed(2)).join(' '));
   for(const [k,r] of ratios)assert.ok(r>=4.5,name+' '+k+' '+r);
   assert.notEqual(colors.normal[0],colors.error[0],name+' error must be distinguishable');
  };
  for(const name of ['Classic','Graphite','Amber','Midnight','Paper','Custom']){
   await p.locator('#settings10').click();
   await p.locator('#theme10').selectOption(name);
   await p.locator('[data-close10="settingsDialog10"]').click();
   await sample(name);
   if(name==='Paper'&&process.env.LITER_THEME_PROOF)await p.screenshot({path:process.env.LITER_THEME_PROOF});
  }
  await p.locator('#settings10').click();
  for(const [i,value] of [[0,'#101010'],[1,'#fafafa'],[3,'#f9f9f9'],[4,'#101010'],[5,'#121212'],[8,'#111111']]){
   await p.locator('#palette83 input').nth(i).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))},value);
  }
  await p.locator('[data-close10="settingsDialog10"]').click();
  await sample('Custom mixed');
  await p.reload();await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(()=>{log('После перезапуска');log('Ошибка',true)});
  await sample('Custom restored');
  const saved=await p.evaluate(()=>settings10.palette83);
  assert.deepEqual([saved[0],saved[1],saved[3],saved[4],saved[5],saved[8]],['#101010','#fafafa','#f9f9f9','#101010','#121212','#111111']);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
