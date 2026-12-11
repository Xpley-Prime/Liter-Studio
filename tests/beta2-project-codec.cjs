'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),{randomUUID}=require('node:crypto'),Codec=require('../engine/project-codec.cjs'),{ProjectLibrary}=require('../desktop/projects.cjs');
const clean=v=>JSON.parse(JSON.stringify(v));
const make=()=>({version:1,name:'старый.ter',code:'# Ручное начало\r\nпиши 7\r\n# НАЧАЛО ВИЗУАЛЬНОГО GUI\r\n# GUI [{"name":"test"}]\r\nгуи_текст("test","Сохранить",0,0,10,10)\r\n# КОНЕЦ ВИЗУАЛЬНОГО GUI\r\n# >>> ЛИТЕР УРОВЕНЬ\r\n# ДАННЫЕ []\r\n# <<< ЛИТЕР УРОВЕНЬ\r\n# >>> ЛИТЕР ШКАЛА abc\r\n# ДАННЫЕ ШКАЛЫ {"name":"x"}\r\n# <<< ЛИТЕР ШКАЛА abc\r\nпиши "ручной конец"',active:'другая.ter',scripts:[['другая.ter','пиши 3']],controls:[{key:'w'}],assets:[{name:'mesh.obj',kind:'model',data:'v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3',materials48:[{name:'mat',color:'#ffffff'}],rig:{bones:[],clips:{walk:[[0,1]]},events:{},weights:[]},unknownAsset:{note:'keep'}},{name:'image.png',kind:'image',data:'data:image/png;base64,AAAA',paintDocument:{layers:[]}}],sceneLibrary:[{version:1,id:'scene-1',name:'Вторая',script:'другая.ter',assets:[{name:'mesh.obj',kind:'model',data:'v 0 0 0'}],unknownScene:true}],levelPrefabs:[{id:'p1',name:'prefab'}],particleEffects:[{name:'spark',config:{size:2}}],textureClips:[{name:'texture',frames:['image.png']}],audioEdits50:[{name:'audio',tracks:[]}],audioDraft50:{savedName:'audio',draft:{track:1}},exportSettings58:{title:'Игра'},unknown:{future:{value:[1,2,'x']}}});
test('v1/v2 → normalized v3, separate managed resources/materials/clips, exact code and extension roundtrip',()=>{
 const old=make(),x=Codec.encode(old),f=x.file,decoded=clean(Codec.decode(f));assert.equal(f.version,3);assert.equal(f.format,'liter-studio-project');assert.equal(f.scripts.length,2);assert.equal(f.scenes.length,2);assert.equal(f.resources.gui.length,1);assert.equal(f.resources.levels.length,1);assert.equal(f.resources.materials.length,1);assert.equal(f.resources.animations.filter(a=>a.kind==='timeline').length,1);assert.equal(f.resources.animations.filter(a=>a.kind==='skeletalClip').length,1);
 for(let k of Object.keys(old))if(k!=='version')assert.deepEqual(decoded[k],old[k],k);
 assert.deepEqual(clean(Codec.encode(Codec.decode(f)).file),clean(f));const id=f.assets[0].uid,mat=f.resources.materials[0].uid,clip=f.resources.animations.find(a=>a.kind==='skeletalClip').uid,p=Codec.decode(f);Codec.renameIdentity(p.projectIdentity60,'asset','shared','mesh.obj','renamed.obj');p.assets[0].name='renamed.obj';const next=Codec.encode(p).file;assert.equal(next.assets[0].uid,id);assert.equal(next.resources.materials[0].uid,mat);assert.equal(next.resources.animations.find(a=>a.kind==='skeletalClip').uid,clip);
 const copy=Codec.encode(p,{projectId:randomUUID()}).file;assert.notEqual(copy.project.uid,f.project.uid);assert.notEqual(copy.assets[0].uid,id);assert.notEqual(copy.scripts[0].uid,f.scripts[0].uid)
});
test('malformed managed blocks remain verbatim with warning; invalid UID/link/extension rejected',()=>{
 const p=make();p.code='пиши 1\n# НАЧАЛО ВИЗУАЛЬНОГО GUI\n# GUI неверно\nпиши 2\n# КОНЕЦ ВИЗУАЛЬНОГО GUI';let x=Codec.encode(p);assert.equal(x.file.resources.gui.length,0);assert.equal(Codec.decode(x.file).code,p.code);assert.equal(x.warnings.length,1);
 const base=Codec.encode(make()).file,mutators=[
  f=>f.assets[0].uid=f.scripts[0].uid,
  f=>f.resources.gui[0].scriptUid=f.scripts[1].uid,
  f=>f.resources.gui.push({...f.resources.gui[0],uid:randomUUID()}),
  f=>f.assets[0].materials=[randomUUID()],
  f=>f.scenes[1].scriptUid=f.entryScriptUid,
  f=>f.extensions=JSON.parse('{"unknown":{"__proto__":{"bad":true}}}'),
  f=>f.scripts[0].parts.push({resource:f.resources.gui[0].uid}),
  f=>f.resources.animations.find(r=>r.kind==='skeletalClip').assetUid=f.assets[1].uid,
  f=>f.unknownNewField=true
 ];
 for(let mutate of mutators){let f=clean(base);mutate(f);assert.throws(()=>Codec.decode(f),/Проект v3/)}
});
test('native catalog migration stores v3, preserves raw previous legacy backup, stable IDs and new data',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'liter-codec-v3-'));try{
  let root=path.join(dir,'projects'),lib=new ProjectLibrary(root,path.join(dir,'config'));await lib.init();let id=randomUUID(),file=path.join(root,id+'.terproj'),legacy={...make(),displayName:'Старая',projectId:id,libraryUpdated:1};let bytes=JSON.stringify(legacy);await fs.writeFile(file,bytes);
  let r=await lib.get(id);assert.equal(r.diskVersion,1);r.project.code+='\nпиши 8';r.updated=2;await lib.put(r);assert.equal(await fs.readFile(file+'.bak','utf8'),bytes);
  let first=JSON.parse(await fs.readFile(file,'utf8'));assert.equal(first.version,3);assert.equal(first.project.uid,id);let read=await lib.get(id);read.project.code+='\nпиши 9';read.updated=3;await lib.put(read);let second=JSON.parse(await fs.readFile(file,'utf8'));assert.equal(second.scripts[0].uid,first.scripts[0].uid);assert.equal(second.assets[0].uid,first.assets[0].uid);assert.equal((await lib.list())[0].version,3);assert.match((await lib.get(id)).project.code,/пиши 9$/);assert.match((await lib.getBackup(id)).project.code,/пиши 8$/)
 }finally{await fs.rm(dir,{recursive:true,force:true,maxRetries:4,retryDelay:100})}
});

