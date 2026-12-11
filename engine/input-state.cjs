'use strict';
// Held state is a union of independent physical sources. Frame edges are not consumed
// by an individual script handler. A focus reset deliberately drops transient edges.
class InputState{
 constructor(normalize=String){this.normalize=normalize;this.keys=new Set();this.pressed=new Set();this.released=new Set();this.sources=new Map();this.epoch=0}
 hold(name,source,down){
  const key=this.normalize(name);if(typeof key!=='string'||!key||typeof source!=='string'||!source)throw Error('Недопустимый источник ввода');
  let s=this.sources.get(key);
  if(down){if(!s)this.sources.set(key,s=new Set());if(s.has(source))return false;const first=s.size===0;s.add(source);if(first){this.keys.add(key);this.pressed.add(key)}return first}
  if(!s?.delete(source))return false;if(s.size)return false;this.sources.delete(key);this.keys.delete(key);this.released.add(key);return true
 }
 pulse(name){const key=this.normalize(name);if(typeof key!=='string'||!key)throw Error('Недопустимая клавиша');this.pressed.add(key)}
 releaseSource(source){let n=0;for(const [key,s] of [...this.sources])if(s.has(source)&&this.hold(key,source,false))n++;return n}
 releasePrefix(prefix){let n=0;for(const [key,s] of [...this.sources])for(const source of [...s])if(source.startsWith(prefix)&&this.hold(key,source,false))n++;return n}
 frameEnd(){this.pressed.clear();this.released.clear()}
 reset(){this.epoch++;this.sources.clear();this.keys.clear();this.frameEnd()}
}
module.exports={InputState};
