'use strict';
// A fixed allowlist prevents unrelated projects in EXAMPLES from being distributed.
const fs=require('node:fs'),path=require('node:path');
const topics=[
 ['Первые шаги','FIRST_STEPS.ter'],
 ['Основы языка','LANGUAGE_BASICS.ter'],
 ['Классы и наследование','BATTERY_LOCK.terproj'],
 ['Асинхронность','BEACON_STATION.ter'],
 ['Физическая песочница','RIGID_PLAYGROUND.ter'],
 ['Футбол','FOOTBALL_PRACTICE.ter'],
 ['Инвентарь','INVENTORY_WORLD.ter'],
 ['Воксельное строительство','VOXEL_WORKSHOP.terproj'],
 ['Хоррор','NIGHT_CALL.terproj'],
 ['Шутер · световые мишени','LIGHT_TARGETS.ter'],
 ['RPG · сокровищница','DATA_RPG.terproj'],
 ['Транспорт','MOTOR_VEHICLE.ter'],
 ['Скелетные анимации','SERVO_RIG.terproj'],
 ['Частицы и магия','PARTICLE_FORGE.terproj'],
 ['Пространственное аудио','SOUND_SOURCE.terproj'],
 ['Кат-сцены','NESTED_STAGE.terproj'],
 ['Мультиплеер · LAN','LAN_POWER_STATION.terproj'],
 ['Первый аддон · команды','ADDON_MARKET.terproj']
];
function lessons(){
 const result=topics.map(([title,file])=>{
  const source=fs.readFileSync(path.resolve(__dirname,'../EXAMPLES',file),'utf8').replace(/\r\n/g,'\n');
  const project=file.endsWith('.ter')?{version:2,name:file,code:source,scripts:[],assets:[],controls:[]}:JSON.parse(source);
  if(!project.code?.trimStart().startsWith('#')||project.version!==2)throw Error('Check example '+file);
  if(file==='ADDON_MARKET.terproj'){
   project.code='# Сначала откройте «Аддоны» и проверьте разрешения двух пакетов.\n'+
    '# Разрешите оба пакета кнопкой «Включить / разрешить». Запустите пример и нажмите «Посчитать».\n'+
    '# Измените цену в Торговец.скидка и сравните итог.\n'+project.code;
  }
  return {title,file,project};
 });
 return JSON.stringify(result).replaceAll('<','\\u003c');
}
module.exports={lessons,topics};
