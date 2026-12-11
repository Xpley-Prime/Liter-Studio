'use strict';
const defaults=Object.freeze({title:'Моя игра',description:'',version:'1.0.0',versionCode:1,id:'org.liter.game',width:1280,height:720,fullscreen:false,fixedAspect:false,orientation:'landscape',quality:'standard',loadingText:'Загрузка игры…',icon:null,iconMode:'pad',pwa:false,target:'web'});
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
const safe=(v,min,max)=>typeof v==='string'&&v.trim().length>=min&&v.length<=max&&!/[\x00-\x1f\x7f]/.test(v);
function settings(raw={},base=defaults){
 if(!plain(raw))throw Error('Настройки экспорта должны быть словарём');
 const out={...defaults,...base};for(let k of Object.keys(raw)){if(!Object.hasOwn(defaults,k))throw Error('Неизвестная настройка экспорта '+k);const d=Object.getOwnPropertyDescriptor(raw,k);if(!d||!Object.hasOwn(d,'value'))throw Error('Getter запрещён');out[k]=d.value}
 if(!safe(out.title,1,60)||!safe(out.description,0,256)||!safe(out.loadingText,1,120))throw Error('Некорректное название, описание или текст загрузки');
 if(typeof out.version!=='string'||out.version.length>40||!/^(0|[1-9]\d{0,3})\.(0|[1-9]\d{0,3})\.(0|[1-9]\d{0,3})(?:-[0-9A-Za-z]+(?:[.-][0-9A-Za-z]+)*)?$/.test(out.version))throw Error('Версия игры должна быть SemVer: 1.0.0');
 if(out.version.includes('-')&&out.version.slice(out.version.indexOf('-')+1).split('.').some(v=>/^0\d+$/.test(v)))throw Error('Числовая часть prerelease не может начинаться с нуля');
 if(!Number.isInteger(out.versionCode)||out.versionCode<1||out.versionCode>2100000000)throw Error('Неверный Android versionCode');
 if(typeof out.id!=='string'||out.id.length>120||!/^([a-z][a-z0-9_]*\.)+[a-z][a-z0-9_]*$/.test(out.id))throw Error('Android ID: например org.liter.game');
 if(!Number.isInteger(out.width)||out.width<320||out.width>3840||!Number.isInteger(out.height)||out.height<200||out.height>2160)throw Error('Разрешение 320..3840 × 200..2160');
 if(typeof out.fullscreen!=='boolean'||typeof out.fixedAspect!=='boolean'||typeof out.pwa!=='boolean'||!['landscape','portrait','unspecified'].includes(out.orientation)||!['low','standard','high'].includes(out.quality)||!['web','yandex','win','android','kit'].includes(out.target))throw Error('Неверный экран, качество или платформа');
 if(!['pad','crop'].includes(out.iconMode))throw Error('Неизвестный режим иконки');if(out.icon!==null&&!safe(out.icon,1,200))throw Error('Неверный ресурс иконки');return out
}
function profilePatch(raw,base,target){
 if(!plain(raw)||Object.hasOwn(raw,'target'))throw Error('Профиль возвращает словарь настроек без target');
 return settings({target},settings(raw,base))
}
function safeProductName(name){
 let n=name.replace(/[<>:"/\\|?*]/g,'_').replace(/[. ]+$/,'').slice(0,60).trim();if(!n||/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(n))n='LiterGame '+(n||'');return n
}
module.exports={defaults,settings,profilePatch,safeProductName};

