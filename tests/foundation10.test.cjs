const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),fs0=require('node:fs'),path=require('node:path'),os=require('node:os');
const {ProjectLibrary}=require('../desktop/projects.cjs');
const h=fs0.readFileSync(path.resolve(__dirname,'../index.html'),'utf8'),s=h.indexOf('const Liter=(()=>{'),e=h.indexOf("if(typeof module!=='undefined')module.exports=Liter;",s),L=new Function(h.slice(s,e)+';return Liter;')();
function run(code,options={}){let r=L.runtime({},options);r.start(L.compile(code));return r}
test('LANG-01/02: typed binding, nullable and typed defaults, legacy dynamic',()=>{let r=run('число x = 4\nx++\nстрока? s = пусто\ns = "да"\nлогика b = да\nфункция f(число n = 2)\n верни n * 2\nконец\nr=f()\ny=1\ny="text"');assert.equal(r.globals.x,5);assert.equal(r.globals.r,4);assert.equal(r.globals.y,'text');assert.equal(r.globals.s,'да');assert.throws(()=>run('число x=1\nx="a"'),/Строка 2:.*тип/);assert.throws(()=>run('функция f(число a)\n верни a\nконец\nx=f("a")'),/тип/);assert.throws(()=>run('класс A\n число hp = 5\nконец\nа=A()\nа.hp="a"'),/тип/)});
test('LANG-03: vector operations',()=>{let r=run('вектор3 v = вектор3(3,4,0)\nw = v * 2\nn = нормализуй(v)\nd = скалярное(v,w)\nc = векторное(вектор3(1,0,0),вектор3(0,1,0))');assert.equal(r.globals.v.длина,5);assert.equal(r.globals.w.длина,10);assert.equal(r.globals.n.длина,1);assert.equal(r.globals.d,50);assert.equal(r.globals.c.з,1)});
test('K02: a breakpoint cannot skip sibling handlers',()=>{let r=run('x = 0\nпри "e"\n x += 1\nконец\nпри "e"\n x += 10\nконец',{debug:n=>n===3});r.event('e');assert.equal(r.paused,true);assert.equal(r.globals.x,0);r.debugContinue();r.frame(.01);assert.equal(r.globals.x,11)});
test('K03/K10/K12: constants, modulo zero, operator string',()=>{assert.throws(()=>run('да = 0'),/Константу/);assert.throws(()=>run('локально пи = 0'),/Константу/);assert.throws(()=>run('x=1%0'),/ноль/);let r=run('x = "="\ny=5\ny%=2\ny--');assert.equal(r.globals.x,'=');assert.equal(r.globals.y,0)});
test('UI-06/08: native catalog create, restart, backup, folder and trash',async()=>{let d=await fs.mkdtemp(path.join(os.tmpdir(),'liter10-'));try{let root=path.join(d,'Проекты с пробелами'),cfg=path.join(d,'config.json'),a=new ProjectLibrary(root,cfg);await a.init();let id='12345678-1234-4234-8234-123456789abc',r={id,name:'Игра',updated:1,project:{version:2,code:'пиши 1',assets:[],scripts:[],controls:[],extra:{v:1}}};await a.put(r);r.project.code='пиши 2';await a.put(r);let b=new ProjectLibrary(root,cfg);await b.init();assert.equal((await b.list()).length,1);assert.equal((await b.get(id)).project.code,'пиши 2');const backupDisk=JSON.parse(await fs.readFile(path.join(root,id+'.terproj.bak'),'utf8'));assert.equal(backupDisk.version,3);assert.equal(require('../engine/project-codec.cjs').decode(backupDisk).code,'пиши 1');assert.equal((await b.get(id)).project.extra.v,1);await assert.rejects(b.get('../bad'),/ID/);await b.remove(id);assert.equal((await b.list()).length,0);assert.equal((await fs.readdir(path.join(root,'.trash'))).length,2);let next=path.join(d,'другая папка');await b.setRoot(next);let c=new ProjectLibrary(root,cfg);await c.init();assert.equal(c.root,await fs.realpath(next));}finally{await fs.rm(d,{recursive:true,force:true,maxRetries:3,retryDelay:100})}});
test('catalog offers last complete backup when the primary file is corrupt or missing',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-backup-'));
 try{
  const lib=new ProjectLibrary(path.join(dir,'library'),path.join(dir,'config'));
  await lib.init();const id='aefce74b-a22c-4d35-a19c-c657033d6584';
  const record={id,name:'Маяк',updated:1,project:{version:2,code:'пиши 1',assets:[]}};
  await lib.put(record);record.project.code='пиши 2';await lib.put(record);
  assert.equal((await lib.list())[0].hasBackup,true);
  for(const missing of [false,true]){
   if(missing)await fs.unlink(lib.file(id));else await fs.writeFile(lib.file(id),'{');
   assert.equal((await lib.list())[0].backupOnly,true);
   assert.equal((await lib.getBackup(id)).project.code,'пиши 1');
  }
 }finally{await fs.rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
});
