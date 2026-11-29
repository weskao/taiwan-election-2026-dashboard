<script setup lang="ts">
import {computed,ref,watch,onMounted,onBeforeUnmount} from 'vue'
import {currentLocale} from '@/i18n'
import {animationFrames,onFirstEntry} from '@/lib/performance'
import {numberFormatter} from '@/domain/numberFormat'
import {useDisplayStore} from '@/stores/display'
const props=withDefaults(defineProps<{value:number;decimals?:number;suffix?:string;replayKey?:string|number|null;ready?:boolean}>(),{suffix:'',ready:true})
const settings=useDisplayStore()
const display=ref(settings.effectiveMotion?0:props.value)
const element=ref<HTMLElement|null>(null)
let entered=false,stopEntry:(()=>void)|undefined
const digits=computed(()=>props.decimals??Math.min(4,String(props.value).split('.')[1]?.length??0))
const formatter=computed(()=>numberFormatter(currentLocale(),digits.value))
const format=(n:number)=>formatter.value.format(n)+props.suffix
const formatted=computed(()=>format(display.value))
const accessibleValue=computed(()=>format(props.value))
let cancelFrame:(()=>void)|undefined
function settle(updated=false){cancelFrame?.();cancelFrame=undefined;display.value=(updated||!settings.effectiveMotion||(props.ready&&entered))?props.value:0}
function play(){
 cancelFrame?.()
 if(!entered||!props.ready||!settings.effectiveMotion||props.value===0||!Number.isFinite(props.value)){settle();return}
 display.value=0
 const target=props.value,start=performance.now()
 function step(t:number){
  const progress=Math.max(0,Math.min(1,(t-start)/650))
  display.value=progress===1?target:target*(1-Math.pow(1-progress,3))
  cancelFrame=progress<1?animationFrames.request(step):undefined
 }
 cancelFrame=animationFrames.request(step)
}
onMounted(()=>{
 if(!element.value||typeof IntersectionObserver==='undefined'){entered=true;settle();return}
 stopEntry=onFirstEntry(element.value,()=>{entered=true;play()})
})
watch([()=>props.value,()=>props.replayKey,()=>props.ready],([value,key,ready],[oldValue,oldKey,oldReady])=>ready&&(!oldReady||key!==oldKey)?play():settle(value!==oldValue))
watch(()=>settings.effectiveMotion,on=>on?play():settle())
onBeforeUnmount(()=>{cancelFrame?.();stopEntry?.()})
</script>
<template><span ref="element" class="count" :aria-label="accessibleValue" :data-value="value">{{ formatted }}</span></template>
