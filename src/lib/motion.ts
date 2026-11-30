import type {ObjectDirective} from 'vue'
import {useDisplayStore} from '@/stores/display'
import {observeCounterVisibility} from './performance'
import {createMotionScope,type MotionState} from './motionPolicy'

export function observeDataMotion(el:Element,onChange:(state:MotionState)=>void){
 return createMotionScope(useDisplayStore().motionPolicy,change=>observeCounterVisibility(el,change),onChange)
}
type Effect={frames:Keyframe[];duration:number}
type EffectState={scope:ReturnType<typeof observeDataMotion>;animation?:Animation}
export function createMotionEffect<T>(select:(value:T,previous:T)=>Effect|undefined,sameScope?:(value:T,previous:T)=>boolean):ObjectDirective<Element,T>{
 const states=new WeakMap<Element,EffectState>()
 return {
  mounted(el){
   const scope=observeDataMotion(el,state=>{if(!state.allowed)states.get(el)?.animation?.cancel()})
   states.set(el,{scope})
  },
  updated(el,{value,oldValue}){
   const state=states.get(el)
   if(!state||oldValue==null)return
   if(sameScope&&!sameScope(value,oldValue)){state.animation?.cancel();return}
   if(!state.scope.allowed||typeof el.animate!=='function')return
   const effect=select(value,oldValue)
   if(!effect)return
   state.animation?.cancel()
   state.animation=el.animate(effect.frames,{duration:effect.duration,easing:'ease-out'})
  },
  beforeUnmount(el){const state=states.get(el);state?.scope.dispose();state?.animation?.cancel();states.delete(el)}
 }
}

// Retired ranked rows must leave the DOM synchronously (no stale names or duplicate accessible badges).
export function finishRosterLeave(_el:Element,done:()=>void){done()}
