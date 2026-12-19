'use strict';
const {compile,fail,memberName38,compileWatch39}=require('./parser.cjs');
const {schedulerState,advanceTimers,matchingHandlers}=require('./scheduler.cjs');
const {scriptMemory}=require('./memory.cjs');
// Only the trusted game host can select these limits. Add-ons and tools keep
// their smaller fixed allowances, even when the game opts into larger frames.
function gameBudget101(raw={}) {
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).some(k=>k!=='frame'&&k!=='task'))
  throw Error('Некорректные поля бюджета Литера');
 const {frame=200000,task=30000}=raw;
 if(!Number.isInteger(frame)||frame<10000||frame>600000)
  throw Error('Бюджет кадра должен быть целым числом от 10 000 до 600 000');
 if(!Number.isInteger(task)||task<1000||task>100000||task>frame)
  throw Error('Бюджет задачи должен быть целым числом от 1 000 до 100 000 в пределах кадра');
 return Object.freeze({frame,task});
}
function runtime(builtins={},options={}){
 const limits101=options.gameTasks===true?gameBudget101(options.gameBudget):null;
 let eventDepth101=0,shared101=false,spent101=0,last101=0,peak101=0,over101=0,frame101=0;
 const profiling109=!!options.debug;
 let operations109=0,overrun109=null;
 function charge101(amount){
  if(profiling109)operations109+=amount;
  budget-=amount;
  if(shared101){
   spent101+=amount;
   if(spent101>limits101.frame||budget<0){
    const frame=spent101>limits101.frame;
    over101++;
    overrun109={scope:frame?'frame':'task',line:loc,frame:frame101+1,limit:frame?limits101.frame:limits101.task};
    fail('Лимит действий: исчерпан бюджет '+(frame?'кадра '+limits101.frame:'задачи '+limits101.task)+
     '. Кадр '+(frame101+1)+', расход '+spent101+'.'+(literalLoop74?' Проверьте «пока да» в строке '+literalLoop74+'.':''),loc);
   }
  }
 }
 function closeFrame101(){
  if(!limits101)return;
  last101=spent101;peak101=Math.max(peak101,last101);spent101=0;frame101++;
 }
 function budgetStats101(){
  return limits101&&{...limits101,frameNumber:frame101,last:last101,peak:peak101,pending:spent101,overruns:over101,lastOverrun:overrun109&&{...overrun109}};
 }
 function started101(){
  shared101=!!limits101;
  event('начало');
 }
 const globals=Object.create(null),typed10=new WeakMap(),constants16=new WeakMap(),arrayTypes16=new WeakMap(),classes16=new WeakMap(),privateSlots38=new WeakMap(),accessors38=new WeakMap(),functionMeta17=new WeakMap(),asyncTasks16=new WeakMap(),asyncErrors16=new Set(),root={v:globals,parent:null},{frames,events,tasks,timers09,eventQueue,eventSettings17,activeHandlers17}=schedulerState(!!options.debug);
 let taskLimit99=128;
 function taskCount99(){
  // Startup can be sliced across frames in Studio. Its internal continuation
  // is not a user task and must not consume one of the requested slots.
  return tasks.size-(options.gameTasks===true&&startup74&&tasks.has(startup74)?1:0);
 }
 function taskCapacity99(count){
  if(count===undefined)return taskLimit99;
  const max=options.gameTasks===true?1024:128;
  if(!Number.isInteger(count)||count<1||count>max||count<taskCount99())fail('Лимит задач от 1 до '+max+' и не меньше числа активных задач',loc);
  return taskLimit99=count;
 }
 let budget=0,depth=0,loc=0,locColumn70=0,locFile17=options.filename||'',syncDepth=0,debugTask=null,stepOnce=false,stepPlan40=null;const moduleCache17=new Map();let moduleBuiltins17=null;
 const callStack=[];let subscriptionId17=0;
 let activeAst62=null;
 const lexicalScopes81=new WeakMap(),liveScopes81=new Map();
 function addScope81(scope,add){
  for(let env=scope;env&&env!==root&&env.v!==moduleBuiltins17;env=env.parent){
   add(env.v);
   if(env.private38)add(env.private38.v)
  }
 }
 const memory81=scriptMemory({
  limit:options.scriptMemoryBytes,
  overflow:limit=>fail('Превышен лимит памяти данных скрипта ('+limit+' байт). Освободите ненужные данные.',loc),
  skip:(obj,key,d)=>obj===globals&&Object.hasOwn(moduleBuiltins17,key)&&moduleBuiltins17[key]===d.value,
  roots(add){
   add(globals);
   for(const e of liveScopes81.keys())addScope81(e,add);
   for(const m of moduleCache17.values())add(m.ns);
   for(const f of frames)addScope81(f.e,add);
   for(const f of events){add(f.key);add(f.callback);addScope81(f.e,add)}
   for(const q of eventQueue){add(q.args);add(q.key)}
   for(const task of tasks){add(task.f?.callback);add(task.wait?.record?.value);add(task.wait?.args)}
   for(const name of timers09.keys())add(name);
   for(const name of eventSettings17.keys())add(name)
  },
  links(value,add){
   addScope81(lexicalScopes81.get(value),add);
   const slots=privateSlots38.get(value);
   if(slots)for(const slot of slots.values())add(slot.values);
   const variants=functionMeta17.get(value);
   if(variants)for(const variant of variants)add(variant.fn);
   const record=asyncTasks16.get(value);
   if(record)add(record.value);
  }
 });
 function astShape62(value,header=false){
  if(Array.isArray(value))return value.map(v=>astShape62(v));
  if(value&&typeof value==='object'){let out=Object.create(null);for(let key of Object.keys(value).sort())if(key!=='l'&&key!=='file'&&key!=='col'&&!(header&&key==='b'))out[key]=astShape62(value[key]);return out}
  return value
 }
 function astEqual62(a,b,header=false){return JSON.stringify(astShape62(a,header))===JSON.stringify(astShape62(b,header))}
 function copyLocations62(target,source){
  if(!target||!source||typeof target!=='object'||typeof source!=='object')return;
  if(Array.isArray(target)){for(let i=0;i<target.length;i++)copyLocations62(target[i],source[i]);return}
  for(let k of ['l','file','col']){if(Object.hasOwn(source,k))target[k]=source[k];else if(Object.hasOwn(target,k))delete target[k]}
  for(let k of Object.keys(target))if(k!=='l'&&k!=='file'&&k!=='col')copyLocations62(target[k],source[k])
 }
 function hotReload62(next,settings={}){
  const reject=reason=>({ok:false,requiresRestart:true,reason});
  if(!activeAst62||!Array.isArray(next))return reject('Нет запущенного сценария');
  if(startup74||debugTask||activeTask35||forcedCleanup35)return reject('Завершите шаг отладки или активную операцию перед заменой');
  const before=options.modules instanceof Map?options.modules:new Map(),after=settings.modules instanceof Map?settings.modules:before,ignored=new Set(settings.ignoreModules||['']);
  for(let name of new Set([...before.keys(),...after.keys()]))if(!ignored.has(name)&&before.get(name)!==after.get(name))return reject('Изменился отдельный модуль или сценарий: '+name);
  if(activeAst62.length!==next.length)return reject('Добавление/удаление верхнеуровневых операторов требует перезапуска');
  const plan=[];let counts={functions:0,frames:0,events:0};
  for(let i=0;i<next.length;i++){
   const old=activeAst62[i],fresh=next[i],editable=['функция','кадр','при'].includes(old.w);
   if(old.w!==fresh.w)return reject('Изменилась структура верхнеуровневого оператора '+(i+1));
   if(editable){if(!astEqual62(old,fresh,true))return reject('Изменилась сигнатура функции, имя или условие события у строки '+old.l);const changed=!astEqual62(old.b,fresh.b);if(changed)counts[old.w==='функция'?'functions':old.w==='кадр'?'frames':'events']++;plan.push({old,fresh,editable:true,changed})}
   else{if(!astEqual62(old,fresh))return reject('Изменена инициализация, класс, импорт или другой верхнеуровневый оператор у строки '+old.l);plan.push({old,fresh,editable:false,changed:false})}
  }
  // No execution or writes occur until the entire structural plan was validated.
  for(let {old,fresh,editable,changed} of plan){
   if(editable&&changed){old.b=fresh.b;for(let record of frames)if(record.node62===old)record.b=old.b;for(let record of events)if(record.node62===old)record.b=old.b;for(let k of ['l','file','col']){if(Object.hasOwn(fresh,k))old[k]=fresh[k];else delete old[k]}}
   else copyLocations62(old,fresh);
  }
  return {ok:true,requiresRestart:false,...counts,activeTasks:tasks.size}
 }

 function check10(t,v,dry=false){if(!t||t.type==='любой'||v===null&&t.nullable)return v;let type=t.type,ok=type==='число'?typeof v==='number'&&Number.isFinite(v):type==='строка'?typeof v==='string':type==='логика'?typeof v==='boolean':type==='массив'?Array.isArray(v):type==='словарь'?v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===null&&!v.__вектор10:type==='вектор2'||type==='вектор3'?v?.__вектор10===Number(type.at(-1)):type==='цвет'?typeof v==='string'&&v.length>0:type==='объект'?v!==null&&typeof v==='object'&&!Array.isArray(v):false;if(!ok)fail('Ожидался тип «'+type+(t.nullable?'?':'')+'»',loc);if(type==='массив'&&t.element){let previous=arrayTypes16.get(v);if(previous&&JSON.stringify(previous)!==JSON.stringify(t.element))fail('Несовместимые типы одного массива',loc);for(let item of v)check10(t.element,item,dry);if(!dry)arrayTypes16.set(v,t.element)}return v}
 const reservedConstant70=k=>k==='да'||k==='нет'||k==='пусто'||k==='пи';
 function bind10(o,k,t,v){safe(k);if(constants16.get(o)?.has(k))fail('Константу нельзя изменить: '+k,loc);if(reservedConstant70(k))fail('Константу нельзя изменить: '+k,loc);check10(t,v);memory81.reserve(o,k,v);let map=typed10.get(o)||new Map();map.set(k,t);typed10.set(o,map);o[k]=v;return v}
 function vector10(...a){if(![2,3].includes(a.length)||!a.every(x=>typeof x==='number'&&Number.isFinite(x)))fail('Ожидались конечные координаты вектора',loc);let v=Object.create(null);Object.defineProperty(v,'__вектор10',{value:a.length});v.х=a[0];v.у=a[1];if(a.length===3)v.з=a[2];v.длина=Math.hypot(...a);return Object.freeze(v)}
 const coords10=v=>v!==null&&typeof v==='object'?(v.__вектор10===2?[v.х,v.у]:v.__вектор10===3?[v.х,v.у,v.з]:null):null;
 const child=e=>({v:Object.create(null),parent:e}),find=(e,k)=>{for(;e;e=e.parent){if(e.private38&&Object.hasOwn(e.private38.v,k))return e.private38;if(Object.hasOwn(e.v,k))return e}return null},safe=k=>{if(['__proto__','prototype','constructor'].includes(String(k)))fail('Недоступное свойство',loc);return k},get=(e,k)=>{let f=find(e,k);if(!f)fail('Неизвестное имя «'+k+'»',loc);return f.v[k]},binding33=(e,k,v)=>{safe(k);let f=e.classFields?e:(find(e,k)||(e.implicitParent||e));if(f===root&&Object.hasOwn(builtins,k)&&globals[k]===builtins[k])options.onWarn?.('Имя «'+k+'» совпадает со встроенной командой');if(reservedConstant70(k))fail('Константу нельзя изменить: '+k,loc);if(constants16.get(f.v)?.has(k))fail('Константу нельзя изменить: '+k,loc);return [f.v,k,check10(typed10.get(f.v)?.get(k),v)]},set=(e,k,v)=>{const [store,key,value]=binding33(e,k,v);return memory81.write(store,key,value)},tick=()=>{charge101(1);if(budget<0)fail('Лимит действий: исчерпан вычислительный бюджет. Разделите вычисление на части.'+(literalLoop74?' Проверьте условие и выход из «пока да» в строке '+literalLoop74+'.':''),loc)};
 const finiteValue70=v=>{if(typeof v==='number'&&!Number.isFinite(v))fail('Число не является конечным (NaN/Infinity)',loc);if(typeof v==='string'&&v.length>2000000)fail('Строка превышает 2000000 символов',loc);return v};
 const binary=(op,a,b)=>{let x=coords10(a),y=coords10(b);if((x||y)&&['+','-','*','/'].includes(op)){if(x&&y&&x.length===y.length&&['+','-'].includes(op))return vector10(...x.map((v,i)=>op==='+'?v+y[i]:v-y[i]));if(x&&typeof b==='number'&&op==='*')return vector10(...x.map(v=>v*b));if(y&&typeof a==='number'&&op==='*')return vector10(...y.map(v=>v*a));if(x&&typeof b==='number'&&op==='/'&&b!==0)return vector10(...x.map(v=>v/b));fail('Несовместимая операция над векторами',loc)}switch(op){case '+':if(typeof a==='string'&&typeof b==='string'&&a.length+b.length>2000000)fail('Строка превышает 2000000 символов',loc);return finiteValue70(a+b);case '-':return finiteValue70(a-b);case '*':return finiteValue70(a*b);case '/':if(Number(b)===0)fail('Деление на ноль',loc);return finiteValue70(a/b);case '%':if(Number(b)===0)fail('Остаток от деления на ноль',loc);return finiteValue70(a%b);case '==':return a===b;case '!=':return a!==b;case '<':return a<b;case '>':return a>b;case '<=':return a<=b;case '>=':return a>=b}};
 const methods={скрой:['видимость',false],покажи:['видимость',true],вращай:['вращай'],позиция:['позиция'],двигай:['двигай'],иди_к:['иди_к'],удали:['удали'],крась:['крась'],размер:['размер'],анимируй:['анимируй'],компонент:['компонент'],родитель:['родитель'],дочерние:['дочерние'],локальная_позиция:['локальная_позиция']};
 function memberStore38(o,k,e){
  const slots=privateSlots38.get(o);if(!slots)return o;
  let owner=e;while(owner&&!owner.owner38)owner=owner.parent;
  k=String(k);const own=slots.get(owner?.owner38);
  if(own?.names.has(k))return own.values;
  if(!Object.hasOwn(o,k)){
   for(const entry of slots.values())if(entry.names.has(k))fail('Закрытый член «'+k+'»',loc);
  }
  return o;
 }
 function prop(o,k,e){safe(k);options.validateMember?.(o,k,false);o=memberStore38(o,k,e);if(o==null)fail('Нет объекта',loc);if(Object.hasOwn(Object(o),k))return finiteValue70(o[k]);if(typeof o==='object'&&Object.hasOwn(methods,k)&&Object.hasOwn(o,'х')&&Object.hasOwn(o,'з')){let [m,...extra]=methods[k];if(typeof builtins[m]==='function')return (...args)=>builtins[m](o,...extra,...args)}fail('Нет свойства «'+k+'»',loc)}
 function templateValue33(value,depth,active){
  tick();if(depth>32)fail('Слишком глубокое значение в шаблонной строке',loc);
  if(value===null)return 'пусто';
  if(typeof value==='boolean')return value?'да':'нет';
  if(typeof value==='number'||typeof value==='string')return typeof value==='string'&&depth?JSON.stringify(value):String(value);
  if(typeof value!=='object')fail('Неподдерживаемый тип значения в шаблонной строке',loc);
  if(active.has(value))fail('Циклическое значение в шаблонной строке',loc);
  active.add(value);
  const list=Array.isArray(value);let output=list?'[':'{',first=true;
  for(const key of Object.keys(value)){
   const piece=(list?'':JSON.stringify(key)+': ')+templateValue33(value[key],depth+1,active);
   if(output.length+piece.length>2000000)fail('Шаблонная строка слишком длинна',loc);
   output+=(first?'':', ')+piece;first=false;
  }
  active.delete(value);return output+(list?']':'}');
 }
 function val(x,e){tick();switch(x[0]){case 'template':{
 let result='';for(const part of x[1]){
  result+=templateValue33(val(part,e),0,new Set());
  if(result.length>2000000)fail('Шаблонная строка слишком длинна',loc);
 }
 return result;
}case 'lit':return finiteValue70(x[1]);case 'conditional':return val(x[1],e)?val(x[2],e):val(x[3],e);case 'lambda':return makeFunction16({params:x[1],b:[{w:'верни',a:x[2],l:x[3]}]},e);case 'var':return get(e,x[1]);case 'array':return x[1].map(y=>val(y,e));case 'dict':{let o=Object.create(null);for(let [k,v] of x[1])o[safe(k)]=val(v,e);return o}case 'get':return prop(val(x[1],e),val(x[2],e),e);case 'un':{let a=val(x[2],e);return x[1]==='не'?!a:finiteValue70(x[1]==='-'?-a:+a)}case 'bin':{let a=val(x[2],e);if(x[1]==='и')return a&&val(x[3],e);if(x[1]==='или')return a||val(x[3],e);return binary(x[1],a,val(x[3],e))}case 'call':{let f=val(x[1],e);if(typeof f!=='function')fail('Это не функция',loc);let args=x[2].map(y=>val(y,e)),name=x[1][0]==='var'?x[1][1]:'метод';let callLine=loc,callColumn=locColumn70,callFile=locFile17;callStack.push({name,line:loc,column:locColumn70,file:locFile17});try{return finiteValue70(f(...args))}catch(err){if(!err.literStack)err.literStack=callStack.slice();throw err}finally{callStack.pop();loc=callLine;locColumn70=callColumn;locFile17=callFile}}}}
 function checkedWrite33(x,e,v,op){if(x[0]==='var'){let k=x[1];return binding33(e,k,op==='='?v:binary(op[0],get(e,k),v))}let o=val(x[1],e),k=safe(val(x[2],e));options.validateMember?.(o,k,false);o=memberStore38(o,k,e);if(!o||(typeof o!=='object'&&!classes16.has(o))||Object.isFrozen(o))fail('Нельзя изменить свойство',loc);if(Object.hasOwn(o,'тип')&&Object.hasOwn(o,'имя')&&['имя','тип','ресурс'].includes(k))fail('Свойство «'+k+'» защищено',loc);if(!Object.hasOwn(o,k)&&!Array.isArray(o)&&Object.getPrototypeOf(o)!==null)fail('Нет свойства «'+k+'»',loc);if(Array.isArray(o)&&(!Number.isInteger(k)||k<0||k>100000))fail('Неверный индекс',loc);if(constants16.get(o)?.has(k))fail('Константу нельзя изменить: '+k,loc);let value=check10(Array.isArray(o)?arrayTypes16.get(o):typed10.get(o)?.get(k),op==='='?v:binary(op[0],prop(o,k),v));options.validateMember?.(o,k,true,value);return [o,k,value]}
 function assign(x,e,v,op){if(x[0]==='var'){let k=safe(x[1]),found=find(e,k),f=e.classFields?e:(found||(e.implicitParent||e));
 if(op!=='='){if(!found)fail('Неизвестное имя «'+k+'»',loc);v=binary(op[0],found.v[k],v)}
 if(reservedConstant70(k))fail('Константу нельзя изменить: '+k,loc);if(f===root){if(Object.hasOwn(builtins,k)&&globals[k]===builtins[k])options.onWarn?.('Имя «'+k+'» совпадает со встроенной командой')}
 if(constants16.get(f.v)?.has(k))fail('Константу нельзя изменить: '+k,loc);memory81.write(f.v,k,check10(typed10.get(f.v)?.get(k),v));return}
 const [store,key,value]=checkedWrite33(x,e,v,op);memory81.write(store,key,value)}
 const debugParents40=new WeakMap(),functions40=new WeakMap(),baseCtors40=new WeakMap(),overloads40=new WeakMap();
 function* invoke40(f,args,label){
  if(typeof f!=='function')fail('Это не функция',loc);
  f=baseCtors40.get(f)||f;const select=overloads40.get(f);
  if(select)f=select(args);
  const library=functions40.get(f),line=loc,column=locColumn70,file=locFile17;
  if(callStack.length>=64)fail('Слишком глубокий вызов',line);
  callStack.push({name:library?.node.name||label,line,column,file});
  try{
   if(classes16.has(f)){
    const self=Object.create(null);initialize16(classes16.get(f),self);
    if(typeof self.создай==='function')yield* invoke40(self.создай,args,'создай');
    else if(args.length)fail('У класса нет функции создай()',loc);
    return self;
   }
   if(nativeHigher52.has(f))return yield* nativeHigher52.get(f)(args);
   if(!library||library.node.async){
    const value=f(...args);
    if(debugTask&&debugTask!==activeTask35)yield {kind:'debugChild',task:debugTask,line:loc,test:()=>!debugTask};
    return value;
   }
   const {node,closure}=library,scope=child(closure);
   for(const [i,p] of node.params.entries()){
    const value=i<args.length?args[i]:p.def?yield* debugExpr40(p.def,scope):null;
    bindParam40(scope,p,value);
   }
   const profile=beginFunction39(node.name||'лямбда',library.file,library.line,false);
   const body=exec(node.b,scope);
   let done=false;
   function advance(op,arg){
    const start=profile?startSegment109():0;
    try{return body[op](arg)}finally{finishSegment39(profile,start)}
   }
   try{
    let result=advance('next');
    while(!result.done){
     if(result.value.kind!=='debug'&&result.value.kind!=='debugChild')fail('Ожидание разрешено только внутри события «при» или асинхронной функции',loc);
     let thrown=false,problem;
     try{yield result.value}catch(error){thrown=true;problem=error}
     result=advance(thrown?'throw':'next',problem);
    }
    done=true;
    return check10(node.returns,result.value?.value??null);
   }finally{
    if(!done){
     let cleanup=advance('return');
     while(!cleanup.done){
      if(cleanup.value.kind!=='debug')fail('Нельзя ждать во время остановки обычной функции',loc);
      cleanup=advance('next');
     }
    }
   }
  }catch(error){if(!error.literStack)error.literStack=callStack.slice();throw error}
  finally{callStack.pop();loc=line;locColumn70=column;locFile17=file}
 }

 // Only debug runs use the suspendable path. Literal/name reads keep the normal evaluator.
 function* debugExpr40(x,e){
  if(!options.debug||syncDepth||forcedCleanup35)return val(x,e);
  const kind=x[0];
  if(kind==='lit'||kind==='var'||kind==='lambda')return val(x,e);
  tick();
  switch(kind){
   case 'conditional':return yield* debugExpr40((yield* debugExpr40(x[1],e))?x[2]:x[3],e);
   case 'template':{
    let result='';for(const part of x[1]){
     result+=templateValue33(yield* debugExpr40(part,e),0,new Set());
     if(result.length>2000000)fail('Шаблонная строка слишком длинна',loc);
    }return result;
   }
   case 'array':return yield* arguments40(x[1],e);
   case 'dict':{const result=Object.create(null);for(const [k,v] of x[1])result[safe(k)]=yield* debugExpr40(v,e);return result}
   case 'get':{
    const object=yield* debugExpr40(x[1],e),key=safe(yield* debugExpr40(x[2],e));
    const store=memberStore38(object,key,e),getter=store==null?null:Object.getOwnPropertyDescriptor(store,key)?.get;
    return functions40.has(getter)?yield* invoke40(getter,[],String(key)):prop(object,key,e);
   }
   case 'un':{const a=yield* debugExpr40(x[2],e);return x[1]==='не'?!a:finiteValue70(x[1]==='-'?-a:+a)}
   case 'bin':{
    const a=yield* debugExpr40(x[2],e);
    if(x[1]==='и'&&!a||x[1]==='или'&&a)return a;
    const b=yield* debugExpr40(x[3],e);return x[1]==='и'||x[1]==='или'?b:binary(x[1],a,b);
   }
   case 'call':{
    const f=yield* debugExpr40(x[1],e);
    if(typeof f!=='function')fail('Это не функция',loc);
    const args=yield* arguments40(x[2],e),name=x[1][0]==='var'?x[1][1]:'метод';
    return finiteValue70(yield* invoke40(f,args,name));
   }
  }
  fail('Неизвестное выражение отладчика',loc);
 }
 function* debugTarget40(x,e){
  if(x[0]==='var')return x;
  return ['get',['lit',yield* debugExpr40(x[1],e)],['lit',yield* debugExpr40(x[2],e)]];
 }
 function* arguments40(list,e){const args=[];for(const x of list)args.push(yield* debugExpr40(x,e));return args}


 const functionProfiles39=new Map();
 function beginFunction39(name,file,line,async){
  if(!options.debug)return null;
  let key=JSON.stringify([file,line,name,async]);
  if(functionProfiles39.size>=1024&&!functionProfiles39.has(key)){key='overflow';name='Прочие функции';file='';line=0;async=null}
  let row=functionProfiles39.get(key);
  if(!row){row={name,file,line,async,calls:0,segments:0,totalMs:0,maxSegmentMs:0,operations:0,maxSegmentOperations:0};functionProfiles39.set(key,row)}
  row.calls++;return row;
 }
 // Per-invocation snapshots keep recursion independent. A resumed generator
 // gets a fresh snapshot, so another task's work during a wait is excluded.
 function startSegment109(){return {time:performance.now(),operations:operations109}}
 function finishSegment39(row,start){
  if(!row)return;
  const elapsed=performance.now()-start.time,used=operations109-start.operations;
  row.operations+=used;row.maxSegmentOperations=Math.max(row.maxSegmentOperations,used);
  row.segments++;row.totalMs+=elapsed;row.maxSegmentMs=Math.max(row.maxSegmentMs,elapsed);
 }


 const expressions39=new Map();
 function watch39(input,scope){
  const text=String(input);let node=expressions39.get(text);
  if(!node){
   node=compileWatch39(text);
   if(expressions39.size>=96)expressions39.delete(expressions39.keys().next().value);
   expressions39.set(text,node);
  }
  function data(store,key){
   if(store==null)throw Error('Нет объекта');
   if(!['string','number'].includes(typeof key))throw Error('Нужен текстовый или числовой индекс');
   safe(key);
   const d=Object.getOwnPropertyDescriptor(store,key);
   if(!d)throw Error('Нет значения «'+key+'»');
   if(!Object.hasOwn(d,'value'))throw Error('Вычисляемое свойство «'+key+'» требует запуска кода');
   return d.value;
  }
  function scalar(v){if(v!==null && !['number','boolean','string'].includes(typeof v))throw Error('Операция требует простых значений');return v}
  function evaluate(n){
   switch(n[0]){
    case 'lit':return n[1];
    case 'var':{const home=find(scope,n[1]);if(!home)throw Error('Неизвестное имя «'+n[1]+'»');return data(home.v,n[1])}
    case 'get':{const o=evaluate(n[1]),k=evaluate(n[2]);if(!['string','number'].includes(typeof k))throw Error('Нужен текстовый или числовой индекс');return data(memberStore38(o,k,scope),k)}
    case 'conditional':return evaluate(n[1])?evaluate(n[2]):evaluate(n[3]);
    case 'un':{const v=evaluate(n[2]);return n[1]==='не'?!v:n[1]==='-'?-scalar(v):+scalar(v)}
    case 'bin':{
     const op=n[1],v=evaluate(n[2]);
     if(op==='и')return v&&evaluate(n[3]);
     if(op==='или')return v||evaluate(n[3]);
     const w=evaluate(n[3]);
     if(op==='==')return v===w;
     if(op==='!=')return v!==w;
     return binary(op,scalar(v),scalar(w));
    }
   }
  }
  return evaluate(node);
 }
 function pauseReason39(n,scope){
  if(forcedCleanup35)return null;
  if(stepOnce)return {reason:'шаг'};
  if(stepPlan40?.task===activeTask35 && (stepPlan40.mode==='into'||(stepPlan40.mode==='over'?callStack.length<=stepPlan40.depth:callStack.length<stepPlan40.depth)))return {reason:'шаг'};
  const condition=options.debug(n.l,locFile17);
  if(!condition)return null;
  if(typeof condition!=='string')return {reason:'точка'};
  try{return watch39(condition,scope)?{reason:'условие',condition}:null}
  catch(err){return {reason:'ошибка условия',condition,message:err.message}}
 }


 // The outer initializer alone can suspend at a loop boundary. The total
 // budget survives each yield. Calls, handlers and finally-on-stop stay synchronous.
 let startup74=null,literalLoop74=0;
 function slice74(){
  const t=startup74;
  return !!t&&t===activeTask35&&!syncDepth&&!forcedCleanup35&&
    (budget<=t.nextCheck||((++t.poll&127)===0&&performance.now()>=t.until));
 }
 function continueStartup74(){
  const t=startup74;if(!t)return;
  const allowance=Math.min(t.remaining,100000);budget=allowance;t.nextCheck=Math.max(0,budget-50000);t.until=performance.now()+7;
  try{resume(t)}finally{t.remaining-=allowance-budget;if(!tasks.has(t))startup74=null}
 }
 const errorRecords35=new WeakMap();let forcedCleanup35=0,activeTask35=null;
 function errorDetails35(err,level=0){
  if(!err||level>=8)return null;
  const out=Object.assign(Object.create(null),{тип:err.kind35||'выполнение',сообщение:String(err.message||err),файл:err.file||'',строка:err.line||0,столбец:err.column||0,
   стек:(err.literStack||[]).slice(-64).map(frame=>Object.assign(Object.create(null),{имя:frame.name,файл:frame.file||'',строка:frame.line||0,столбец:frame.column||0})),
   причина:errorDetails35(err.cause,level+1)});
  errorRecords35.set(out,err);return out;
 }
 function raise35(message,cause){
  if(errorRecords35.has(message))throw errorRecords35.get(message);
  const err=annotate(Error(String(message)));
  if(cause!=null){
   if(typeof cause==='string')err.cause=Error(cause);
   else if(errorRecords35.has(cause))err.cause=errorRecords35.get(cause);
   else fail('Причина ошибки должна быть строкой или результатом поймай подробно',loc);
  }
  throw err;
 }
 const annotate=(error,line=loc)=>{if(/^Строка \d+:/.test(error.message||'')){if(!error.literStack)error.literStack=callStack.slice();if(!error.file)error.file=locFile17;if(!error.line)error.line=Number(error.message.match(/^Строка (\d+):/)[1]);if(!error.column)error.column=locColumn70||1;return error;}let e=Error('Строка '+line+': '+(error.message||error));e.line=line;e.column=locColumn70||1;e.file=locFile17;e.literStack=error.literStack||callStack.slice();return e};
 function sync(b,e){syncDepth++;try{let g=exec(b,e),r=g.next();if(!r.done){g.return();if(forcedCleanup35)fail('Нельзя ждать во время остановки игры',loc);fail('Ожидание разрешено только внутри события «при» (не в кадре или обычной функции)',loc)}return r.value}finally{syncDepth--}}
 function globalScope17(e){for(let q=e;q;q=q.parent)if(q.module17)return q;return root}
 function bindImport17(e,name,getter){safe(name);if(reservedConstant70(name))fail('Константу нельзя изменить: '+name,loc);if(Object.hasOwn(e.v,name))fail('Имя импорта уже занято: '+name,loc);Object.defineProperty(e.v,name,{enumerable:true,configurable:false,get:getter});let names=constants16.get(e.v)||new Set();names.add(name);constants16.set(e.v,names)}
 function modulePath17(request,from){if(typeof request!=='string'||!request||/[:\\\0]/.test(request)||request.startsWith('/'))fail('Недопустимый путь модуля',loc);let parts=request.startsWith('.')?from.split('/').slice(0,-1):[];for(let part of request.split('/')){if(!part||part==='.')continue;if(part==='..'){if(!parts.length)fail('Модуль вне проекта',loc);parts.pop()}else parts.push(part)}if(!parts.length)fail('Пустой путь модуля',loc);return parts.join('/')}
 function loadModule17(request,from){let name=modulePath17(request,from),cached=moduleCache17.get(name);if(cached){if(cached.loading)fail('Циклический импорт: '+name,loc);return cached.ns}let source=options.modules instanceof Map?options.modules.get(name):options.modules&&Object.hasOwn(options.modules,name)?options.modules[name]:undefined;if(typeof source!=='string')fail('Нет модуля проекта: '+name,loc);let scope={v:Object.create(null),parent:{v:moduleBuiltins17,parent:null},classFields:true,module17:true,exports17:new Set()},entry={loading:true,ns:null};let savedFrames=frames.length,savedEvents=events.length,savedTasks=new Set(tasks),savedModules=new Set(moduleCache17.keys()),savedErrors=new Set(asyncErrors16);moduleCache17.set(name,entry);try{let ast;try{ast=compile(source,name)}catch(error){error.file=name;throw error}sync(ast,scope);scope.classFields=false;let ns=Object.create(null);for(let key of scope.exports17)Object.defineProperty(ns,key,{enumerable:true,get:()=>scope.v[key]});lexicalScopes81.set(ns,scope);entry.ns=Object.freeze(ns);entry.loading=false;return entry.ns}catch(error){for(let key of moduleCache17.keys())if(!savedModules.has(key))moduleCache17.delete(key);for(let t of [...tasks])if(!savedTasks.has(t))remove(t);for(let error of asyncErrors16)if(!savedErrors.has(error))asyncErrors16.delete(error);frames.splice(savedFrames);let removed=events.splice(savedEvents);for(let f of removed)f.cancelled=true;for(let i=eventQueue.length-1;i>=0;i--){eventQueue[i].handlers=eventQueue[i].handlers.filter(f=>!removed.includes(f));if(!eventQueue[i].handlers.length)eventQueue.splice(i,1)}throw error}}

 function nativeTask53(promise,cancel=null,label='аддон'){
  if(taskCount99()>=taskLimit99)fail('Слишком много параллельных задач',loc);
  let settled=false,value=null,error=null,cancelled=false;
  Promise.resolve(promise).then(v=>{if(!cancelled){value=v;settled=true}},e=>{if(!cancelled){error=e instanceof Error?e:new Error(String(e));settled=true}});
  let record={status:'ожидание',value:null,error:null,observed:false,waiters:0,task:null},handle=Object.create(null);
  for(let [name,get] of Object.entries({состояние:()=>record.status,готово:()=>record.status!=='ожидание',результат:()=>record.value,ошибка:()=>{record.observed=true;return record.error?.message||null},подробности:()=>{record.observed=true;return errorDetails35(record.error)}}))Object.defineProperty(handle,name,{enumerable:true,get});Object.freeze(handle);asyncTasks16.set(handle,record);
  const line=loc,file=locFile17;const gen=(function*(){try{if(!settled)yield {kind:'external',test:()=>settled,line,file35:file};if(error)throw error;return value}finally{if(!settled){cancelled=true;try{cancel?.()}catch{}}}})();
  let t={gen,stack35:callStack.slice(),asyncRecord:record,externalName53:label,done:r=>{memory81.retain(r);record.value=r??null;record.status='выполнена'}};
  record.task=t;tasks.add(t);resume(t);return handle
 }
 function externalCall53(fn,args){if(typeof fn!=='function'||!Array.isArray(args))fail('Некорректный внешний вызов',loc);if(activeTask35||debugTask)fail('Внешний вызов во время текущего сценария',loc);budget=limits101?.task??30000;return fn(...args)}


 function taskRecord16(handle){let r=handle&&asyncTasks16.get(handle);if(!r)fail('Ожидалась задача текущего runtime',loc);return r}
 function* awaitValue16(x,e){
  if(x[0]!=='call'||x[1][0]!=='var'||x[1][1]!=='ожидай')return options.debug&&!syncDepth?yield* debugExpr40(x,e):val(x,e);
  if(x[2].length<1||x[2].length>2)fail('ожидай: укажите задачу и при необходимости таймаут',loc);
  const record=taskRecord16(options.debug&&!syncDepth?yield* debugExpr40(x[2][0],e):val(x[2][0],e));
  const timeout=x[2].length===2?(options.debug&&!syncDepth?yield* debugExpr40(x[2][1],e):val(x[2][1],e)):null;
  if(x[2].length===2&&(!Number.isFinite(timeout)||timeout<0||timeout>36000))fail('Таймаут: от 0 до 36000 секунд',loc);
  if(record.status==='ожидание'){
   if(timeout===0)fail('Истекло время ожидания задачи',loc);
   record.waiters++;
   try{
    yield {kind:'async',record,left:timeout,line:loc};
    if(record.status==='ожидание')fail('Истекло время ожидания задачи',loc);
   }finally{record.waiters--}
  }
  record.observed=true;
  if(record.status==='ошибка')throw record.error;
  if(record.status==='отменена'){const err=annotate(Error('Задача отменена'));err.kind35='отмена';throw err}
  return record.value;
 }
 function* exec(b,e){
 const local=e!==root;
 if(local)liveScopes81.set(e,(liveScopes81.get(e)||0)+1);
 try{for(let n of b){loc=n.l;locColumn70=n.col||1;locFile17=n.file||options.filename||'';if(!syncDepth&&options.debug){const reason=pauseReason39(n,e);if(reason){stepOnce=false;stepPlan40=null;yield {kind:'debug',line:n.l,scope:e,stack:callStack.slice(),...reason};loc=n.l;locColumn70=n.col||1;locFile17=n.file||options.filename||''}}tick();let s;try{if(n.static&&!e.classFields)fail('Статическое объявление разрешено в классе',loc);switch(n.w){
 case 'expr':{let a=n.a,k=a[0]==='call'&&a[1][0]==='var'?a[1][1]:null;if(k==='ждать'){let t=Number(a[2].length?(options.debug&&!syncDepth?yield* debugExpr40(a[2][0],e):val(a[2][0],e)):0);if(!Number.isFinite(t)||t<0||t>36000)fail('Ждать: от 0 до 36000 секунд',loc);yield {kind:'time',left:t,line:n.l};break}if(k==='ждать_пока'){if(a[2].length!==1)fail('Нужно одно условие',loc);if(!(options.debug&&!syncDepth?yield* debugExpr40(a[2][0],e):val(a[2][0],e)))yield {kind:'condition',expr:a[2][0],e,line:n.l};break}if(k==='ждать_достижение'){let args=(options.debug&&!syncDepth?yield* arguments40(a[2],e):a[2].map(x=>val(x,e))),f=builtins.достиг;if(typeof f!=='function')fail('Система недоступна',loc);if(!f(...args))yield {kind:'predicate',args,test:()=>f(...args),line:n.l};break}if(['ждать_диалог','ждать_анимацию','ждать_катсцену'].includes(k)){let name={ждать_диалог:'идет_диалог',ждать_анимацию:'идет_анимация',ждать_катсцену:'идет_катсцена'}[k],args=(options.debug&&!syncDepth?yield* arguments40(a[2],e):a[2].map(x=>val(x,e))),f=builtins[name];if(typeof f!=='function')fail('Система недоступна',loc);if(f(...args))yield {kind:'predicate',args,test:()=>!f(...args),line:n.l};break}yield* awaitValue16(a,e);break}
 case 'импорт':case 'из':{let ns=loadModule17(n.path,n.file||options.filename||'');if(n.w==='импорт')bindImport17(e,n.alias,()=>ns);else for(let item of n.names){if(!Object.hasOwn(ns,item.name))fail('Модуль не экспортирует '+item.name,loc);bindImport17(e,item.alias,()=>ns[item.name])}break}
 case 'export17':break;
 case 'пространство':{let scope=child(e);scope.classFields=true;scope.module17=true;scope.exports17=new Set();sync(n.b,scope);scope.classFields=false;let ns=Object.create(null);for(let name of Object.keys(scope.v))Object.defineProperty(ns,name,{enumerable:true,get:()=>scope.v[name]});lexicalScopes81.set(ns,scope);set(e,n.name,Object.freeze(ns));break}
 case 'multi33':{
  const values=[];for(const expr of n.values)values.push(yield* awaitValue16(expr,e));
  const writes=[];
  for(let i=0;i<n.targets.length;i++){
   const target=options.debug&&!syncDepth?yield* debugTarget40(n.targets[i],e):n.targets[i];
   writes.push(checkedWrite33(target,e,values[i],'='));
  }
  if(writes.some(([store,key])=>accessors38.get(store)?.has(key)))fail('Свойства с обработчиками записываются отдельной командой',loc);
  memory81.parallel(writes);
  for(const [store,key,value] of writes)store[key]=value;
  break;
 }
 case 'set':{
  const value=yield* awaitValue16(n.a,e);
  if(options.debug&&!syncDepth){
   const target=yield* debugTarget40(n.target,e);
   let next=value,op=n.op;
   if(op!=='='&&target[0]==='get'){
    const object=target[1][1],k=safe(target[2][1]),home=memberStore38(object,k,e);
    const getter=home==null?null:Object.getOwnPropertyDescriptor(home,k)?.get;
    if(functions40.has(getter)){next=binary(op[0],yield* invoke40(getter,[],String(k)),value);op='='}
   }
   const [store,key,checked]=checkedWrite33(target,e,next,op),setter=Object.getOwnPropertyDescriptor(store,key)?.set;
   if(functions40.has(setter))yield* invoke40(setter,[checked],String(key));else memory81.write(store,key,checked);
  }else assign(n.target,e,value,n.op);
  break;
 }
 case 'константа':{let key=safe(n.name);if(reservedConstant70(key))fail('Константу нельзя изменить: '+key,loc);if(Object.hasOwn(e.v,key))fail('Имя уже объявлено: '+key,loc);memory81.write(e.v,key,yield* awaitValue16(n.a,e));let names=constants16.get(e.v)||new Set();names.add(key);constants16.set(e.v,names);break}case 'typed10':bind10(n.scope==='глобально'?globalScope17(e).v:e.v,n.name,n.type,yield* awaitValue16(n.a,e));break;case 'локально':if(constants16.get(e.v)?.has(n.name))fail('Константу нельзя изменить: '+n.name,loc);if(reservedConstant70(n.name))fail('Константу нельзя изменить: '+n.name,loc);memory81.write(e.v,safe(n.name),check10(typed10.get(e.v)?.get(n.name),yield* awaitValue16(n.a,e)));break;case 'глобально':set(globalScope17(e),safe(n.name),yield* awaitValue16(n.a,e));break;
 case 'если':s=yield* exec((options.debug&&!syncDepth?yield* debugExpr40(n.a,e):val(n.a,e))?n.b:n.c||[],e);if(s)return s;break;
 case 'попробуй':{
  try{
   try{s=yield* exec(n.b,e)}catch(err){
    if(!n.c)throw err;
    const f=child(e);if(reservedConstant70(n.name))fail('Константу нельзя изменить: '+n.name,loc);f.v[safe(n.name)]=n.detail35?errorDetails35(annotate(err)):String(err.message||err);
    s=yield* exec(n.c,f);
   }
  }finally{
   if(n.cleanup35){
    const owner=activeTask35;
    if(owner)owner.cleanupDepth=(owner.cleanupDepth||0)+1;
    let result;
    try{result=forcedCleanup35?sync(n.cleanup35,e):yield* exec(n.cleanup35,e)}
    finally{if(owner)owner.cleanupDepth--}
    if(owner?.cancelAfterCleanup&&!owner.cleanupDepth){owner.cancelAfterCleanup=false;return {kind:'return',value:null}}
    if(result)return result;
   }
  }
  if(s)return s;break;
 }
 case 'для':{let v=(options.debug&&!syncDepth?yield* debugExpr40(n.a,e):val(n.a,e));if(!Array.isArray(v)&&typeof v!=='string'&&!(v&&Object.getPrototypeOf(v)===null))fail('Для: ожидается массив, строка или словарь',loc);let list=Array.isArray(v)?v.slice():typeof v==='string'?[...v]:Object.keys(v);for(let item of list){if(startup74&&slice74()&&budget>0)yield {kind:'slice',line:loc};tick();const f=child(e);if(reservedConstant70(n.name))fail('Константу нельзя изменить: '+n.name,loc);f.v[safe(n.name)]=item;s=yield* exec(n.b,f);if(s?.kind==='break')break;if(s?.kind==='return')return s}break}
 case 'пока':case 'повтори':{let count=n.w==='повтори'?(options.debug&&!syncDepth?yield* debugExpr40(n.a,e):val(n.a,e)):0;if(n.w==='повтори'&&(!Number.isInteger(count)||count<0||count>100000))fail('Нужно целое число от 0 до 100000',loc);const outerLoop74=literalLoop74;
 if((syncDepth||activeTask35===startup74)&&n.w==='пока'&&n.a[0]==='var'&&n.a[1]==='да')literalLoop74=n.l;
 try{for(let j=0;n.w==='повтори'?j<count:(options.debug&&!syncDepth?yield* debugExpr40(n.a,e):val(n.a,e));j++){
   if(startup74&&slice74()&&budget>0)yield {kind:'slice',line:loc};
   tick();s=yield* exec(n.b,e);if(s?.kind==='break')break;if(s?.kind==='return')return s
 }}finally{literalLoop74=outerLoop74}break}
 case 'перечисление':{let list=(options.debug&&!syncDepth?yield* debugExpr40(n.a,e):val(n.a,e)),v=Object.create(null);if(!Array.isArray(list)||list.length>256||list.some(k=>typeof k!=='string'||!k))fail('Перечисление: список непустых имён',loc);for(let k of list){safe(k);if(Object.hasOwn(v,k))fail('Повтор элемента '+k,loc);v[k]=k}set(e,n.name,Object.freeze(v));break}
 case 'класс':{let parent=n.base?get(e,n.base):null;if(parent&&!classes16.has(parent))fail('Наследование только от класса',loc);let meta={node:n,scope:e,parent:parent?classes16.get(parent):null},create=(...args)=>{if(++depth>64){depth--;fail('Слишком глубокое создание класса',loc)}try{let self=Object.create(null);initialize16(meta,self);if(typeof self.создай==='function')self.создай(...args);else if(args.length)fail('У класса нет функции создай()',loc);return self}finally{depth--}};lexicalScopes81.set(create,e);classes16.set(create,meta);set(e,n.name,create);if(parent){for(let k of Object.keys(parent))Object.defineProperty(create,k,Object.getOwnPropertyDescriptor(parent,k));if(accessors38.has(parent))accessors38.set(create,new Set(accessors38.get(parent)));if(constants16.has(parent))constants16.set(create,new Set(constants16.get(parent)));if(typed10.has(parent))typed10.set(create,new Map(typed10.get(parent)))}let stat=child(e);stat.v=create;initializeMembers38(meta,stat,true);break;}
 case 'функция':defineFunction17(n,e);break;
 case 'свойство':{
  const name=safe(n.name),old=Object.getOwnPropertyDescriptor(e.v,name);
  const descriptor={enumerable:true,configurable:true,get:old?.get||(()=>fail('Свойство доступно только для записи: '+name,loc)),set:old?.set||(()=>fail('Свойство доступно только для чтения: '+name,loc))};
  descriptor[n.params.length?'set':'get']=makeFunction16(n,e);Object.defineProperty(e.v,name,descriptor);
  const keys=accessors38.get(e.v)||new Set();keys.add(name);accessors38.set(e.v,keys);break;
 }
 case 'кадр':frames.push({b:n.b,e,node62:n});break;case 'при':{
  const key=String(options.debug&&!syncDepth?yield* debugExpr40(n.a,e):val(n.a,e));
  memory81.retain(key);events.push({key,b:n.b,e,node62:n});break
 }
 case 'верни':return {kind:'return',value:yield* awaitValue16(n.a,e)};case 'прерви':return {kind:'break'};case 'продолжи':return {kind:'continue'}
 }if(n.exported){if(!e.module17)fail('Экспорт разрешён только в модуле или пространстве',n.l);let name=n.name||(n.w==='set'&&n.target[0]==='var'?n.target[1]:null);if(!name||!Object.hasOwn(e.v,name))fail('Экспорт требует объявленного имени',n.l);e.exports17.add(name)}}catch(err){throw annotate(err,n.l)}}return null}
 finally{
  if(local){
   const count=liveScopes81.get(e);
   if(count>1)liveScopes81.set(e,count-1);else liveScopes81.delete(e)
  }
 }
 }
 function bindParam40(scope,p,value){safe(p.name);if(reservedConstant70(p.name))fail('Константу нельзя изменить: '+p.name,loc);if(p.type)bind10(scope.v,p.name,p.type,value);else memory81.write(scope.v,p.name,value)}
 function bindArguments40(n,scope,args){n.params.forEach((p,i)=>{let value=i<args.length?args[i]:p.def?val(p.def,scope):null;bindParam40(scope,p,value)})}
 function makeFunction16(n,e){const originalFile62=n.file||locFile17,originalLine62=n.l||loc;let fn=(...args)=>{const file39=n.file||originalFile62,line39=n.l||originalLine62;if(++depth>64){depth--;fail('Слишком глубокий вызов',loc)}const profile=beginFunction39(n.name||'лямбда',file39,line39,!!n.async),start=profile&&!n.async?startSegment109():0;let scope=child(e);try{bindArguments40(n,scope,args);if(n.async&&forcedCleanup35)fail('Запуск задачи во время остановки недоступен',loc);if(!n.async)return check10(n.returns,sync(n.b,scope)?.value??null);if(taskCount99()>=taskLimit99)fail('Слишком много параллельных задач',loc);let record={status:'ожидание',value:null,error:null,observed:false,waiters:0,task:null},handle=Object.create(null);for(let [name,get] of Object.entries({состояние:()=>record.status,готово:()=>record.status!=='ожидание',результат:()=>record.value,ошибка:()=>{record.observed=true;return record.error?.message||null},подробности:()=>{record.observed=true;return errorDetails35(record.error)}}))Object.defineProperty(handle,name,{enumerable:true,get});Object.freeze(handle);asyncTasks16.set(handle,record);let t={gen:exec(n.b,scope),profile39:profile,stack35:callStack.slice(),asyncRecord:record,done:r=>{const value=check10(n.returns,r?.value??null);memory81.retain(value);record.value=value;record.status='выполнена'}};record.task=t;tasks.add(t);if(stepPlan40?.mode==='into'&&stepPlan40.task===activeTask35)stepPlan40.task=t;resume(t);return handle}finally{if(profile&&!n.async)finishSegment39(profile,start);depth--}};if(options.debug)functions40.set(fn,{node:n,closure:e,get file(){return n.file||originalFile62},get line(){return n.l||originalLine62}});lexicalScopes81.set(fn,e);functionMeta17.set(fn,[{node:n,fn}]);return fn}
 function defineFunction17(n,e){let fn=makeFunction16(n,e);if(!n.overload){set(e,n.name,fn);return}let old=Object.hasOwn(e.v,n.name)?e.v[n.name]:null,variants=old?functionMeta17.get(old):[];if(old&&!variants)fail('Перегрузка только пользовательской функции',loc);variants=[...(variants||[]),{node:n,fn}];let signature=v=>JSON.stringify(v.node.params.map(p=>[p.type||null,!!p.def]));if(new Set(variants.map(signature)).size!==variants.length)fail('Повтор сигнатуры перегрузки',loc);const choose=args=>{let matches=[];for(let v of variants){let params=v.node.params,min=0;params.forEach((p,i)=>{if(!p.def)min=i+1});if(args.length<min||args.length>params.length)continue;let ok=true;try{args.forEach((a,i)=>check10(params[i].type,a,true))}catch{ok=false}if(ok)matches.push({v,score:(args.length===params.length?1:0)+params.slice(0,args.length).filter(p=>p.type&&p.type.type!=='любой').length*2})}matches.sort((a,b)=>b.score-a.score);if(!matches.length)fail('Нет подходящей перегрузки '+n.name,loc);if(matches[1]?.score===matches[0].score)fail('Неоднозначная перегрузка '+n.name,loc);return matches[0].v.fn};const dispatch=(...args)=>choose(args)(...args);if(options.debug)overloads40.set(dispatch,choose);functionMeta17.set(dispatch,variants);set(e,n.name,dispatch)}
 function initializeMembers38(meta,scope,stat){
  scope.owner38=meta;scope.classFields=true;
  const nodes=meta.node.b.filter(n=>!!n.static===stat);
  const privateNames=new Set(nodes.filter(n=>n.private38).map(memberName38));
  if(privateNames.size){
   const secret=child(scope),slots=privateSlots38.get(scope.v)||new Map();
   scope.private38=secret;secret.classFields=true;
   slots.set(meta,{names:privateNames,values:secret.v});privateSlots38.set(scope.v,slots);
   for(const n of nodes)sync([n],n.private38?secret:scope);
   secret.classFields=false;
  }else sync(nodes,scope);
  scope.classFields=false;
 }
 function initialize16(meta,self){if(meta.parent)initialize16(meta.parent,self);let inherited=Object.fromEntries(Object.entries(Object.getOwnPropertyDescriptors(self)).filter(([,d])=>typeof d.value==='function').map(([k,d])=>[k,d.value])),context=child(meta.scope),scope=child(context);context.v.сам=self;let base=(...args)=>{if(!meta.parent)fail('У класса нет родителя',loc);if(inherited.создай)return inherited.создай(...args);if(args.length)fail('У родителя нет создай()',loc);return null};if(options.debug&&inherited.создай)baseCtors40.set(base,inherited.создай);for(let [k,v] of Object.entries(inherited))base[k]=v;context.v.база=base;scope.v=self;initializeMembers38(meta,scope,false)}
 function finishTask17(t){if(stepPlan40?.task===t)stepPlan40=null;if(tasks.delete(t)&&t.f){let n=(activeHandlers17.get(t.f)||1)-1;if(n)activeHandlers17.set(t.f,n);else activeHandlers17.delete(t.f)}}
 function remove(t){
  finishTask17(t);if(t.asyncRecord?.status==='ожидание')t.asyncRecord.status='отменена';if(debugTask===t)debugTask=null;
  const saved=loc,savedColumn=locColumn70,file=locFile17,previousTask=activeTask35,profile=t.executing?null:t.profile39,start39=profile?startSegment109():0;const savedStack=callStack.slice();if(t.stack35)callStack.splice(0,callStack.length,...t.stack35);activeTask35=t;forcedCleanup35++;
  try{t.gen.return()}catch(err){const error=annotate(err);if(t.asyncRecord){t.asyncRecord.status='ошибка';t.asyncRecord.error=error}return error}finally{callStack.splice(0,callStack.length,...savedStack);if(profile)finishSegment39(profile,start39);activeTask35=previousTask;forcedCleanup35--;loc=saved;locColumn70=savedColumn;locFile17=file}
 }
 function cancelTask35(t){
  if(!tasks.has(t)||t.cancelling||t.requestCancel)return false;
  if(t.cleanupDepth){t.cancelling=true;t.cancelAfterCleanup=true;return true}
  if(t.executing){t.requestCancel=true;return true}
  t.cancelling=true;if(debugTask===t)debugTask=null;resume(t,null,true);return true;
 }
 function resume(t,waitError,cancel=false){
  const start39=t.profile39?startSegment109():0;
  const prev=loc,prevColumn=locColumn70,prevFile=locFile17,prevStack=callStack.slice(),previousTask=activeTask35;tasks.wake(t);t.executing=true;activeTask35=t;
  if(t.stack35)callStack.splice(0,callStack.length,...t.stack35);
  try{
   t.wait=null;const r=cancel?t.gen.return():waitError?t.gen.throw(waitError):t.gen.next();
   if(r.done){
    finishTask17(t);
    if(t.asyncRecord&&(t.cancelling||t.requestCancel))t.asyncRecord.status='отменена';else t.done?.(r.value);
   }else{
    if(t.syncOnly&&!(t===startup74&&r.value.kind==='slice')&&r.value.kind!=='debug'&&r.value.kind!=='debugChild')fail('Ожидание разрешено только внутри события «при»',loc);
    t.wait=r.value;tasks.wait(t);t.wait.file35=locFile17;t.wait.column35=locColumn70;if(options.debug)t.stack35=callStack.slice();if(t.wait.kind==='debug')debugTask=t;else if(t.wait.kind==='debugChild')debugParents40.set(t.wait.task,t);
   }
  }catch(err){
   const error=annotate(err);remove(t);
   if(t.asyncRecord){t.asyncRecord.status='ошибка';t.asyncRecord.error=error;asyncErrors16.add(t.asyncRecord)}
   else if(t.init||!options.onError)throw error;else options.onError(error);
  }finally{
   if(t.profile39)finishSegment39(t.profile39,start39);t.executing=false;activeTask35=previousTask;callStack.splice(0,callStack.length,...prevStack);loc=prev;locColumn70=prevColumn;locFile17=prevFile;
   if(t.requestCancel&&tasks.has(t)){t.requestCancel=false;cancelTask35(t)}
  }
 }
 function enqueue17(key,args,handlers){let limit=eventSettings17.get(key)?.limit||256;if(eventQueue.length>=256||eventQueue.filter(q=>q.key===key).length>=limit)fail('Переполнение очереди событий',loc);memory81.retain([key,args]);eventQueue.push({key,args,handlers})}
 function* callback17(f,args){let result=options.debug?yield* invoke40(f.callback,args,'обработчик'):f.callback(...args),record=result&&asyncTasks16.get(result);if(record){record.observed=true;if(record.status==='ожидание')yield {kind:'async',record,line:loc};if(record.status==='ошибка')throw record.error;if(record.status==='отменена')fail('Задача отменена',loc)}}
 function dispatch10(key,args,handlers){if(debugTask){enqueue17(key,args,handlers);return}let prev=budget,pl=loc;
  // Initial script evaluation also owns events it invokes. A handler cannot
  // mint a new startup slice, including when it calls another handler.
  const initializing=!!limits101&&!shared101;
  try{for(let i=0;i<handlers.length;i++){let f=handlers[i];if(f.cancelled||f.onceFired)continue;let active=activeHandlers17.get(f)||0,mode=eventSettings17.get(key)?.mode||'пропуск';if(active&&mode!=='параллельно'){if(mode==='очередь')enqueue17(key,args,[f]);continue}if(taskCount99()>=taskLimit99)fail('Слишком много параллельных событий',loc);let e=child(f.e||root);e.implicitParent=f.e||root;memory81.write(e.v,'аргументы',args);let t={f,gen:f.callback?callback17(f,args):exec(f.b,e),wait:null};if(f.once){f.onceFired=true;let index=events.indexOf(f);if(index>=0)events.splice(index,1)}activeHandlers17.set(f,active+1);tasks.add(t);if(!initializing)budget=shared101?limits101.frame:30000;
   resume(t);if(debugTask){if(i+1<handlers.length)enqueue17(key,args,handlers.slice(i+1));break}}}finally{if(!initializing)budget=prev;loc=pl}}
 function event(key,...args){if(forcedCleanup35)return;
  key=String(key);
  if(eventDepth101>=64)fail('Превышена глубина событий (64)',loc);
  eventDepth101++;
  try{
   const handlers=matchingHandlers(events,key);
   dispatch10(key,args,handlers);try{options.onEvent?.(key,args)}catch(e){options.onError?.(annotate(e))}
  }finally{eventDepth101--}
 }

 const nativeHigher52=new WeakMap(),rngStates52=new WeakMap(),clockStart52=performance.now();
 function stdCharge52(n){charge101(Math.ceil(n/64));if(budget<0)fail('Лимит действий: слишком большая стандартная операция',loc)}
 function stdNumber52(v,name='число'){if(typeof v!=='number'||!Number.isFinite(v))fail('Ожидалось конечное '+name,loc);return v}
 function stdInteger52(v,name='целое число'){if(!Number.isSafeInteger(v))fail('Ожидалось '+name,loc);return v}
 function stdString52(v){if(typeof v!=='string'||v.length>2000000)fail('Ожидалась строка до 2 млн символов UTF-16',loc);stdCharge52(v.length);return v}
 function stdList52(v){if(!Array.isArray(v)||v.length>100000)fail('Ожидался массив до 100 000 элементов',loc);stdCharge52(v.length);return v}
 function stdDict52(v){if(!v||typeof v!=='object'||Array.isArray(v)||Object.getPrototypeOf(v)!==null||isVector52(v)||rngStates52.has(v)||asyncTasks16.has(v))fail('Ожидался словарь данных',loc);return v}
 const codepoints52=s=>Array.from(stdString52(s)),degrees52=r=>r*180/Math.PI,radians52=d=>stdNumber52(d)*(Math.PI/180);
 const isVector52=v=>{const d=Object.getOwnPropertyDescriptor(v,'__вектор10');return d&&!d.enumerable&&Object.isFrozen(v)&&[2,3].includes(d.value)};
 function stringSlice52(s,a=0,b=undefined){const arr=typeof s==='string'?codepoints52(s):stdList52(s);stdInteger52(a,'целый индекс');if(b!==undefined)stdInteger52(b,'целый индекс');const r=arr.slice(a,b);return typeof s==='string'?r.join(''):r}
 function stdData52(value,{json=false,parse=false}={}){
  let visited=new Set(),count=0,chars=0;
  function visit(v,depth){
   if(depth>64||++count>100000)fail('Структура данных превышает глубину 64 или 100 000 элементов',loc);tick();
   if(v===null||typeof v==='boolean')return v;
   if(typeof v==='number')return stdNumber52(v);
   if(typeof v==='string'){chars+=v.length;if(chars>2000000)fail('Строковые данные превышают лимит',loc);return v}
   if(!v||typeof v!=='object'||visited.has(v)||rngStates52.has(v)||asyncTasks16.has(v))fail('Данные не сериализуемы: цикл, функция или служебный объект',loc);
   if(isVector52(v)){if(!json)return vector10(...coords10(v));let out=Object.create(null);for(let k of ['х','у','з'])if(Object.hasOwn(v,k))out[k]=stdNumber52(v[k]);return out}
   if(!Array.isArray(v)&&Object.getPrototypeOf(v)!==null&&!(parse&&Object.getPrototypeOf(v)===Object.prototype))fail('Нужны данные, а не объект движка',loc);
   if(!Array.isArray(v)&&(classes16.has(v)||privateSlots38.has(v)||accessors38.has(v)))fail('Экземпляр класса не является словарём данных',loc);
   visited.add(v);let result;
   if(Array.isArray(v)){stdList52(v);result=[];for(let i=0;i<v.length;i++){const d=Object.getOwnPropertyDescriptor(v,String(i));if(!d||!Object.hasOwn(d,'value'))fail('Разреженный массив или getter не сериализуется',loc);result.push(visit(d.value,depth+1))}}
   else{result=Object.create(null);for(let k of Object.keys(v)){safe(k);chars+=k.length;if(chars>2000000)fail('Строковые данные превышают лимит',loc);const d=Object.getOwnPropertyDescriptor(v,k);if(!d||!Object.hasOwn(d,'value'))fail('Getter не сериализуется',loc);result[k]=visit(d.value,depth+1)}}
   visited.delete(v);return result
  }return visit(value,0)
 }
 function jsonWrite52(v){let s=JSON.stringify(stdData52(v,{json:true}));return stdString52(s)}
 function jsonRead52(s){s=stdString52(s);let parsed;try{parsed=JSON.parse(s)}catch(e){fail('Некорректный JSON: '+e.message,loc)}return stdData52(parsed,{parse:true})}
 function csvSep52(s){if(typeof s!=='string'||s.length!==1||s==='"'||s==='\r'||s==='\n')fail('Разделитель CSV — один символ, кроме кавычек и перевода строки',loc);return s}
 function csvRead52(input,sep=','){
  input=stdString52(input);sep=csvSep52(sep);if(input.charCodeAt(0)===0xfeff)input=input.slice(1);if(!input.length)return [];
  let rows=[],row=[],cell='',quoted=false,closed=false,touched=false,count=0;
  const add=()=>{if(++count>100000)fail('CSV: более 100 000 ячеек',loc);row.push(cell);cell='';closed=touched=false};
  const newline=()=>{add();rows.push(row);row=[]};
  for(let i=0;i<input.length;i++){
   if((i&31)===0)tick();let c=input[i];
   if(quoted){if(c==='"'){if(input[i+1]==='"'){cell+='"';i++}else{quoted=false;closed=true}}else cell+=c;continue}
   if(closed){if(c===sep){add();continue}if(c==='\r'||c==='\n'){if(c==='\r'&&input[i+1]==='\n')i++;newline();continue}fail('CSV: после закрывающей кавычки ожидался разделитель',loc)}
   if(c==='"'){if(touched||cell)fail('CSV: кавычка внутри некавыченного поля',loc);quoted=true;touched=true}
   else if(c===sep)add();else if(c==='\r'||c==='\n'){if(c==='\r'&&input[i+1]==='\n')i++;newline()}else{cell+=c;touched=true}
  }
  if(quoted)fail('CSV: незакрытое поле',loc);if(closed||touched||row.length||input.endsWith(sep))newline();return rows
 }
 function csvWrite52(rows,sep=','){
  rows=stdList52(rows);sep=csvSep52(sep);let count=0,length=0,result=[];
  for(let row of rows){row=stdList52(row);if(!row.length)fail('CSV: строка должна содержать хотя бы одну ячейку',loc);let cells=[];
   for(let v of row){tick();if(++count>100000)fail('CSV: более 100 000 ячеек',loc);let s;if(v===null)s='';else if(typeof v==='string')s=stdString52(v);else if(typeof v==='number')s=String(stdNumber52(v));else if(typeof v==='boolean')s=v?'да':'нет';else fail('CSV: допустимы строки, числа, логика и пусто',loc);
    if(s.includes(sep)||/["\r\n]/.test(s)||s==='')s='"'+s.replace(/"/g,'""')+'"';length+=s.length+1;if(length>2000000)fail('CSV: результат слишком велик',loc);cells.push(s)
   }result.push(cells.join(sep))
  }return stdString52(result.join('\r\n'))
 }
 function seedValue52(seed){if(typeof seed==='string'){seed=stdString52(seed);let n=2166136261;for(let i=0;i<seed.length;i++){if((i&31)===0)tick();n=Math.imul(n^seed.charCodeAt(i),16777619)}return n>>>0}stdInteger52(seed,'целочисленный seed');return ((seed>>>0)^(Math.floor(seed/4294967296)>>>0))>>>0}
 function rngCreate52(seed=0){const g=Object.freeze(Object.create(null));rngStates52.set(g,seedValue52(seed));return g}
 function rngState52(g){if(!rngStates52.has(g))fail('Нужен действующий генератор случайных чисел',loc);return rngStates52.get(g)}
 function rngWord52(g){let t=(rngState52(g)+0x6d2b79f5)>>>0;rngStates52.set(g,t);t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return (t^(t>>>14))>>>0}
 function rngInt52(g,a=0,b=1){a=stdInteger52(a);b=stdInteger52(b);let range=b-a+1;if(b<a||range>4294967296)fail('Диапазон генератора должен содержать 1–2^32 целых',loc);let limit=Math.floor(4294967296/range)*range,x;do{tick();x=rngWord52(g)}while(x>=limit);return a+x%range}
 function date52(sec=Date.now()/1000){sec=stdNumber52(sec,'Unix-время');let d=new Date(sec*1000);if(!Number.isFinite(d.getTime()))fail('Время вне допустимого диапазона',loc);return d}
 function dateFields52(sec){let d=date52(sec);return Object.assign(Object.create(null),{год:d.getUTCFullYear(),месяц:d.getUTCMonth()+1,день:d.getUTCDate(),час:d.getUTCHours(),минута:d.getUTCMinutes(),секунда:d.getUTCSeconds(),миллисекунда:d.getUTCMilliseconds(),день_недели:(d.getUTCDay()+6)%7+1})}
 function dateParse52(s){s=stdString52(s);let m=s.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?Z$/);if(!m)fail('Ожидается ISO UTC: YYYY-MM-DDTHH:mm:ss.sssZ',loc);let n=Date.parse(s),d=new Date(n);if(!Number.isFinite(n)||d.getUTCFullYear()!==+m[1]||d.getUTCMonth()+1!==+m[2]||d.getUTCDate()!==+m[3]||d.getUTCHours()!==+m[4]||d.getUTCMinutes()!==+m[5]||d.getUTCSeconds()!==+m[6])fail('Некорректная календарная дата',loc);return n/1000}
 function matrix52(rows){rows=stdList52(rows);if(!rows.length||rows.length>16||!Array.isArray(rows[0])||!rows[0].length||rows[0].length>16)fail('Матрица от 1×1 до 16×16',loc);let w=rows[0].length;return rows.map(row=>{if(!Array.isArray(row)||row.length!==w)fail('Матрица должна быть прямоугольной',loc);return Array.from(row,v=>{tick();return stdNumber52(v)})})}
 function eye52(n){n=stdInteger52(n);if(n<1||n>16)fail('Размер матрицы 1–16',loc);return Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?1:0))}
 function multiply52(A,B){A=matrix52(A);B=matrix52(B);if(A[0].length!==B.length)fail('Несовместимые размеры матриц',loc);return A.map(row=>Array.from({length:B[0].length},(_,j)=>{let s=0;for(let k=0;k<row.length;k++){tick();s+=row[k]*B[k][j]}return stdNumber52(s)}))}
 function matrixEliminate52(A,inverse=false){A=matrix52(A);let n=A.length;if(A[0].length!==n)fail('Нужна квадратная матрица',loc);let B=inverse?eye52(n):null,det=1;
  for(let k=0;k<n;k++){let pivot=k;for(let i=k+1;i<n;i++)if(Math.abs(A[i][k])>Math.abs(A[pivot][k]))pivot=i;let d=A[pivot][k];if(d===0){if(inverse)fail('Вырожденная матрица',loc);return 0}
   if(pivot!==k){[A[pivot],A[k]]=[A[k],A[pivot]];if(B)[B[pivot],B[k]]=[B[k],B[pivot]];det=-det}det*=d;
   if(B){for(let j=0;j<n;j++){A[k][j]/=d;B[k][j]/=d;tick()}}
   for(let i=inverse?0:k+1;i<n;i++){if(i===k)continue;let m=inverse?A[i][k]:A[i][k]/d;for(let j=0;j<n;j++){tick();A[i][j]-=m*A[k][j];if(B)B[i][j]-=m*B[k][j]}}
  }return inverse?B.map(r=>r.map(v=>stdNumber52(v))):stdNumber52(det)
 }
 function format52(pattern,...args){pattern=stdString52(pattern);let result='';
  for(let i=0;i<pattern.length;i++){if((i&31)===0)tick();let c=pattern[i];if(c==='{'&&pattern[i+1]==='{'){result+='{';i++}else if(c==='}'&&pattern[i+1]==='}'){result+='}';i++}else if(c==='{'){let m=pattern.slice(i).match(/^\{(\d+)(?::\.(\d{1,2})f)?\}/);if(!m||+m[1]>=args.length)fail('Некорректный заполнитель формата',loc);let v=args[+m[1]];if(m[2]!==undefined){let d=+m[2];if(d>15)fail('Формат: не более 15 знаков',loc);result+=stdNumber52(v).toFixed(d)}else result+=templateValue33(v);i+=m[0].length-1}else if(c==='}')fail('Незакрытая скобка формата',loc);else result+=c;if(result.length>2000000)fail('Результат форматирования слишком велик',loc)}
  return result
 }
 function stdCallback52(f){if(typeof f!=='function'||functionMeta17.get(f)?.some(v=>v.node.async))fail('Нужна синхронная функция',loc);return f}
 function* callCallback52(f,args,debug){stdCallback52(f);tick();let v=debug?yield* invoke40(f,args,'операция коллекции'):f(...args);if(v&&asyncTasks16.has(v)){let r=asyncTasks16.get(v);r.observed=true;if(r.status==='ожидание')cancelTask35(r.task);fail('Асинхронный callback не поддерживается',loc)}return v}
 function stdHigher52(impl){let f=(...args)=>{let g=impl(args,false),r=g.next();if(!r.done){g.return();fail('Операция коллекции не должна ожидать',loc)}return r.value};nativeHigher52.set(f,args=>impl(args,true));return f}
 function defaultCompare52(a,b){if(typeof a!==typeof b||!['number','string'].includes(typeof a))fail('Сортировка требует числа или строки одного типа либо компаратор',loc);if(typeof a==='number'){stdNumber52(a);stdNumber52(b);return a<b?-1:a>b?1:0}let x=a[Symbol.iterator](),y=b[Symbol.iterator]();for(;;){tick();let u=x.next(),v=y.next();if(u.done||v.done)return u.done?(v.done?0:-1):1;let c=u.value.codePointAt(0)-v.value.codePointAt(0);if(c)return c}}
 const stdMap52=stdHigher52(function*([a,f],debug){let list=stdList52(a).slice(),out=[];stdCallback52(f);for(let i=0;i<list.length;i++)memory81.write(out,i,yield* callCallback52(f,[list[i],i],debug));return out});
 const stdFilter52=stdHigher52(function*([a,f],debug){let list=stdList52(a).slice(),out=[];stdCallback52(f);for(let i=0;i<list.length;i++){let v=yield* callCallback52(f,[list[i],i],debug);if(typeof v!=='boolean')fail('Фильтр должен вернуть да или нет',loc);if(v)out.push(list[i])}return out});
 const stdFind52=stdHigher52(function*([a,f],debug){let list=stdList52(a).slice();stdCallback52(f);for(let i=0;i<list.length;i++){let v=yield* callCallback52(f,[list[i],i],debug);if(typeof v!=='boolean')fail('Предикат должен вернуть да или нет',loc);if(v)return list[i]}return null});
 const stdReduce52=stdHigher52(function*([a,f,initial],debug){let list=stdList52(a).slice();stdCallback52(f);let result=initial??null;for(let i=0;i<list.length;i++)result=yield* callCallback52(f,[result,list[i],i],debug);return result});
 const stdSort52=stdHigher52(function*([a,f=null,desc=false],debug){let src=stdList52(a).slice(),dst=new Array(src.length);if(f!==null)stdCallback52(f);
  for(let w=1;w<src.length;w*=2){for(let at=0;at<src.length;at+=2*w){let i=at,j=Math.min(at+w,src.length),mid=j,end=Math.min(at+2*w,src.length),k=at;
    while(i<mid&&j<end){tick();let order=f===null?defaultCompare52(src[i],src[j]):stdNumber52(yield* callCallback52(f,[src[i],src[j]],debug),'результат компаратора');if(desc)order=-order;dst[k++]=order<=0?src[i++]:src[j++]}
    while(i<mid)dst[k++]=src[i++];while(j<end)dst[k++]=src[j++]
   }[src,dst]=[dst,src]
  }return src
 });
 const standard52={
  тангенс:x=>{let a=radians52(x);if(Math.abs(Math.cos(a))<1e-12)fail('Тангенс не определён',loc);return stdNumber52(Math.tan(a))},арксинус:x=>stdNumber52(degrees52(Math.asin(stdNumber52(x)))),арккосинус:x=>stdNumber52(degrees52(Math.acos(stdNumber52(x)))),арктангенс:(y,x=1)=>degrees52(Math.atan2(stdNumber52(y),stdNumber52(x))),
  логарифм:(x,b=Math.E)=>{x=stdNumber52(x);b=stdNumber52(b);if(x<=0||b<=0||b===1)fail('Логарифм требует x>0, основание>0 и не 1',loc);return stdNumber52(Math.log(x)/Math.log(b))},экспонента:x=>stdNumber52(Math.exp(stdNumber52(x))),знак:x=>Math.sign(stdNumber52(x)),смешай:(a,b,t)=>stdNumber52(stdNumber52(a)+(stdNumber52(b)-a)*stdNumber52(t)),плавный_шаг:(a,b,x)=>{a=stdNumber52(a);b=stdNumber52(b);if(b<=a)fail('Нужен возрастающий диапазон',loc);let t=Math.max(0,Math.min(1,(stdNumber52(x)-a)/(b-a)));return t*t*(3-2*t)},
  расстояние_векторов:(a,b)=>{let u=coords10(a),v=coords10(b);if(!u||!v||u.length!==v.length)fail('Нужны векторы одной размерности',loc);return stdNumber52(Math.hypot(...u.map((x,i)=>x-v[i])))},
  угол_векторов:(a,b)=>{let u=coords10(a),v=coords10(b);if(!u||!v||u.length!==v.length)fail('Нужны векторы одной размерности',loc);let den=Math.hypot(...u)*Math.hypot(...v);if(!den)fail('Нельзя определить угол нулевого вектора',loc);return degrees52(Math.acos(Math.max(-1,Math.min(1,u.reduce((s,x,i)=>s+x*v[i],0)/den))))},
  матрица:matrix52,единичная_матрица:eye52,умножь_матрицы:multiply52,транспонируй_матрицу:a=>{a=matrix52(a);return a[0].map((_,i)=>a.map(r=>r[i]))},
  определитель:a=>matrixEliminate52(a),обратная_матрица:a=>matrixEliminate52(a,true),матрица_вектор:(a,v)=>{let c=coords10(v);if(!c)fail('Нужен вектор',loc);let r=multiply52(a,c.map(x=>[x])).map(x=>x[0]);if(![2,3].includes(r.length))fail('Результат должен быть вектором2/3',loc);return vector10(...r)},
  матрица_поворота:(axis,angle)=>{let a=coords10(axis);if(a?.length!==3||Math.hypot(...a)===0)fail('Нужна ненулевая ось 3D',loc);let l=Math.hypot(...a),[x,y,z]=a.map(v=>v/l),r=radians52(angle),c=Math.cos(r),s=Math.sin(r),t=1-c;return [[t*x*x+c,t*x*y-s*z,t*x*z+s*y],[t*x*y+s*z,t*y*y+c,t*y*z-s*x],[t*x*z-s*y,t*y*z+s*x,t*z*z+c]]},
  длина_строки:s=>{s=stdString52(s);let n=0;for(let c of s)n++;return n},символы:s=>stdList52(codepoints52(s)),срез:stringSlice52,найди:(s,v,from=0)=>{from=stdInteger52(from);if(Array.isArray(s))return stdList52(s).indexOf(v,from);let a=codepoints52(s),b=codepoints52(v),start=from<0?Math.max(0,a.length+from):Math.min(from,a.length);if(!b.length)return start;for(let i=start;i+b.length<=a.length;i++){tick();let same=true;for(let j=0;j<b.length;j++){if((j&31)===0)tick();if(a[i+j]!==b[j]){same=false;break}}if(same)return i}return -1},
  верхний_регистр:s=>stdString52(stdString52(s).toUpperCase()),нижний_регистр:s=>stdString52(stdString52(s).toLowerCase()),обрежь_строку:s=>stdString52(s).trim(),
  нормализуй_строку:(s,form='NFC')=>{if(!['NFC','NFD','NFKC','NFKD'].includes(form))fail('Неизвестная форма Unicode',loc);return stdString52(stdString52(s).normalize(form))},
  раздели_строку:(s,sep)=>{s=stdString52(s);sep=stdString52(sep);let a=sep?s.split(sep):codepoints52(s);return stdList52(a)},соедини_строки:(a,sep='')=>{a=stdList52(a);sep=stdString52(sep);let length=Math.max(0,a.length-1)*sep.length;for(let v of a){tick();length+=stdString52(v).length;if(length>2000000)fail('Результат соединения слишком велик',loc)}return a.join(sep)},
  замени_строку:(s,from,to)=>{s=stdString52(s);from=stdString52(from);to=stdString52(to);if(!from)fail('Искомая строка не должна быть пустой',loc);let parts=s.split(from);if(s.length+(parts.length-1)*(to.length-from.length)>2000000)fail('Результат замены слишком велик',loc);return parts.join(to)},
  формат:format52,сортируй:stdSort52,отобрази:stdMap52,фильтруй:stdFilter52,найди_если:stdFind52,сверни:stdReduce52,
  содержит:(q,v)=>Array.isArray(q)?stdList52(q).includes(v):typeof q==='string'?stdString52(q).includes(stdString52(v)):Object.hasOwn(stdDict52(q),String(safe(v))),
  пары:q=>Object.entries(stdDict52(q)),копия_данных:v=>stdData52(v),
  json_строка:jsonWrite52,прочитай_json:jsonRead52,csv_строка:csvWrite52,прочитай_csv:csvRead52,
  монотонное_время:()=>(performance.now()-clockStart52)/1000,календарное_время:()=>Date.now()/1000,дата_время:dateFields52,дата_iso:sec=>date52(sec).toISOString(),прочитай_дату:dateParse52,
  генератор_случая:rngCreate52,сброс_генератора:(g,seed=0)=>{rngState52(g);rngStates52.set(g,seedValue52(seed));return g},случайное_из:g=>rngWord52(g)/4294967296,случай_из:rngInt52
 };


 Object.assign(globals,{'да':true,'нет':false,'пусто':null,'пи':Math.PI,...builtins,вектор2:(x,y)=>vector10(x,y),вектор3:(x,y,z)=>vector10(x,y,z),нормализуй:v=>{let a=coords10(v);if(!a)fail('Ожидался вектор',loc);let l=Math.hypot(...a);return vector10(...a.map(x=>l?x/l:0))},скалярное:(u,v)=>{let a=coords10(u),b=coords10(v);if(!a||!b||a.length!==b.length)fail('Векторы должны быть одной размерности',loc);return a.reduce((s,x,i)=>s+x*b[i],0)},векторное:(u,v)=>{let a=coords10(u),b=coords10(v);if(a?.length!==3||b?.length!==3)fail('Нужны два вектора3',loc);return vector10(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])},отмени_задачу:handle=>{let r=taskRecord16(handle);if(r.status!=='ожидание')return false;return cancelTask35(r.task)},подпишись:(name,callback,once=false,priority=0)=>{if(typeof callback!=='function')fail('Обработчик должен быть функцией',loc);if(!Number.isSafeInteger(priority))fail('Приоритет события должен быть целым числом',loc);if(events.length>=1024)fail('Лимит подписок',loc);let f={priority,id:++subscriptionId17,key:'событие:'+String(name),callback,once:!!once};memory81.retain(f);events.push(f);return f.id},отпишись:id=>{let i=events.findIndex(f=>f.id===id);if(i<0)return false;let f=events[i];f.cancelled=true;events.splice(i,1);for(let j=eventQueue.length-1;j>=0;j--){eventQueue[j].handlers=eventQueue[j].handlers.filter(h=>h!==f);if(!eventQueue[j].handlers.length)eventQueue.splice(j,1)}return true},очередь_события:(name,mode='пропуск',limit=256)=>{if(!['пропуск','очередь','параллельно'].includes(mode)||!Number.isInteger(limit)||limit<1||limit>256)fail('Режим очереди и лимит 1–256',loc);memory81.retain('событие:'+String(name));eventSettings17.set('событие:'+String(name),{mode,limit})},выбросить:raise35,событие:n=>'событие:'+String(n),вызови:(n,...a)=>event('событие:'+String(n),...a),отмени:k=>{for(let t of [...tasks])if(t.f?.key===String(k)&&t.wait)cancelTask35(t)},таймер:(n,t,loop=false)=>{t=Number(t);if(!Number.isFinite(t)||t<.01||t>36000)fail('Таймер: 0.01–36000 секунд',loc);if(!timers09.has(String(n))&&timers09.size>=128)fail('Не более 128 таймеров',loc);memory81.retain(String(n));timers09.set(String(n),{left:t,time:t,loop:!!loop})},ёмкость_задач:taskCapacity99,таймер_событие:n=>'таймер:'+String(n),стоп_таймер:n=>timers09.delete(String(n))});
 if(typeof globals.добавь==='function'){const append=globals.добавь;globals.добавь=(array,value)=>{if(!Array.isArray(array)||array.length>=100001)fail('Массив: не более 100001 элементов',loc);check10(arrayTypes16.get(array),value);memory81.reserve(array,array.length,value);return append(array,value)}}
 Object.assign(globals,standard52);if(!Object.hasOwn(globals,'ключи'))globals.ключи=q=>Object.keys(stdDict52(q));if(!Object.hasOwn(globals,'значения'))globals.значения=q=>Object.values(stdDict52(q));if(!Object.hasOwn(globals,'содержит_ключ'))globals.содержит_ключ=(q,k)=>Object.hasOwn(stdDict52(q),String(safe(k)));
 moduleBuiltins17=Object.freeze(Object.assign(Object.create(null),globals));
 return {globals,memoryUsage:memory81.collect,nativeTask:nativeTask53,callExternal:externalCall53,isTask:v=>asyncTasks16.has(v),hotReload:hotReload62,start(ast){activeAst62=ast;budget=100000;if(options.sliceStartup&&!options.debug){
   startup74={gen:exec(ast,root),syncOnly:true,init:true,remaining:4000000,poll:0,done:()=>{startup74=null;started101()}};
   tasks.add(startup74);continueStartup74()
  }else if(!options.debug){sync(ast,root);started101()}else{let t={gen:exec(ast,root),syncOnly:true,init:true,done:started101};tasks.add(t);resume(t)}},get initializing(){return !!startup74},continueStartup:continueStartup74,budgetStats:budgetStats101,frame(dt){if(!Number.isFinite(dt)||dt<0)throw Error('Неверная дельта');if(startup74){continueStartup74();return}if(debugTask)return;try{for(let r of [...asyncErrors16]){asyncErrors16.delete(r);if(!r.observed&&!r.waiters){if(options.onError)options.onError(r.error,'task');else throw r.error}}globals.дельта=dt;for(let queued=eventQueue.length;queued>0&&eventQueue.length&&!debugTask;queued--){let q=eventQueue.shift();dispatch10(q.key,q.args,q.handlers)}if(debugTask)return;if(!advanceTimers(timers09,dt,name=>{event('таймер:'+name);return !debugTask}))return;for(let t of tasks.ready(dt)){if(!tasks.has(t)||!t.wait||t.wait.kind==='debug')continue;budget=limits101?.task??30000;let w=t.wait,ready=false;loc=w.line;locColumn70=w.column35||1;locFile17=w.file35||options.filename||'';try{if(w.kind==='time'){w.left-=dt;ready=w.left<=1e-9}else if(w.kind==='condition')ready=!!val(w.expr,w.e);else if(w.kind==='async'){
   ready=w.record.status!=='ожидание';
   if(!ready&&w.left!=null){w.left-=dt;ready=w.left<=1e-9}
  }else ready=!!w.test()}catch(err){const error=annotate(err);if(!error.literStack?.length&&t.stack35)error.literStack=t.stack35.slice();resume(t,error);if(debugTask)return;continue}if(ready)resume(t);if(debugTask)return}budget=limits101?.frame??50000;for(let f of frames){if(!options.debug)sync(f.b,f.e);else{let t={f,gen:exec(f.b,f.e),syncOnly:true};tasks.add(t);resume(t);if(debugTask)return}}builtins._tickScripts?.(dt,err=>options.onError?options.onError(annotate(err)):null)}finally{closeFrame101()}},event,dispose(report=options.onError){shared101=false;const errors=[];budget=100000;for(let t of [...tasks]){const error=remove(t);if(error)errors.push(error)}startup74=null;frames.length=events.length=eventQueue.length=0;timers09.clear();eventSettings17.clear();activeHandlers17.clear();asyncErrors16.clear();moduleCache17.clear();liveScopes81.clear();for(const err of errors){if(report)report(err);else throw err}},get pending(){return tasks.size},get paused(){return !!debugTask},debugInfo(){if(!debugTask)return null;let w=debugTask.wait,scope=Object.create(null);for(let e=w.scope;e&&e!==root;e=e.parent)for(const k of Object.keys(e.v))if(!Object.hasOwn(scope,k)){const d=Object.getOwnPropertyDescriptor(e.v,k);scope[k]=Object.hasOwn(d,'value')?d.value:'[вычисляемое свойство]'}return {line:w.line,file:w.file35,reason:w.reason,condition:w.condition,message:w.message,stack:w.stack,locals:scope,task:debugTask.f?.key||'инициализация/кадр'}},debugActivity(){
 return {
  tasks:Array.from(tasks,t=>({name:t.profile39?.name||t.f?.key||(t.init?'инициализация':'кадр'),state:t===debugTask?'пауза':t.wait?.kind||'выполняется',line:t.wait?.line||0,file:t.wait?.file35||'',remaining:tasks.remaining(t)})),
  events:eventQueue.map(q=>({name:q.key,handlers:q.handlers?.length??null})),
  timers:Array.from(timers09,([name,t])=>({name,remaining:t.left,period:t.time,repeat:t.loop}))
 };
},queueStats(){return {tasks:taskCount99(),capacity:taskLimit99,events:eventQueue.length,timers:timers09.size}},
functionProfile(by='time'){
 const rows=Array.from(functionProfiles39.values(),r=>({...r}));
 return rows.sort(by==='operations'?(a,b)=>b.operations-a.operations||b.totalMs-a.totalMs:(a,b)=>b.totalMs-a.totalMs);
},debugWatch(text){
 if(!debugTask)return {ok:false,error:'Игра не на паузе'};
 try{return {ok:true,value:debugValue38(watch39(text,debugTask.wait.scope))}}catch(err){return {ok:false,error:err.message}}
},debugContinue(step=false){if(!debugTask)return false;let t=debugTask;debugTask=null;stepOnce=false;
 stepPlan40=step?{task:t,depth:t.wait.stack.length,mode:step===true?'into':step}:null;budget=50000;resume(t);
 while(!debugTask&&debugParents40.has(t)){
  const parent=debugParents40.get(t);debugParents40.delete(t);
  if(!tasks.has(parent)||parent.wait?.kind!=='debugChild')break;
  if(step==='out')stepPlan40={task:parent,depth:parent.stack35?.length||0,mode:'into'};
  t=parent;resume(t);
 }
 return true},debugPause(){if(options.debug)stepOnce=true}}
}
function debugValue38(value){
 let left=120;const active=new Set();
 function copy(v,depth){
  if(typeof v==='function')return '[функция]';
  if(v===null||typeof v!=='object')return typeof v==='string'?v.slice(0,1200):v;
  if(depth>=4||active.has(v)||left<=0)return '[…]';
  active.add(v);const out=Array.isArray(v)?[]:Object.create(null);
  for(const key of Object.keys(v)){if(left--<=0)break;const d=Object.getOwnPropertyDescriptor(v,key);
   out[key]=Object.hasOwn(d,'value')?copy(d.value,depth+1):'[вычисляемое свойство]';
  }
  active.delete(v);return out;
 }
 return copy(value,0);
}
module.exports={runtime,debugValue38,gameBudget101};
