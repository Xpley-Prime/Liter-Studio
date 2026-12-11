'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{GameStore,GameData,safeTree,gameSnapshot}=require('../engine/game-data.cjs');
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
const plain=x=>JSON.parse(JSON.stringify(x));
class Memory{constructor(){this.map=new Map();this.fail=false}get length(){return this.map.size}key(i){return [...this.map.keys()][i]??null}getItem(k){return this.map.get(k)??null}setItem(k,v){if(this.fail)throw Error('quota simulated failure');this.map.set(k,String(v))}removeItem(k){this.map.delete(k)}}
test('isolated slots, checkpoints, atomic quota refusal, legacy opt-in and corrupt record',()=>{
 const storage=new Memory(),a=new GameStore(storage,A,{maxSlots:3,maxSlotBytes:4096,maxTotalBytes:6000}),b=new GameStore(storage,B);
 const first=gameSnapshot({v:{coins:7},inv:[['key',2]],quests:[],story:[]});
 a.write('slot','main',first);assert.equal(b.read('slot','main'),null);assert.equal(a.read('slot','main').data.v.coins,7);
 b.write('slot','main',{coins:3});assert.equal(a.read('slot','main').data.v.coins,7);
 a.write('checkpoint','main',{x:1});assert.equal(a.list('slot').length,1);assert.equal(a.list('checkpoint').length,1);
 storage.fail=true;assert.throws(()=>a.write('slot','main',{coins:100}),/Не удалось сохранить/);storage.fail=false;assert.equal(a.read('slot','main').data.v.coins,7);
 storage.setItem('liter.game.legacy',JSON.stringify({v:5,inv:[],quests:[],story:[]}));assert.throws(()=>a.importLegacy('legacy'),/согласие/);assert.equal(a.read('slot','legacy'),null);assert.equal(a.importLegacy('legacy','legacy',true),true);assert.equal(a.read('slot','legacy').data.v,5);assert.ok(storage.getItem('liter.game.legacy'));assert.throws(()=>a.importLegacy('legacy','legacy',true),/существует/);
 assert.throws(()=>a.write('slot','fourth',1),/Лимит слотов/);assert.throws(()=>a.write('slot','main','x'.repeat(5000)),/лимит|больше|Слишком много/);assert.equal(a.read('slot','main').data.v.coins,7);
 storage.setItem(a.key('slot','main'),'{broken');assert.throws(()=>a.read('slot','main'),/повреждено/);assert.equal(a.list().find(x=>x.имя==='main').повреждено,true);assert.equal(a.remove('slot','main'),true);assert.equal(b.has('slot','main'),true)
});
test('safe data rejects cycles, unsafe keys, sparse arrays, nonfinite and getters',()=>{
 const c={};c.self=c;for(const v of [c,JSON.parse('{"__proto__":1}'),[1,,3],{n:Infinity},{get a(){throw Error('executed')}}])assert.throws(()=>safeTree(v));assert.throws(()=>gameSnapshot({v:1,inv:[['a',1],['a',2]]}),/Некорректная запись/);assert.deepEqual(plain(safeTree({a:[1,'текст',null]})),{a:[1,'текст',null]});
});
test('locale fallback and formatting, settings snapshot, once-only achievements and restoration',()=>{
 const events=[],g=new GameData((...x)=>events.push(x));assert.deepEqual(g.localize({ru:{greet:'Привет {0}',only:'Только RU'},en:{greet:'Hello {0}'}},'ru'),['ru','en']);
 assert.equal(g.translate('greet',['Литер']),'Привет Литер');g.lang('en');assert.equal(g.translate('greet',['Liter']),'Hello Liter');assert.equal(g.translate('only'),'Только RU');assert.equal(g.translate('missing'),'missing');
 let setting={gain:.3};g.setting('audio',setting);setting.gain=.9;assert.equal(g.setting('audio').gain,.3);
 g.defineAchievement('first',2,'Two steps');assert.equal(g.addProgress('first').получено,false);assert.equal(g.addProgress('first').получено,true);assert.equal(g.addProgress('first',10).прогресс,2);assert.equal(events.filter(x=>x[0]==='достижение:first').length,1);
 const snapshot=plain(g.snapshot()),restored=new GameData();restored.restore(snapshot);restored.localize({ru:{greet:'Привет'},en:{greet:'Hello'}});restored.defineAchievement('first',2,'Two steps');assert.equal(restored.lang(),'en');assert.equal(restored.achievement('first').получено,true);assert.equal(restored.setting('audio').gain,.3);let before=plain(restored.snapshot());assert.throws(()=>restored.restore({settings:{x:1},progress:{x:-1},language:'ru'}));assert.deepEqual(plain(restored.snapshot()),before);
});
