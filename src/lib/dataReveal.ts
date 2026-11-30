import {watch,type ObjectDirective} from 'vue'
import {observeCounterVisibility} from './performance'
import {useDisplayStore} from '@/stores/display'
import {nextRevealState,type RevealState} from './liveNumber'
const cleanup=new WeakMap<Element,()=>void>()
export const dataReveal:ObjectDirective<Element,(()=>void)|undefined>={
 mounted(el,binding){
  const settings=useDisplayStore()
  let state:RevealState='waiting',notified=false
  const apply=(entered=false)=>{
   state=nextRevealState(state,settings.effectiveMotion,document.hidden,entered)
   el.setAttribute('data-reveal',state)
   if(state!=='waiting'&&!notified){notified=true;binding.value?.()}
  }
  apply()
  const stop=watch(()=>settings.effectiveMotion,()=>apply())
  const unobserve=observeCounterVisibility(el,visible=>{if(!visible&&state==='entered')state='settled';apply(visible)})
  // Unsupported observers show final values without replay.
  if(typeof IntersectionObserver==='undefined'){state='settled';apply()}
  cleanup.set(el,()=>{stop();unobserve()})
 },
 beforeUnmount(el){cleanup.get(el)?.();cleanup.delete(el)}
}
