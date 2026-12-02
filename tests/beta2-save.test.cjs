const {test}=require('node:test'),assert=require('node:assert/strict');
const {SaveSession}=require('../desktop/save-session.cjs');
test('failed Save As preserves previous destination; later saves recover',async()=>{
 const writes=[],s=new SaveSession(async(p,t)=>{if(p==='bad')throw Error('disk full');writes.push([p,t])});s.setPath('old');
 await assert.rejects(s.save({as:true,text:'new'},async()=>'bad'),/disk full/);
 assert.equal(s.path,'old');await s.save({text:'recovered'},()=>assert.fail('unexpected dialog'));
 assert.deepEqual(writes,[['old','recovered']]);
});
test('concurrent saves serialize dialogs and writes in request order',async()=>{
 const events=[],s=new SaveSession(async(p,t)=>{events.push(t);await new Promise(r=>setTimeout(r,5))});
 await Promise.all([s.save({text:'first'},async()=>{events.push('dialog');return 'chosen'}),s.save({text:'second'},()=>assert.fail('duplicate dialog'))]);
 assert.deepEqual(events,['dialog','first','second']);
});
test('cancelled Save As retains path and writes nothing',async()=>{const s=new SaveSession(()=>assert.fail());s.setPath('old');assert.equal(await s.save({as:true,text:'x'},async()=>null),null);assert.equal(s.path,'old')});
test('opening another document during a write does not redirect its next save',async()=>{let finish;const s=new SaveSession(()=>new Promise(r=>finish=r));s.setPath('old');const pending=s.save({text:'old data'},()=>assert.fail());await new Promise(r=>setImmediate(r));s.setPath('new');finish();await pending;assert.equal(s.path,'new')});
test('queued old-document save is rejected after opening a different document',async()=>{let finish;const writes=[],s=new SaveSession((file,text)=>{writes.push([file,text]);return new Promise(r=>finish=r)});s.setPath('old');const first=s.save({text:'first'},()=>assert.fail());const queued=s.save({text:'queued old'},()=>assert.fail());const rejected=assert.rejects(queued,/Проект изменился/);await new Promise(r=>setImmediate(r));s.setPath('new');finish();await first;await rejected;assert.deepEqual(writes,[['old','first']]);assert.equal(s.path,'new')});
