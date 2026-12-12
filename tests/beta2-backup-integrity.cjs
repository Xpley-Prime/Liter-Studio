'use strict';
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const assert=require('node:assert/strict'),{test}=require('node:test');
const {ProjectLibrary}=require('../desktop/projects.cjs');
async function fixture(t){
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'liter-backup-'));
 t.after(()=>fs.rm(root,{recursive:true,force:true}));
 const library=new ProjectLibrary(root,path.join(root,'config.json'));
 const id='12345678-1000-4000-8000-012345678901',file=library.file(id);
 const put=n=>library.put({id,name:'Тест',updated:n,project:{name:'main.ter',version:2,code:'пиши '+n,assets:[],scripts:[],controls:[]}});
 await put(1);return {root,library,id,file,put};
}
test('failure writing a backup leaves the original intact, no temp file and the next save works',async t=>{
 const {root,library,id,file,put}=await fixture(t);
 const original=await fs.readFile(file);await fs.mkdir(file+'.bak');
 await assert.rejects(put(2),/обычный файл/);
 assert.deepEqual(await fs.readFile(file),original);
 assert.equal((await fs.readdir(root)).some(p=>p.endsWith('.tmp')),false);
 await fs.rmdir(file+'.bak');await put(3);
 assert.deepEqual(await fs.readFile(file+'.bak'),original);
 assert.equal((await library.read(id)).project.code,'пиши 3');
});
test('a damaged primary cannot replace the last valid backup during recovery',async t=>{
 const {library,id,file,put}=await fixture(t);await put(2);
 const backup=await fs.readFile(file+'.bak');
 await fs.writeFile(file,'{"project":');
 await put(3);
 assert.equal((await library.read(id)).project.code,'пиши 3');
 assert.ok((await fs.readFile(file+'.bak')).equals(backup),'lost known good copy');
 assert.equal((await library.read(id,true)).project.code,'пиши 1');
});
