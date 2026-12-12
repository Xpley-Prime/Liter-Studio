const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:process.env.LITER_CHANNEL||'msedge',args:['--disable-webgl']});
 try{
  const p=await b.newPage({viewport:{width:1500,height:950}}),errors=[];
  p.setDefaultTimeout(4000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  await p.waitForFunction(()=>typeof dockReady11!=='undefined'&&dockReady11);
  await p.evaluate(async()=>{
   load('меню(да)\n','выбор.ter');
   const c=document.createElement('canvas');c.width=c.height=64;
   const ctx=c.getContext('2d');ctx.strokeStyle='#c8ad66';ctx.lineWidth=6;ctx.strokeRect(4,4,56,56);
   LiterAssets.set('frame.png',await decodeAsset('frame.png','image',c.toDataURL()));
   $('guiEditor').click();
  });
  const control=label=>p.locator('#guiProps').getByLabel(label,{exact:true});
  async function set(label,v){
   const el=control(label);
   if(await el.evaluate(e=>e.tagName)==='SELECT')await el.selectOption(v);
   else {await el.fill(String(v));await el.press('Tab')}
  }
  async function add(type,y,caption){
   await p.locator('#guiType').selectOption(type);await p.locator('#guiAdd').click();
   await set('Y',y);
   if(caption)await set('Текст / файл',caption);
  }
  await add('переключатель',3,'Лес');await set('Группа выбора','Карта');await set('Отмечен при запуске','да');
  await add('переключатель',17,'Пещера');await set('Группа выбора','Карта');await set('Отмечен при запуске','да');
  assert.deepEqual(await p.evaluate(()=>guiItems.map(q=>q.checked)),[false,true]);
  await p.locator('#guiUndo14').click();assert.equal(await p.evaluate(()=>guiItems[0].checked),true);await p.locator('#guiRedo14').click();
  await add('флажок',31,'Тени');await set('Отмечен при запуске','да');
  await add('поле',45);await set('Многострочный ввод','да');await set('Текст с переносами','Строка А\nСтрока Б');
  await add('список',59);await set('Варианты по строкам','Туман\nДождь\nСнег');await set('Выбор при запуске','1 · Дождь');
  await add('слайдер',73);await set('Максимум',100);await set('Минимум',10);await set('Шаг значения',5);await set('Стартовое значение',55);
  await set('Шаг значения',0);assert.equal(await p.evaluate(()=>guiItems.at(-1).step),5);
  await add('контейнер',3);await set('X',58);await set('Высота',82);
  await set('Угол Y',12);
  await set('Стиль: фон','#000000');await set('Маска','прямоугольник');await set('Отступ маски (%)',2);
  await set('Nine-slice изображение','frame.png');
  for(const [k,v] of Object.entries({верх:7,право:6,низ:5,лево:4}))await set('Срез: '+k,v);
  await set('Стиль: прозрачность','задать');await set('Стиль: прозрачность — значение',.8);
  await set('Свойство анимации','фон');await set('При показе','анимировать');
  await control('Позиция анимации GUI').evaluate(e=>{e.value=.5;e.dispatchEvent(new Event('input'))});
  const box=p.locator('#guiPreview [data-widget="контейнер1"]');
  assert.equal(await box.evaluate(e=>e.style.backgroundColor),'rgb(128, 128, 128)');
  assert.ok(await control('Имя').isVisible());assert.ok(!await control('Текст / файл').isVisible());
  if(process.env.LITER_GUI_PROOF)await p.screenshot({path:process.env.LITER_GUI_PROOF});
  assert.equal(await p.locator('#guiPreview [data-widget="флажок1"]').evaluate(e=>getComputedStyle(e).color),'rgb(255, 255, 255)');
  await p.locator('#guiApply').click();
  const code=await p.locator('#code').inputValue();
  assert.match(code,/гуи_угол\("контейнер1", 0, 12, 0\)/);
  assert.match(code,/гуи_девять\("контейнер1", "frame.png", 7, 6, 5, 4, 8\)/);
  await p.evaluate(async()=>{const saved=JSON.parse(JSON.stringify(pack()));load('пиши 0','другой.ter');await restoreProject(saved);run()});
  assert.equal(await p.evaluate(()=>running),true,await p.locator('#log').innerText());
  async function exercise(page){
   page.setDefaultTimeout(5000);
   const get=(n,child)=>page.locator('[data-widget="'+n+'"] '+child);
   const r1=get('переключатель1','input'),r2=get('переключатель2','input');
   assert.equal(await r1.isChecked(),false);assert.equal(await r2.isChecked(),true);
   assert.equal(await get('поле1','textarea').inputValue(),'Строка А\nСтрока Б');
   assert.equal(await get('список1','select').inputValue(),'1');assert.equal(await get('слайдер1','input').inputValue(),'55');
   await page.evaluate(()=>engine.api.гуи_события());
   await get('переключатель1','label').click();assert.equal(await r2.isChecked(),false);
   await r1.press('ArrowRight');assert.equal(await r2.isChecked(),true);
   await get('флажок1','label').click();
   await get('поле1','textarea').fill('А\nБ');await get('список1','select').selectOption('2');await get('слайдер1','input').press('ArrowRight');
   const state=await page.evaluate(()=>{
    const a=engine.api,g=a.гуи;
    const ev=a.гуи_события().filter(e=>e.тип==='change'&&e.группа).map(e=>[e.имя,e.группа]);
    const one=g('переключатель1'),two=g('переключатель2');
    one.группа='режим';one.значение=true;
    const independent=two.значение;
    one.группа='Карта';one.сквозной=true;two.отключен=true;engine.render();
    return [ev,independent,one.значение,two.значение,g('флажок1').значение,g('поле1').текст,g('список1').значение,g('слайдер1').значение];
   });
   assert.deepEqual(state,[[['переключатель1','Карта'],['переключатель2','Карта']],true,true,false,false,'А\nБ',2,60]);
   assert.ok(await r1.isDisabled()&&await r2.isDisabled());
   await page.waitForFunction(()=>engine.api.гуи('контейнер1').стили.normal.фон==='#ffffff');
  }
  const html=await p.evaluate(()=>gameHTML());
  await exercise(p);
  const g=await b.newPage();g.on('pageerror',e=>errors.push(e.message));
  await g.route('https://liter.invalid/**',r=>r.fulfill({contentType:'text/html',body:html}));
  await g.goto('https://liter.invalid/');await g.locator('#gameStart').click();
  await g.waitForFunction(()=>running);await exercise(g);
  const source=require('node:fs').readFileSync(path.resolve(__dirname,'../EXAMPLES/GUI_CHOICES.ter'),'utf8').replaceAll('\r','');
  assert.equal(await p.evaluate(()=>examples['Выбор маршрута']),source);
  await p.evaluate(s=>{load(s,'маршрут.ter');run()},source);
  assert.equal(await p.evaluate(()=>running),true,await p.locator('#log').innerText());
  await p.locator('[data-widget="перевал"] label').click();
  await p.locator('[data-widget="погода"] select').selectOption('2');
  await p.waitForFunction(()=>engine.api.гуи('расход').текст.endsWith('11 л'));
  assert.deepEqual(errors,[]);console.log('GUI form editing, undo, style sampling, save/reopen, keyboard and pointer in Studio and exported HTML PASS');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
