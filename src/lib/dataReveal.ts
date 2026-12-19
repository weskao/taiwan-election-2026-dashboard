import type {ObjectDirective} from 'vue'
import {observeDataMotion} from './motion'
import {nextRevealState,type RevealState} from './liveNumber'
function observeReveal(el:Element,notify?:()=>void){
  let state:RevealState=typeof IntersectionObserver==='undefined'?'settled':'waiting',notified=false
  const scope=observeDataMotion(el,motion=>{
   if(!motion.visible&&state==='entered')state='settled'
   state=nextRevealState(state,motion.enabled,false,motion.visible)
   // Persistent diagnostic records first actual entry, not a replay or a disabled settle.
   if(state==='entered')el.setAttribute('data-reveal-started','')
   el.setAttribute('data-reveal',state)
   if(state!=='waiting'&&!notified){notified=true;notify?.()}
  })
  return scope.dispose
}
const cleanup=new WeakMap<Element,()=>void>()
function stop(el:Element){cleanup.get(el)?.();cleanup.delete(el)}
export const dataReveal:ObjectDirective<Element,(()=>void)|false|undefined>={
 mounted(el,{value}){
  if(value===false)el.setAttribute('data-reveal','settled')
  else cleanup.set(el,observeReveal(el,value))
 },
 updated(el,{value,oldValue}){
  if(value===false&&oldValue!==false){stop(el);el.setAttribute('data-reveal','settled')}
 },
 beforeUnmount:stop
}
const loadingCleanup=new WeakMap<Element,()=>void>()
function stopLoading(el:Element){loadingCleanup.get(el)?.();loadingCleanup.delete(el)}
function updateLoading(el:Element,pending:boolean){
 if(pending){if(!loadingCleanup.has(el))loadingCleanup.set(el,observeReveal(el))}
 else{stopLoading(el);el.removeAttribute('data-reveal')}
}
// Active only for genuinely pending regions; ready rows create no additional observer.
export const loadingReveal:ObjectDirective<Element,boolean>={
 mounted(el,{value}){updateLoading(el,value)},
 updated(el,{value,oldValue}){if(value!==oldValue)updateLoading(el,value)},
 beforeUnmount:stopLoading
}
