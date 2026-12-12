'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{normalize}=require('../engine/multiplayer-settings.cjs'),Codec=require('../engine/project-codec.cjs');
test('project multiplayer defaults, bounds and closed settings schema',()=>{
 const d=normalize();assert.equal(d.enabled,true);assert.deepEqual(d.modes,['dedicated','host','lan']);assert.equal(normalize({tickHz:10}).snapshotHz,10);
 for(const bad of [{enabled:1},{modes:['host','host']},{modes:['other']},{maxPlayers:1},{tickHz:9},{tickHz:20,snapshotHz:21},{connectTimeoutMs:999},{discoveryTimeoutMs:3001},{resumeMs:120001},{unknown:true},JSON.parse('{"__proto__":{"x":1}}')])assert.throws(()=>normalize(bad),/Мультиплеер/);
 assert.equal({}.x,undefined)
});
test('native v3 codec retains policy and rejects invalid extension before apply',()=>{
 const p={version:2,name:'test.ter',code:'пиши 1',assets:[],scripts:[],controls:[],multiplayer73:normalize({modes:['host','lan'],maxPlayers:6,tickHz:25,snapshotHz:10})};
 const {file}=Codec.encode(p);assert.equal(file.extensions.multiplayer73.tickHz,25);assert.deepEqual(Codec.decode(file).multiplayer73,p.multiplayer73);
 assert.throws(()=>Codec.encode({...p,multiplayer73:{snapshotHz:999}}),/Мультиплеер/);
 assert.throws(()=>Codec.decode({...file,extensions:{...file.extensions,multiplayer73:{enabled:'bad'}}}),/Мультиплеер/)
});
