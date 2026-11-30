import {watch,type ObjectDirective} from 'vue'
import {useDisplayStore} from '@/stores/display'
import {observeCounterVisibility} from './performance'
import {rankOffset} from './liveNumber'

type RankState={visible:boolean;animation?:Animation;dispose:()=>void}
const states=new WeakMap<HTMLElement,RankState>()
// The actual DOM order changes immediately. A short composited cue avoids FLIP layout reads.
export const liveRank:ObjectDirective<HTMLElement,number>={
 mounted(el){
  const settings=useDisplayStore()
  const state:RankState={visible:false,dispose:()=>{}}
  const unobserve=observeCounterVisibility(el,on=>{
   state.visible=on
   if(!on)state.animation?.cancel()
  })
  const stop=watch(()=>settings.effectiveMotion,on=>{if(!on)state.animation?.cancel()})
  state.dispose=()=>{unobserve();stop();state.animation?.cancel()}
  states.set(el,state)
 },
 updated(el,binding){
  const state=states.get(el)
  if(!state?.visible||typeof binding.oldValue!=='number'||binding.oldValue===binding.value)return
  const offset=rankOffset(binding.oldValue,binding.value,state.visible,useDisplayStore().effectiveMotion&&!document.hidden)
  if(!offset||typeof el.animate!=='function')return
  state.animation?.cancel()
  state.animation=el.animate([{transform:'translateY('+offset+'px)',opacity:.85},{transform:'translateY(0)',opacity:1}],{duration:220,easing:'ease-out'})
 },
 beforeUnmount(el){states.get(el)?.dispose();states.delete(el)}
}
