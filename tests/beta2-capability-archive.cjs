'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),A=require('../engine/capability-archive.cjs'),{zip}=require('./addon-zip-fixture.cjs');
const u=s=>new TextEncoder().encode(s);
test('standard ZIP roundtrip Unicode nested text and binary, deterministic stored and DEFLATE',async()=>{
 const entries=[{name:'папка/текст.txt',bytes:u('Литер 🌍')},{name:'data/table.bin',bytes:new Uint8Array([0,1,127,128,255])},{name:'logs/repeated.txt',bytes:u('hello world! '.repeat(1000))}];
 const packed=await A.pack(entries);const read=await A.unpack(packed);assert.deepEqual(read,entries);const stored=await A.pack(entries,{compress:false});assert.ok(packed.length<stored.length);assert.deepEqual(await A.unpack(stored),entries);
 assert.deepEqual(await A.unpack(await A.pack([])),[]);assert.equal(A.crc32(u('123456789')),0xcbf43926);
 let external=zip([{name:'nested/hello.txt',data:'abcd'.repeat(200),method:8},{name:'a.bin',data:Buffer.from([0,3,255])}]);assert.equal(new TextDecoder().decode((await A.unpack(external))[0].bytes),'abcd'.repeat(200));
});
test('deny path traversal, duplicates, parent file, symlinks, malformed CRC and bounds',async()=>{
 for(let name of ['../escape.txt','/abs.txt','C:/x','a\\b','a/../../b','CON.txt','a.','a//b']){await assert.rejects(A.pack([{name,bytes:u('x')}]),/ZIP:/);await assert.rejects(A.unpack(zip([{name,data:'x'}])),/ZIP:/)}
 await assert.rejects(A.pack([{name:'A',bytes:u('x')},{name:'a',bytes:u('y')}]),/повторяющийся/);
 await assert.rejects(A.pack([{name:'a',bytes:u('x')},{name:'a/b',bytes:u('y')}]),/родительским/);
 await assert.rejects(A.unpack(zip([{name:'A',data:'x'},{name:'a',data:'y'}])),/повторяющийся/);
 await assert.rejects(A.unpack(zip([{name:'symlink',data:'../../secret',mode:0o120777}])),/специальный|ссылка/);
 let malformed=Buffer.from(await A.pack([{name:'a.txt',bytes:u('hello')}],{compress:false}));malformed[30+5]=0;await assert.rejects(A.unpack(malformed),/контрольная сумма/);
 await assert.rejects(A.unpack(malformed.subarray(0,20)),/размер/);await assert.rejects(A.pack([{name:'big',bytes:new Uint8Array(A.MAX_FILE+1)}]),/размер/);
 let ctrl=new AbortController();ctrl.abort();await assert.rejects(A.pack([{name:'a',bytes:u('x')}],{signal:ctrl.signal}),/abort/i);
});
test('WebCrypto vectors and strict UTF-8/Base64',async()=>{
 const txt='Литер 🎮';assert.equal(A.base64ToText(A.textToBase64(txt)),txt);
 for(const bad of ['A','%%==','a===','AB=='])assert.throws(()=>A.fromBase64(bad));
 assert.throws(()=>A.base64ToText('/w=='));
 assert.equal(await A.sha256('abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
 assert.equal(await A.hmacSha256('key','The quick brown fox jumps over the lazy dog'),'f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8');
 let random=A.fromBase64(A.randomBase64(32));assert.equal(random.length,32);assert.notDeepEqual(random,new Uint8Array(32));assert.throws(()=>A.randomBase64(4097));
});
