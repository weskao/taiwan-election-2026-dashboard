import {watch,type ObjectDirective} from 'vue'
import {useDisplayStore} from '@/stores/display'
import {observeCounterVisibility} from './performance'
import {shouldCue} from './liveNumber'

type Cue={scope?:string|number;revision?:number;value:unknown;kind?:'map'|'status'|'trend'|'roster'|'badge'}
type State={visible:boolean;animation?:Animation;dispose:()=>void}
const states=new WeakMap<Element,State>()
export const liveCue:ObjectDirective<Element,Cue>={
 mounted(el){
  const settings=useDisplayStore()
  const state:State={visible:false,dispose:()=>{}}
  const stopVisibility=observeCounterVisibility(el,on=>{state.visible=on;if(!on)state.animation?.cancel()})
  const stop=watch(()=>settings.effectiveMotion,on=>{if(!on)state.animation?.cancel()})
  state.dispose=()=>{stopVisibility();stop();state.animation?.cancel()}
  states.set(el,state)
 },
 updated(el,{value,oldValue}){
  const state=states.get(el)
  if(state&&oldValue&&value.scope!==oldValue.scope)state.animation?.cancel()
  if(!state||!oldValue||(value.revision!==undefined&&value.revision===oldValue.revision)||!shouldCue(value.scope,oldValue.scope,value.value,oldValue.value,state.visible,useDisplayStore().effectiveMotion&&!document.hidden)||typeof el.animate!=='function')return
  state.animation?.cancel()
  const kind=value.kind
  const frames=kind==='map'?[{opacity:.55},{opacity:1}]:kind==='trend'?[{opacity:.35},{opacity:1}]:kind==='badge'?[{opacity:.45,transform:'scale(.96)'},{opacity:1,transform:'scale(1)'}]:[{backgroundColor:'rgba(240,204,131,.15)'},{backgroundColor:'rgba(240,204,131,0)'}]
  state.animation=el.animate(frames,{duration:kind==='map'?250:kind==='badge'?350:kind==='trend'?300:420,easing:'ease-out'})
 },
 beforeUnmount(el){states.get(el)?.dispose();states.delete(el)}
}
const geometryCleanup=new WeakMap<Element,()=>void>()
export const liveGeometry:ObjectDirective<Element>={
 mounted(el){geometryCleanup.set(el,observeCounterVisibility(el,on=>{if(on)el.setAttribute('data-live-visible','');else el.removeAttribute('data-live-visible')}))},
 beforeUnmount(el){geometryCleanup.get(el)?.();geometryCleanup.delete(el)}
}
