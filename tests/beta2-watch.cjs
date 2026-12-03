const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),lo=html.indexOf('const Liter=(()=>{'),hi=html.indexOf("if(typeof module!=='undefined')module.exports=Liter;",lo);
const Liter=new Function(html.slice(lo,hi)+';return Liter;')();

test('stop on matching scoped expression; failed conditions pause for inspection; resume preserves handlers',()=>{
 const errors=[],trace=[];let condition='вес>=3',line=0;
 const code=`итог=0
при событие("партия")
 локально вес=аргументы[0]
 итог+=вес
конец
при событие("партия")
 запиши(итог)
конец`;
 const r=Liter.runtime({запиши:x=>trace.push(x)},{debug:(l,f)=>l===line&&f==='линия.ter'&&condition,onError:e=>errors.push(e.message)});
 r.start(Liter.compile(code,'линия.ter'));line=4;
 r.globals.вызови('партия',1);r.frame(.01);
 assert.equal(r.paused,false);assert.equal(r.globals.итог,1);
 r.globals.вызови('партия',3);r.frame(.01);
 let info=r.debugInfo();assert.equal(info.reason,'условие');assert.equal(info.line,4);assert.equal(info.file,'линия.ter');
 assert.deepEqual(r.debugWatch('вес+итог'),{ok:true,value:4});
 assert.deepEqual(r.debugWatch('аргументы[0]'),{ok:true,value:3});assert.equal(r.globals.итог,1);
 r.debugContinue();r.frame(.01);assert.deepEqual(trace,[1,4]);
 condition='нет_переменной';r.globals.вызови('партия',2);r.frame(.01);info=r.debugInfo();
 assert.equal(info.reason,'ошибка условия');assert.match(info.message,/нет_переменной/);
 r.debugContinue();r.frame(.01);assert.deepEqual(trace,[1,4,6]);assert.deepEqual(errors,[]);
});
test('inspection never executes computed accessors or code supplied as an expression',()=>{
 let invoked=0;
 const obj=Object.defineProperty({полки:[5,7]},'стоимость',{enumerable:true,get(){invoked++;return 42}});
 const r=Liter.runtime({склад:obj,побочный:()=>invoked++},{debug:l=>l===2});
 r.start(Liter.compile('масса=2\nмасса+=1'));
 assert.equal(r.debugInfo().reason,'точка');
 for(const expression of ['склад.стоимость','побочный()','неизвестный','склад["constructor"]','масса=5','верни 1\nмасса=0']){
  assert.equal(r.debugWatch(expression).ok,false,expression);
 }
 assert.deepEqual(r.debugWatch('склад.полки[1]*масса'),{ok:true,value:14});
 assert.equal(r.debugWatch('склад').value.стоимость,'[вычисляемое свойство]');
 assert.equal(r.debugWatch('нет и неизвестный').value,false);
 assert.equal(invoked,0);r.debugContinue();assert.equal(r.globals.масса,3);
 assert.equal(r.debugWatch('масса').ok,false);
});

test('function timings count nested execution, omit suspended wall time, and stay off in normal games',()=>{
 let now=0;
 const controlled=new Function('performance',html.slice(lo,hi)+';return Liter;')({now:()=>now});
 const code=`функция вложенная()
  расход(2)
конец
асинхронная функция заявка()
  вложенная()
  ждать(0)
  расход(3)
конец
з=заявка()`;
 const r=controlled.runtime({расход:n=>{now+=n}},{debug:()=>false});
 r.start(controlled.compile(code,'работа.ter'));now+=5000;r.frame(.02);
 const rows=r.functionProfile(),fn=n=>rows.find(row=>row.name===n);
 assert.equal(fn('заявка').file,'работа.ter');assert.equal(fn('заявка').calls,1);assert.equal(fn('заявка').line,4);
 assert.equal(fn('заявка').totalMs,5);assert.equal(fn('заявка').segments,2);
 assert.equal(fn('вложенная').totalMs,2);assert.equal(fn('вложенная').calls,1);
 const other=controlled.runtime({расход:()=>{}});other.start(controlled.compile(code));other.frame(.02);
 assert.deepEqual(other.functionProfile(),[]);
});
