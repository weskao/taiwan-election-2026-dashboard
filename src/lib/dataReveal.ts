import type {ObjectDirective} from 'vue'
import {onFirstEntry} from './performance'
const cleanup=new WeakMap<Element,()=>void>()
export const dataReveal:ObjectDirective<Element>={
 mounted(el){
  if(typeof IntersectionObserver==='undefined')return
  el.setAttribute('data-reveal','waiting')
  cleanup.set(el,onFirstEntry(el,()=>el.setAttribute('data-reveal','entered')))
 },
 beforeUnmount(el){cleanup.get(el)?.();cleanup.delete(el)}
}
