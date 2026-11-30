<script setup lang="ts">
import {computed,ref,watch,onMounted,onBeforeUnmount} from 'vue'
import {currentLocale} from '@/i18n'
import {animationFrames} from '@/lib/performance'
import {observeDataMotion} from '@/lib/motion'
import {canAnimateUpdate,interpolateNumber} from '@/lib/liveNumber'
import {numberFormatter} from '@/domain/numberFormat'
const props=withDefaults(defineProps<{value:number;decimals?:number;suffix?:string;replayKey?:string|number|null;identityKey?:string|number|null;ready?:boolean;entrance?:boolean}>(),{suffix:'',ready:true,entrance:true})
const display=ref(props.value)
const phase=ref<'waiting'|'running'|'settled'>('settled'),kind=ref<'entry'|'live'>('entry')
const element=ref<HTMLElement|null>(null)
let scope:ReturnType<typeof observeDataMotion>|undefined,cancelFrame:(()=>void)|undefined
const digits=computed(()=>props.decimals??Math.min(4,String(props.value).split('.')[1]?.length??0))
const formatter=computed(()=>numberFormatter(currentLocale(),digits.value))
const format=(n:number)=>formatter.value.format(n)+props.suffix
const formatted=computed(()=>format(display.value))
const accessibleValue=computed(()=>format(props.value))
function settle(){cancelFrame?.();cancelFrame=undefined;display.value=props.value;phase.value='settled'}
function animate(from:number,target:number,duration:number){
 cancelFrame?.()
 kind.value=duration===420?'live':'entry';phase.value='running';display.value=from
 let start:number|undefined
 function step(t:number){
  start??=t
  if(!scope?.allowed||t-start>=duration){settle();return}
  display.value=interpolateNumber(from,target,(t-start)/duration)
  cancelFrame=animationFrames.request(step)
 }
 cancelFrame=animationFrames.request(step)
}
function startWhenVisible(){
 settle()
 if(!element.value||typeof IntersectionObserver==='undefined'||!props.entrance||!props.ready||!scope?.enabled||props.value===0||!Number.isFinite(props.value))return
 if(scope.allowed)animate(0,props.value,650)
 else phase.value='waiting'
}
onMounted(()=>{
 if(!element.value)return
 scope=observeDataMotion(element.value,motion=>{
  if(!motion.enabled||(!motion.allowed&&phase.value==='running'))settle()
  if(motion.allowed&&phase.value==='waiting'){
   if(props.ready&&Number.isFinite(props.value)&&props.value!==0)animate(0,props.value,650)
   else settle()
  }
 })
 startWhenVisible()
})
watch([()=>props.value,()=>props.replayKey,()=>props.ready,()=>props.identityKey],([value,key,ready,identity],[oldValue,oldKey,oldReady,oldIdentity])=>{
 if(!ready){settle();return}
 if(key!==oldKey||!oldReady){startWhenVisible();return}
 // Switching candidate, county or hover category is not a change in the same metric.
 if(identity!==oldIdentity){settle();return}
 if(phase.value==='waiting'){display.value=value;return}
 if(canAnimateUpdate(oldValue,value,scope?.visible??false,scope?.enabled??false))animate(display.value,value,420)
 else if(value!==oldValue)settle()
})
onBeforeUnmount(()=>{cancelFrame?.();scope?.dispose()})
</script>
<template><span ref="element" class="count" :aria-label="accessibleValue" :data-value="value" :data-count-phase="phase" :data-count-kind="kind" aria-live="off">{{ formatted }}</span></template>
