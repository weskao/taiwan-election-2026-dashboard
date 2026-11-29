<script setup lang="ts">
import {computed,ref,watch,onMounted,onBeforeUnmount} from 'vue'
import {currentLocale} from '@/i18n'
import {animationFrames,onFirstEntry} from '@/lib/performance'
import {numberFormatter} from '@/domain/numberFormat'
import {useDisplayStore} from '@/stores/display'
const props=withDefaults(defineProps<{value:number;decimals?:number;suffix?:string;replayKey?:string|number|null;ready?:boolean}>(),{suffix:'',ready:true})
const settings=useDisplayStore()
const display=ref(props.value)
const phase=ref<'waiting'|'running'|'settled'>('settled')
const element=ref<HTMLElement|null>(null)
let stopEntry:(()=>void)|undefined,cancelFrame:(()=>void)|undefined
const digits=computed(()=>props.decimals??Math.min(4,String(props.value).split('.')[1]?.length??0))
const formatter=computed(()=>numberFormatter(currentLocale(),digits.value))
const format=(n:number)=>formatter.value.format(n)+props.suffix
const formatted=computed(()=>format(display.value))
const accessibleValue=computed(()=>format(props.value))
function settle(){cancelFrame?.();cancelFrame=undefined;display.value=props.value;phase.value='settled'}
function stop(){stopEntry?.();stopEntry=undefined;settle()}
function startWhenVisible(){
 stop()
 if(!element.value||typeof IntersectionObserver==='undefined'||!props.ready||!settings.effectiveMotion||props.value===0||!Number.isFinite(props.value))return
 // A waiting visual always carries its actual value. Only a real viewport entry starts a count-up.
 phase.value='waiting'
 stopEntry=onFirstEntry(element.value,()=>{
  stopEntry=undefined
  if(!props.ready||!settings.effectiveMotion||!Number.isFinite(props.value)||props.value===0){settle();return}
  phase.value='running';display.value=0
  const target=props.value,start=performance.now()
  function step(t:number){
   const progress=Math.max(0,Math.min(1,(t-start)/650))
   if(progress===1){settle();return}
   display.value=target*(1-Math.pow(1-progress,3))
   cancelFrame=animationFrames.request(step)
  }
  cancelFrame=animationFrames.request(step)
 })
}
onMounted(startWhenVisible)
watch([()=>props.value,()=>props.replayKey,()=>props.ready],([,key,ready],[,oldKey,oldReady])=>{
 if(!ready){stop();return}
 if(!oldReady||key!==oldKey){startWhenVisible();return}
 // A background update never starts a new animation, even if the number has not entered the viewport.
 if(phase.value==='waiting')display.value=props.value
 else settle()
})
watch(()=>settings.effectiveMotion,on=>on?startWhenVisible():stop())
onBeforeUnmount(()=>{cancelFrame?.();stopEntry?.()})
</script>
<template><span ref="element" class="count" :aria-label="accessibleValue" :data-value="value" :data-count-phase="phase">{{ formatted }}</span></template>
