const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path');
const {OpenFiles}=require('../desktop/open-files.cjs');
const {inspectAddon}=require('../desktop/addon-package.cjs');
test('unsupported formats are skipped before any file read or renderer dispatch',async()=>{
 const queue=new OpenFiles(require('../package.json').version);
 queue.add(['--inspect','level.terproj.txt', 'notes.pdf','unknown.html'],process.cwd());
 assert.equal(await queue.next(),null);
 queue.add(['level.ter.exe','EXAMPLES/Маяк.teraddon'],process.cwd());
 const item=await queue.next();
 assert.equal(item.kind,'teraddon');assert.equal(item.addon.installable,true);
 assert.equal(queue.finish(item.ticket,false),null);assert.equal(await queue.next(),null);
});
test('incompatible resource packages and interrupted downloads do not produce importable assets',async()=>{
 const bytes=await fs.readFile(path.join(__dirname,'../EXAMPLES/Маяк.teraddon'));
 await assert.rejects(inspectAddon(bytes,'3.0.0'));
 await assert.rejects(inspectAddon(bytes.subarray(0,32),require('../package.json').version));
});
