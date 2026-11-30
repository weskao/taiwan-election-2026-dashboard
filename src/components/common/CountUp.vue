<script setup lang="ts">
import {computed,ref,watch,onMounted,onBeforeUnmount} from 'vue'
import {currentLocale} from '@/i18n'
import {animationFrames,observeCounterVisibility} from '@/lib/performance'
import {canAnimateUpdate,interpolateNumber} from '@/lib/liveNumber'
import {numberFormatter} from '@/domain/numberFormat'
import {useDisplayStore} from '@/stores/display'
const props=withDefaults(defineProps<{value:number;decimals?:number;suffix?:string;replayKey?:string|number|null;identityKey?:string|number|null;ready?:boolean;entrance?:boolean}>(),{suffix:'',ready:true,entrance:true})
const settings=useDisplayStore()
const display=ref(props.value)
const phase=ref<'waiting'|'running'|'settled'>('settled'),kind=ref<'entry'|'live'>('entry')
const element=ref<HTMLElement|null>(null)
let stopVisibility:(()=>void)|undefined,cancelFrame:(()=>void)|undefined
let visible=false
const digits=computed(()=>props.decimals??Math.min(4,String(props.value).split('.')[1]?.length??0))
const formatter=computed(()=>numberFormatter(currentLocale(),digits.value))
const format=(n:number)=>formatter.value.format(n)+props.suffix
const formatted=computed(()=>format(display.value))
const accessibleValue=computed(()=>format(props.value))
function settle(){cancelFrame?.();cancelFrame=undefined;display.value=props.value;phase.value='settled'}
function animate(from:number,target:number,duration:number){
 cancelFrame?.()
 kind.value=duration===420?'live':'entry';phase.value='running';display.value=from
 const start=performance.now()
 function step(t:number){
  if(!settings.effectiveMotion||!visible||document.hidden||t-start>=duration){settle();return}
  display.value=interpolateNumber(from,target,(t-start)/duration)
  cancelFrame=animationFrames.request(step)
 }
 cancelFrame=animationFrames.request(step)
}
function startWhenVisible(){
 settle()
 if(!element.value||typeof IntersectionObserver==='undefined'||!props.entrance||!props.ready||!settings.effectiveMotion||props.value===0||!Number.isFinite(props.value))return
 if(visible&&!document.hidden)animate(0,props.value,650)
 else phase.value='waiting'
}
onMounted(()=>{
 if(!element.value)return
 stopVisibility=observeCounterVisibility(element.value,on=>{
  visible=on
  if(!on&&(phase.value==='running'||document.hidden))settle()
  if(on&&phase.value==='waiting'){
   if(props.ready&&settings.effectiveMotion&&!document.hidden&&Number.isFinite(props.value)&&props.value!==0)animate(0,props.value,650)
   else settle()
  }
 })
 startWhenVisible()
})
watch([()=>props.value,()=>props.replayKey,()=>props.ready,()=>props.identityKey],([value,key,ready,identity],[oldValue,oldKey,oldReady,oldIdentity])=>{
 if(!ready){settle();return}
 if(key!==oldKey||!oldReady){if(!oldReady&&phase.value==='settled'&&visible&&!settings.effectiveMotion){settle();return}startWhenVisible();return}
 // Switching candidate, county or hover category is not a change in the same metric.
 if(identity!==oldIdentity){settle();return}
 if(phase.value==='waiting'){display.value=value;return}
 if(canAnimateUpdate(oldValue,value,visible,settings.effectiveMotion&&!document.hidden))animate(display.value,value,420)
 else if(value!==oldValue)settle()
})
watch(()=>settings.effectiveMotion,on=>{if(!on)settle()})
onBeforeUnmount(()=>{cancelFrame?.();stopVisibility?.()})
</script>
<template><span ref="element" class="count" role="img" :aria-label="accessibleValue" :data-value="value" :data-count-phase="phase" :data-count-kind="kind" aria-live="off"><span aria-hidden="true">{{ formatted }}</span></span></template>
