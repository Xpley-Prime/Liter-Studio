'use strict';
const path=require('node:path');
const {atomicWrite}=require('./projects.cjs');
// Serialize dialog selection together with writes; a failed Save As must not
// redirect subsequent saves away from the last successfully saved document.
class SaveSession {
 constructor(write=atomicWrite){this.path=null;this.queue=Promise.resolve();this.write=write;this.revision=0}
 setPath(file){this.path=file;this.revision++}
 save(request,choose){
  const requestedRevision=this.revision;
  const task=this.queue.then(async()=>{
   if(requestedRevision!==this.revision)throw Error('Проект изменился до начала сохранения; повторите сохранение текущего проекта');
   let target=this.path,revision=this.revision;
   if(request.as||!target){target=await choose(request.name);if(!target)return null}
   await this.write(target,request.text,true);
   if(revision===this.revision)this.path=target;
   return {name:path.basename(target)};
  });
  this.queue=task.catch(()=>{});
  return task;
 }
}
module.exports={SaveSession};
