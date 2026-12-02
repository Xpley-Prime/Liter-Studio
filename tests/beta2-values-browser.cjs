const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
(async()=>{
 let browser;
 try{
  try{browser=await chromium.launch({channel:'msedge',args:['--disable-webgl']})}
  catch{browser=await chromium.launch({channel:'chrome',args:['--disable-webgl']})}
  const page=await browser.newPage();
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.waitForFunction(()=>typeof engine!=='undefined'&&engine);
  const output=await page.evaluate(()=>{
   const rt=Liter.runtime(engine.api,{filename:'значения.ter'});
   rt.start(Liter.compile(`число n = число("3")
строка s = текст(n)
логика b = да
массив a = [0, s, нет, пусто]
словарь d = {ноль: a[0]}
вектор2 uv = вектор2(3, 4)
вектор3 v = вектор3(3, 4, 0)
цвет c = "#49aa60"
объект герой = куб("сфера", 1, 2, 3, 1, 1, 1, c)
любой z = 2
z = "строка"
строка? maybe = пусто
двигай(герой, (v + v - v) * 2 / 2)
unit=нормализуй(v)
zero=нормализуй(вектор2(0, 0))
cross=векторное(вектор3(1, 0, 0), вектор3(0, 1, 0))
dot=скалярное(uv,вектор2(1, 2))
перенос=вектор3(герой.х, герой.у, герой.з)
позиция(герой, перенос * 2)
`,'значения.ter'));
   const g=rt.globals,invalid=[];
   for(const [type,value] of [['число','"0"'],['строка','1'],['логика','0'],['массив','{}'],['словарь','[]'],['вектор2','вектор3(1,2,3)'],['вектор3','вектор2(1,2)'],['цвет','1'],['объект','нет']]){
    const code=type+'? опция=пусто\nопция='+value;
    try{Liter.runtime(engine.api,{filename:'ошибка.ter'}).start(Liter.compile(code,'ошибка.ter'))}
    catch(e){if(e.file==='ошибка.ter'&&e.line===2&&e.message.includes('Ожидался тип'))invalid.push(type)}
   }
   return {n:g.n,s:g.s,b:g.b,a:g.a,d:g.d.ноль,z:g.z,maybe:g.maybe,uv:g.uv.длина,length:g.v.длина,unit:g.unit.длина,
    dot:g.dot,cross:g.cross.з,zero:g.zero.длина,xyz:[g.герой.х,g.герой.у,g.герой.з],invalid};
  });
  assert.deepEqual(output,{n:3,s:'3',b:true,a:[0,'3',false,null],d:0,z:'строка',maybe:null,uv:5,length:5,unit:1,
   dot:11,cross:1,zero:0,xyz:[8,12,6],invalid:['число','строка','логика','массив','словарь','вектор2','вектор3','цвет','объект']});
  console.log('LANG-02/03 PASS: annotations, nullable, mixed array, conversion compatibility, checks with file/line, vector algebra, zero normalization and actual scene movement.');
 }finally{if(browser)await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
