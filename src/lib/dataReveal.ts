import {watch,type ObjectDirective} from 'vue'
import {onFirstEntry} from './performance'
import {useDisplayStore} from '@/stores/display'
const cleanup=new WeakMap<Element,()=>void>()
export const dataReveal:ObjectDirective<Element,(()=>void)|undefined>={
 mounted(el,binding){
  const settings=useDisplayStore()
  el.setAttribute('data-reveal',settings.effectiveMotion&&!document.hidden?'waiting':'settled')
  const settle=()=>el.setAttribute('data-reveal','settled')
  const stop=watch(()=>settings.effectiveMotion,on=>{if(!on)settle()})
  const unobserve=onFirstEntry(el,()=>{
   if(el.getAttribute('data-reveal')==='waiting'&&settings.effectiveMotion&&!document.hidden)el.setAttribute('data-reveal','entered')
   else settle()
   binding.value?.()
  })
  cleanup.set(el,()=>{stop();unobserve()})
 },
 beforeUnmount(el){cleanup.get(el)?.();cleanup.delete(el)}
}
