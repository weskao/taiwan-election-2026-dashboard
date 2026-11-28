<script setup lang="ts">
import {computed,ref,watch,onMounted,onBeforeUnmount} from 'vue'
import {currentLocale} from '@/i18n'
import {useDisplayStore} from '@/stores/display'
const props=withDefaults(defineProps<{value:number;decimals?:number;suffix?:string;replayKey?:string|number|null}>(),{suffix:''})
const settings=useDisplayStore()
const display=ref(settings.effectiveMotion?0:props.value)
const digits=computed(()=>props.decimals??Math.min(4,String(props.value).split('.')[1]?.length??0))
const format=(n:number)=>n.toLocaleString(currentLocale(),{minimumFractionDigits:digits.value,maximumFractionDigits:digits.value})+props.suffix
let frame=0
function settle(){cancelAnimationFrame(frame);frame=0;display.value=props.value}
function play(){
 cancelAnimationFrame(frame)
 if(!settings.effectiveMotion||props.value===0||!Number.isFinite(props.value)){settle();return}
 display.value=0
 const target=props.value,start=performance.now()
 function step(t:number){
  const progress=Math.max(0,Math.min(1,(t-start)/650))
  display.value=progress===1?target:target*(1-Math.pow(1-progress,3))
  frame=progress<1?requestAnimationFrame(step):0
 }
 frame=requestAnimationFrame(step)
}
onMounted(play)
watch([()=>props.value,()=>props.replayKey],([,key],[,oldKey])=>key!==oldKey?play():settle())
watch(()=>settings.effectiveMotion,on=>on?play():settle())
onBeforeUnmount(()=>cancelAnimationFrame(frame))
</script>
<template><span class="count" :aria-label="format(value)" :data-value="value">{{ format(display) }}</span></template>
