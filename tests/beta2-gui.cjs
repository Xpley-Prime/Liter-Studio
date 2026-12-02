const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{let b;try{b=await chromium.launch({channel:'msedge',headless:true})}catch{b=await chromium.launch({channel:'chrome',headless:true})}try{const p=await b.newPage({viewport:{width:1280,height:800}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);await p.waitForFunction(()=>typeof engine!=='undefined'&&engine);
 const program=`меню(да)
попадания = 0
отмены = 0
панель = гуи_контейнер("bag", 5, 5, 90, 90)
предмет = гуи_панель("item", 10, 10, 15, 15, "красный")
предмет.слой = 2
слот = гуи_панель("slot", 65, 60, 25, 25, "синий")
гуи_родитель("item", "bag")
гуи_родитель("slot", "bag")
гуи_перетаскивание("item", да)
гуи_перетаскивание("slot", нет, да)
при "гуи:slot:drop"
 событие_слота = гуи_событие("slot", "drop")
 если событие_слота.источник == "item"
  попадания += 1
 конец
конец
при "гуи:item:cancel"
 отмены += 1
конец`;
 await p.evaluate(s=>{load(s,'inventory.ter');run()},program);assert.equal(await p.evaluate(()=>running),true,await p.locator('#log').innerText());
 const item=p.locator('[data-widget="item"]'),slot=p.locator('[data-widget="slot"]');let a=await item.boundingBox(),s=await slot.boundingBox();assert.ok(a&&s);assert.equal(await item.evaluate(e=>e.parentElement.dataset.widget),'bag');
 await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();await p.mouse.move(s.x+s.width/2,s.y+s.height/2,{steps:10});await p.waitForTimeout(100);let moved=await item.boundingBox();assert.ok(moved.x>a.x+10&&moved.y>a.y+10);await p.mouse.up();await p.waitForFunction(()=>rt.globals.попадания===1);console.log('PASS public Liter program receives drop after real pointer drag; item follows cursor');
 a=await item.boundingBox();await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();await p.mouse.move(a.x+10,a.y+10,{steps:3});await p.keyboard.press('Escape');await p.mouse.up();await p.waitForFunction(()=>rt.globals.отмены===1);let cancelled=await item.boundingBox();assert.ok(Math.abs(cancelled.x-a.x)<1&&Math.abs(cancelled.y-a.y)<1);console.log('PASS Escape cancels drag and restores position');
 const hierarchy=await p.evaluate(()=>{let a=engine.api,cycle=false;try{a.гуи_родитель('bag','bag')}catch{cycle=true}let o=a.гуи_панель('px',0,0,20,20,'белый');a.гуи_единицы('px','px');a.гуи_родитель('px','bag');a.гуи_якорь('px',.5,.5,.5,.5);engine.render();let r=a.гуи_границы('px'),parent=a.гуи_границы('bag');a.гуи_удали('bag');engine.render();let removed=false;try{a.гуи('item')}catch{removed=true}return {cycle,removed,width:r.ширина,center:Math.abs(r.х+r.ширина/2-parent.х-parent.ширина/2)<1}});assert.deepEqual(hierarchy,{cycle:true,removed:true,width:20,center:true});assert.deepEqual(errors,[]);console.log('PASS anchors/pivot, px size, cycle rejection and subtree removal');
 await p.evaluate(()=>{load('меню(да)\nизменения=0\nполе=гуи_поле("text", "", 5, 5, 80, 15)\nфлаг=гуи_флажок("check", "Включено", 5, 25, 80, 15)\nползунок=гуи_слайдер("range", 5, 45, 80, 15, 0, 10, 5, 1)\nсписок=гуи_список("select", ["Первый", "Второй"], 5, 65, 80, 15)\nпри "гуи:text:change"\n изменения+=1\nконец','controls.ter');run()});
 await p.locator('[data-widget="text"] input').fill('Привет Q');await p.locator('[data-widget="check"] input').check();await p.locator('[data-widget="select"] select').selectOption('1');await p.locator('[data-widget="range"] input').focus();await p.keyboard.press('ArrowRight');await p.waitForFunction(()=>rt.globals.изменения>0);
 const values=await p.evaluate(()=>({text:rt.globals.поле.текст,checked:rt.globals.флаг.значение,selected:rt.globals.список.значение,slider:rt.globals.ползунок.значение,gameKeys:[...engine.keys]}));assert.deepEqual(values,{text:'Привет Q',checked:true,selected:1,slider:6,gameKeys:[]});assert.deepEqual(errors,[]);console.log('PASS native text/checkbox/select/slider synchronize public Liter state without leaking keyboard input');
 for(const name of ['GUI_INVENTORY.ter','GUI_CHARACTER.ter']){let source=require('fs').readFileSync(path.resolve(__dirname,'../EXAMPLES/'+name),'utf8');await p.evaluate(({source,name})=>{load(source,name);run()},{source,name});assert.equal(await p.evaluate(()=>running),true,await p.locator('#log').innerText());await p.waitForTimeout(100);assert.equal(await p.evaluate(()=>running),true,await p.locator('#log').innerText())}
 await p.locator('[data-widget="экипировка"] input').uncheck();await p.waitForFunction(()=>rt.globals.броня.видимый===false);let viewport=await p.locator('[data-widget="персонаж"]').boundingBox();await p.mouse.move(viewport.x+viewport.width*.8,viewport.y+viewport.height*.5);await p.waitForFunction(()=>rt.globals.тело.поворот>20);assert.deepEqual(errors,[]);console.log('PASS editable examples run; real preview character follows cursor and equipment checkbox changes its model');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
