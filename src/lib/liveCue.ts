import type {ObjectDirective} from 'vue'
import {createMotionEffect,observeDataMotion} from './motion'
type Cue={scope?:string|number;revision?:number;value:unknown;kind?:'map'|'status'|'trend'|'roster'|'badge'}
const highlight={frames:[{backgroundColor:'rgba(240,204,131,.15)'},{backgroundColor:'rgba(240,204,131,0)'}],duration:420}
const effects={
 map:{frames:[{filter:'brightness(1.18)'},{filter:'none'}],duration:250},
 trend:{frames:[{opacity:.35},{opacity:1}],duration:300},
 badge:{frames:[{opacity:.45,transform:'scale(.96)'},{opacity:1,transform:'scale(1)'}],duration:350},
 roster:highlight,status:highlight
}
export const liveCue=createMotionEffect<Cue>((value,previous)=>{
 if(Object.is(value.value,previous.value)||(value.revision!==undefined&&value.revision===previous.revision))return
 return effects[value.kind??'roster']
},(value,previous)=>Object.is(value.scope,previous.scope))
const geometryCleanup=new WeakMap<Element,()=>void>()
export const liveGeometry:ObjectDirective<Element>={
 mounted(el){const scope=observeDataMotion(el,state=>el.toggleAttribute('data-live-visible',state.allowed));geometryCleanup.set(el,scope.dispose)},
 beforeUnmount(el){geometryCleanup.get(el)?.();geometryCleanup.delete(el)}
}
