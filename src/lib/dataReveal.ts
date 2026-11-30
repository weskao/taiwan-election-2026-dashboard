import type {ObjectDirective} from 'vue'
import {observeDataMotion} from './motion'
import {nextRevealState,type RevealState} from './liveNumber'
const cleanup=new WeakMap<Element,()=>void>()
export const dataReveal:ObjectDirective<Element,(()=>void)|undefined>={
 mounted(el,binding){
  let state:RevealState=typeof IntersectionObserver==='undefined'?'settled':'waiting',notified=false
  const scope=observeDataMotion(el,motion=>{
   if(!motion.visible&&state==='entered')state='settled'
   state=nextRevealState(state,motion.enabled,false,motion.visible)
   // Persistent diagnostic records first actual entry, not a replay or a disabled settle.
   if(state==='entered')el.setAttribute('data-reveal-started','')
   el.setAttribute('data-reveal',state)
   if(state!=='waiting'&&!notified){notified=true;binding.value?.()}
  })
  cleanup.set(el,scope.dispose)
 },
 beforeUnmount(el){cleanup.get(el)?.();cleanup.delete(el)}
}
