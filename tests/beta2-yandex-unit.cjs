'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{Bridge,safeData}=require('../engine/yandex-bridge.cjs');
function fixture(){
 const events=new Map(),calls=[],data={},tokens=new Map(),state={authorized:false},cb={};
 const player={isAuthorized:()=>state.authorized,getUniqueID:()=> 'user-1',getData:async keys=>keys?Object.fromEntries(keys.filter(k=>k in data).map(k=>[k,data[k]])):{...data},setData:async d=>Object.assign(data,d)};
 const payments={getCatalog:async()=>[{id:'coins',title:'Coins',price:'10',priceValue:'10',priceCurrencyCode:'RUB'}],getPurchases:async()=>[...tokens.values()],purchase:async({id,developerPayload})=>{let row={productID:id,purchaseToken:'token-1',developerPayload};tokens.set(row.purchaseToken,row);return row},consumePurchase:async t=>{if(!tokens.delete(t))throw Error('Consumed')}}
 const sdk={environment:{i18n:{lang:'ru'}},features:{LoadingAPI:{ready:()=>calls.push('ready')},GameplayAPI:{start:()=>calls.push('start'),stop:()=>calls.push('stop')}},on:(e,f)=>events.set(e,f),off:(e,f)=>{assert.equal(events.get(e),f);events.delete(e)},getPlayer:async()=>player,auth:{openAuthDialog:async()=>{state.authorized=true}},getPayments:async()=>payments,adv:{showFullscreenAdv:({callbacks})=>{cb.ad=callbacks},showRewardedVideo:({callbacks})=>{cb.ad=callbacks}}};
 return {sdk,events,calls,cb,data,tokens}
}
async function tick(){await new Promise(r=>setImmediate(r))}
test('lifecycle, actual reward callback, modal lock, platform pause, duplicate callbacks & disposal',async()=>{
 let f=fixture(),reasons=new Set(),ev=[],b;
 b=new Bridge({onPause:(r,v)=>{v?reasons.add(r):reasons.delete(r);b.setGameplay(reasons.size===0)},emit:(...x)=>ev.push(x),adTimeout:100});
 assert.equal(b.setGameplay(true),false);
 const a=b.init(async()=>f.sdk);assert.equal(a,b.init(()=>{throw Error('second init')}));await a;
 assert.equal(b.language(),'ru');b.ready();b.ready();b.setGameplay(true);b.setGameplay(true);assert.deepEqual(f.calls,['ready','start']);
 let p=b.ad(true);await tick();assert.deepEqual(f.calls,['ready','start','stop']);assert.ok(reasons.has('modal'));
 await assert.rejects(b.auth(),/уже открыта/);
 f.events.get('game_api_pause')();f.events.get('game_api_pause')();f.cb.ad.onOpen();f.cb.ad.onRewarded();f.cb.ad.onRewarded();f.cb.ad.onClose();f.cb.ad.onError('late');
 assert.deepEqual(await p,{показано:true,награда:true,ошибка:''});assert.deepEqual([...reasons],['platform']);assert.equal(b.playing,false);
 f.events.get('game_api_resume')();assert.equal(b.playing,true);assert.deepEqual(ev.map(x=>x[0]),['яндекс_пауза','яндекс_возврат']);
 p=b.ad(true);await tick();f.cb.ad.onOpen();f.cb.ad.onClose();assert.equal((await p).награда,false);
 p=b.ad(false);await tick();f.cb.ad.onError(Error('offline'));assert.deepEqual(await p,{показано:false,награда:false,ошибка:'offline'});
 p=b.ad(false);assert.match((await p).ошибка,/Истекло/);assert.equal(reasons.size,0);
 b.dispose();assert.equal(f.events.size,0);assert.equal(f.calls.at(-1),'stop');assert.throws(()=>b.language(),/недоступен/)
});
test('player, cloud limits, purchase list and explicit consumption',async()=>{
 let now=0,f=fixture(),b=new Bridge({now:()=>now});await b.init(()=>f.sdk);assert.deepEqual(await b.playerInfo(),{авторизован:false,id:'user-1'});assert.equal((await b.auth()).авторизован,true);
 assert.equal(await b.save({coins:12,nested:{level:3}}),true);assert.deepEqual(await b.load(['coins']),{coins:12});assert.deepEqual(await b.load(),{coins:12,nested:{level:3}});
 await assert.rejects(b.save({x:'x'.repeat(185000)}),/размер/i);
 for(let i=1;i<100;i++)await b.save({n:i});await assert.rejects(b.save({n:100}),/Лимит/);now=300001;await b.save({n:100});
 assert.equal((await b.catalog())[0].id,'coins');let bought=await b.purchase('coins','order-1');assert.deepEqual(bought,{id:'coins',токен:'token-1',данные:'order-1'});assert.deepEqual(await b.purchases(),[bought]);await assert.rejects(b.consume('unknown'),/Токен/);assert.equal(f.tokens.size,1);
 await b.save({rewarded:'token-1',coins:22});assert.equal(await b.consume('token-1'),true);assert.deepEqual(await b.purchases(),[]);await assert.rejects(b.consume('token-1'),/Токен/);
 const c={};c.c=c;assert.throws(()=>safeData(c),/циклические/);assert.throws(()=>safeData(JSON.parse('{"__proto__":{"x":1}}')),/ключ/);assert.throws(()=>safeData({get x(){throw Error('getter executed')}}),/Getter/);
});
test('missing or broken SDK cannot report successful readiness',async()=>{
 let b=new Bridge({initTimeout:20});assert.throws(()=>b.ready(),/недоступен/);await assert.rejects(b.init(()=>({})),/обязательные/);
 b=new Bridge({initTimeout:20});await assert.rejects(b.init(()=>new Promise(()=>{})),/истекло/i);
});


test('leaderboards use current SDK namespace with authorization and quotas',async()=>{
 let now=0,f=fixture(),b=new Bridge({now:()=>now}),allowed=false,saved=null;
 const row={rank:1,score:42,extraData:'round',player:{publicName:'Игрок',uniqueID:'test'}};
 f.sdk.isAvailableMethod=async name=>allowed&&name.startsWith('leaderboards.');
 f.sdk.leaderboards={setScore:async(...args)=>{saved=args},getPlayerEntry:async()=>row,getEntries:async(name,options)=>{assert.deepEqual(options,{quantityTop:10,includeUser:true,quantityAround:3});return {userRank:1,entries:[row]}}};
 await b.init(()=>f.sdk);await assert.rejects(b.score('top',42),/авторизацию/);allowed=true;
 assert.equal(await b.score('top',42,'round'),true);assert.deepEqual(saved,['top',42,'round']);await assert.rejects(b.score('top',43),/Лимит/);now=1000;await b.score('top',43);
 let r={место:1,результат:42,данные:'round',имя:'Игрок',id:'test'};
 assert.deepEqual(await b.rating('top'),r);assert.deepEqual(await b.leaderboard('top',10,true,3),{место:1,записи:[r]});await assert.rejects(b.leaderboard('top',21),/1..20/);await assert.rejects(b.score('top',-1),/неотрицательное/);
});
