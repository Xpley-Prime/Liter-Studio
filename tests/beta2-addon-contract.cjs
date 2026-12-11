const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{createHash}=require('node:crypto');
const contract=require('../engine/addon-contract.cjs'),{inspectAddon}=require('../desktop/addon-package.cjs'),version=require('../package.json').version;
const {zip}=require('./addon-zip-fixture.cjs');
const base=()=>({schemaVersion:1,apiVersion:'1',id:'test.package',name:'Пакет',version:'1.0.0',engine:'>=1.0.0-beta.2 <2.0.0',namespace:'Проба',entrypoints:{runtime:{language:'javascript',path:'main.js'}},dependencies:{},exports:{web:true,windows:true},permissions:['runtime.commands'],assets:[],commands:[{name:'сумма',description:'Сумма',params:[{name:'а',type:'число'},{name:'б',type:'число',default:2}],returns:'число'}],tools:[]});
function pkg(m=base(),extra=[]){return zip([{name:'manifest.json',data:JSON.stringify(m)},{name:'main.js',data:'LiterAddon.command("сумма",(a,b)=>a+b);'},...extra])}
test('valid executable ZIP has separated sources, canonical manifest and exact archive SHA',async()=>{
 for(let name of ['Торговец-js','Помощник-liter']){let bytes=fs.readFileSync('EXAMPLES/'+name+'.teraddon'),v=await inspectAddon(bytes,version);assert.equal(v.kind,'code');assert.equal(v.installable,true);assert.equal(v.sha256,createHash('sha256').update(bytes).digest('hex'));assert.ok(v.sources.runtime.code&&v.sources.editor.code);assert.equal(v.manifest.commands.length,2);assert.equal(v.manifest.tools.length,1)}
 const row=await inspectAddon(pkg(),version);assert.deepEqual(contract.args(row.manifest.commands[0],[3]),[3,2]);assert.throws(()=>contract.args(row.manifest.commands[0],['3']),/тип|ожидался/);assert.throws(()=>contract.result(row.manifest.commands[0],'5'),/результат/);
});
test('archive traversal, symlink, duplicate, bad version, unsupported permission and ZIP size reject',async()=>{
 await assert.rejects(inspectAddon(pkg(base(),[{name:'../escape.js',data:'x'}]),version));
 await assert.rejects(inspectAddon(pkg(base(),[{name:'link',data:'outside',mode:0o120777}]),version),/Специальные|Недопустимый/);
 await assert.rejects(inspectAddon(pkg(base(),[{name:'MAIN.JS',data:'evil'}]),version),/повторяющийся/);
 await assert.rejects(inspectAddon(pkg(base(),[{name:'bomb.bin',data:'x',method:8,size:33*1024*1024}]),version),/лимит|size/);
 const bad=base();bad.engine='>=9.0.0';await assert.rejects(inspectAddon(pkg(bad),version),/несовместимый/);
 const perms=base();perms.permissions.push('fs.raw');await assert.rejects(inspectAddon(pkg(perms),version),/разрешение/);
 const def=base();def.commands[0].params[1].default='строка';await assert.rejects(inspectAddon(pkg(def),version),/по умолчанию/);
});
test('dependency order, version conflict and cycle are rejected; data limits do not pass dangerous keys',()=>{
 let a=base(),b={...base(),id:'test.helper',namespace:'Второй',dependencies:{'test.package':'^1.0.0'}},row=m=>({kind:'code',version:m.version,enabled:true,manifest:contract.manifest(m)});
 let lock={'test.helper':row(b),'test.package':row(a)};assert.deepEqual(contract.ordered(lock),['test.package','test.helper']);
 lock['test.package'].enabled=false;assert.throws(()=>contract.ordered(lock),/отключена/);lock['test.package'].enabled=true;lock['test.package'].version='2.0.0';assert.throws(()=>contract.ordered(lock),/зависимость/);
 a.dependencies={'test.helper':'^1.0.0'};lock['test.package']=row(a);assert.throws(()=>contract.ordered(lock),/Цикл/);
 assert.throws(()=>contract.data(JSON.parse('{"__proto__":{"x":1}}')),/опасный/);const cyclic={};cyclic.x=cyclic;assert.throws(()=>contract.data(cyclic),/циклов/);assert.throws(()=>contract.data('x'.repeat(70000)),/лимит/);
});

