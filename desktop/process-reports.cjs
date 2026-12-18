'use strict';
// A renderer can no longer run page handlers after it exits. Keep only the
// numerical exit data in the surviving main process. Do not copy URLs or argv.
const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
const reasons=new Set(['abnormal-exit','killed','crashed','oom','launch-failed','integrity-failure','memory-eviction']);
const kinds=new Set(['renderer','GPU','Utility','Zygote','Sandbox helper','unknown']);
function filter(row){
 if(!row||typeof row.at!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(row.at)||
    typeof row.version!=='string'||!/^[\w.-]{1,60}$/.test(row.version)||!Number.isInteger(row.exitCode))return null;
 return {at:row.at,version:row.version,type:kinds.has(row.type)?row.type:'unknown',
  reason:reasons.has(row.reason)?row.reason:'unknown',exitCode:row.exitCode};
}
function installReports(app,contents){
 const dir=app.getPath('userData'),file=path.join(dir,'studio-process-exits.json');
 let rows=[],failed=false;
 try{
  const st=fs.lstatSync(file);
  if(st.isFile()&&st.size<=8192)rows=JSON.parse(fs.readFileSync(file,'utf8')).slice(-5).map(filter).filter(Boolean);
  else failed=true;
 }catch(e){if(e.code!=='ENOENT')failed=true}
 function write(next){
  // The user can quit immediately after the outage. Commit the small record
  // before returning to Electron's event loop.
  const temp=path.join(dir,'.exit-'+randomUUID()+'.tmp');
  try{
   fs.writeFileSync(temp,JSON.stringify(next),{flag:'wx',mode:0o600});
   fs.renameSync(temp,file);failed=false;
  }catch{
   try{fs.unlinkSync(temp)}catch{}
   failed=true;
  }
 }
 function record(type,detail){
  if(!detail||detail.reason==='clean-exit')return;
  const item=filter({at:new Date().toISOString(),version:app.getVersion(),type,reason:detail.reason,exitCode:detail.exitCode});
  if(!item)return;
  rows=[...rows.slice(-4),item];
  write(rows);
 }
 const child=(_event,detail)=>record(detail.type,detail);
 const renderer=(_event,detail)=>record('renderer',detail);
 contents.on('render-process-gone',renderer);
 app.on('child-process-gone',child);
 contents.once('destroyed',()=>app.removeListener('child-process-gone',child));
 return {get:()=>({rows:rows.map(r=>({...r})),failed}),clear(){
  write([]);if(!failed)rows=[];
  return !failed;
 }};
}
module.exports={installReports};
