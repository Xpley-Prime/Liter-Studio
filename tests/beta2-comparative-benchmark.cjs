'use strict';
// Reproducible 0.9/current benchmark, raw samples, semantic assertions; not a hardware GPU claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),{performance}=require('node:perf_hooks'),{createHash}=require('node:crypto'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright-core');
const baseline='fcb64bf331f96480aa83f1f0ed2ca212ca951a39',root=path.resolve(__dirname,'..'),now=fs.readFileSync(path.join(root,'index.html'),'utf8'),old=cp.execFileSync('git',['show',baseline+':index.html'],{cwd:root,encoding:'utf8',maxBuffer:20e6});
const sha=s=>createHash('sha256').update(s).digest('hex'),summarize=s=>{let x=[...s].sort((a,b)=>a-b);return {minimumMs:x[0],medianMs:x[Math.floor(x.length/2)],meanMs:s.reduce((a,b)=>a+b,0)/s.length,p95Ms:x[Math.ceil(x.length*.95)-1],rawMs:s}};
function runtime(html){let a=html.indexOf('const Liter=(()=>{'),b=html.indexOf("if(typeof module!=='undefined')module.exports=Liter;",a);assert.ok(a>=0&&b>a);return new Function(html.slice(a,b)+';return Liter;')()}
const pure=[
 ['arithmetic','x=0\ni=0\nповтори 1400\n x+=i*2+3\n i+=1\nконец',1962800],
 ['functions','функция f(a,b=2)\n верни a*b+1\nконец\nx=0\nповтори 700\n x+=f(3)\nконец',4900],
 ['dictionary','d={"a":1,"b":2}\nx=0\nповтори 750\n d.a+=1\n x+=d.a+d.b\nконец',283875],
 ['class','класс А\n счет=2\n функция шаг(n)\n  счет+=n\n  верни счет\n конец\nконец\nо=А()\nx=0\nповтори 550\n x=о.шаг(2)\nконец',1102],
 ['frame','x=0\nкадр\n повтори 30\n  x+=3\n конец\nконец',4500,50],
 ['scheduler','x=0\nпри "go"\n ждать(0.02)\n x+=1\nконец',40,0,40]
];
function execute(L,ast,row){const r=L.runtime();r.start(ast);if(row[4])for(let i=0;i<row[4];i++){r.event('go');r.frame(.025);r.frame(.025)}else for(let i=0;i<(row[3]||0);i++)r.frame(.016);
 assert.equal(r.globals.x,row[2],row[0]);r.dispose?.();return row[2]}
function pureBench(){let libs=[runtime(old),runtime(now)],out={};for(const row of pure){let [name,src]=row,values=[{compile:[],execute:[]},{compile:[],execute:[]}];for(let i=-6;i<25;i++)for(let k of (i%2===0?[0,1]:[1,0])){let L=libs[k],start=performance.now(),ast=L.compile(src,'benchmark.ter'),middle=performance.now();execute(L,ast,row);let end=performance.now();if(i>=0){values[k].compile.push(middle-start);values[k].execute.push(end-middle)}}out[name]={source:src,expected:row[2],baseline:{compile:summarize(values[0].compile),execute:summarize(values[0].execute)},current:{compile:summarize(values[1].compile),execute:summarize(values[1].execute)}}}return out}
function sceneSource(count,spread){return 'фон("#1a201a")\nсвет(0)\nретро(320,0)\nкамера(0,1,0,0,0)\nкуб("кристалл",0,1,7,1,1,1,"#ff0033")\nномер=0\nповтори '+count+'\n  столб=номер%20\n  ряд=(номер-столб)/20\n  куб("объект"+текст(номер),(столб-10)*1.4,0.5,3+ряд*1.6'+(spread?'-30':'')+',1,1,1,"#558866")\n  номер+=1\nконец\nx=0\nкадр\n  вращай("кристалл",1)\n  x+=1\nконец'}
async function sceneBench(dir){let b=await chromium.launch({channel:'msedge',args:['--disable-webgl']});let pages=[],results={};try{let basefile=path.join(dir,'baseline.html');fs.writeFileSync(basefile,old);for(let f of [basefile,path.join(root,'index.html')]){let p=await b.newPage({viewport:{width:1400,height:900}});p.on('pageerror',e=>{console.error('Page error',e.message)});await p.goto(pathToFileURL(f).href);await p.waitForFunction(()=>typeof engine!=='undefined'&&engine);pages.push(p)}
 for(let [name,count,spread] of [['near240',240,false],['mixed800',800,true]]){
  let src=sceneSource(count,spread),rows=[];
  for(let p of pages){await p.evaluate(s=>{load(s,'benchmark.ter');run();cancelAnimationFrame(raf);scene.style.cssText+=';position:fixed!important;left:0!important;top:0!important;min-width:640px!important;max-width:640px!important;width:640px!important;min-height:400px!important;max-height:400px!important;height:400px!important'},src);
   assert.equal(await p.evaluate(()=>rt.globals.номер),count);
   let r=await p.evaluate(()=>{let update=[],script=[],render=[],total=[],begin=rt.globals.x;for(let i=-10;i<60;i++){let a=performance.now();engine.update(.016);let c=performance.now();rt.frame(.016);let d=performance.now();engine.render();let e=performance.now();
     if(i>=0){update.push(c-a);script.push(d-c);render.push(e-d);total.push(e-a)}}
    return {update,script,render,total,frames:rt.globals.x-begin,rotation:engine.api.объект('кристалл').поворот,dimensions:[scene.clientWidth,scene.clientHeight],objects:rt.globals.номер+1}});
   assert.equal(r.frames,70);assert.equal(r.rotation,70);assert.equal(r.objects,count+1);
   rows.push({dimensions:r.dimensions,frames:r.frames,objects:r.objects,rotation:r.rotation,update:summarize(r.update),script:summarize(r.script),render:summarize(r.render),total:summarize(r.total)});
   await p.evaluate(()=>stop());
  }assert.deepEqual(rows[0].dimensions,rows[1].dimensions);results[name]={source:src,baseline:rows[0],current:rows[1]};}
 return {browser:b.version(),mode:'CPU 3D; update+script+render synchronous work; not RAF FPS or GPU time',scenes:results}
 }finally{await b.close()}}
(async()=>{let dir=fs.mkdtempSync(path.join(os.tmpdir(),'liter-compare-'));try{let output={baselineCommit:baseline,baselineIndexSHA256:sha(old),currentIndexSHA256:sha(now),currentGitHead:cp.execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),host:{platform:os.platform(),arch:os.arch(),cpu:os.cpus()[0].model,node:process.version},timestamp:new Date().toISOString(),pure:pureBench(),browser:await sceneBench(dir)};
 let file=process.argv[2]||path.join(root,'verification','benchmark-09-current.json');fs.writeFileSync(file,JSON.stringify(output,null,2)+'\n');
 for(let [k,r] of Object.entries(output.pure))console.log(k,'execute median (ms)',r.baseline.execute.medianMs.toFixed(3),'->',r.current.execute.medianMs.toFixed(3));
 for(let [k,r] of Object.entries(output.browser.scenes))console.log(k,'total CPU median (ms)',r.baseline.total.medianMs.toFixed(3),'->',r.current.total.medianMs.toFixed(3));
 console.log('Comparative benchmark: all semantics asserted; raw timings written',file)
}finally{fs.rmSync(dir,{recursive:true,force:true,maxRetries:4,retryDelay:100})}})().catch(e=>{console.error(e);process.exitCode=1});
