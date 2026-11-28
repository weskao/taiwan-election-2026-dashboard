<script setup lang="ts">
import {ref,watch,onUnmounted} from 'vue'
const props=withDefaults(defineProps<{value:number;decimals?:number}>(),{decimals:0})
const display=ref(0)
let frame=0
watch(()=>props.value,(to)=>{
 cancelAnimationFrame(frame)
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){display.value=to;return}
 const from=display.value,start=performance.now()
 function step(t:number){const p=Math.min(1,Math.max(0,(t-start)/850));display.value=p===1?to:from+(to-from)*(1-Math.pow(1-p,3));if(p<1)frame=requestAnimationFrame(step)}
 frame=requestAnimationFrame(step)
},{immediate:true})
onUnmounted(()=>cancelAnimationFrame(frame))
</script>
<template><span class="count" :aria-label="String(value)">{{display.toLocaleString('zh-TW',{minimumFractionDigits:decimals,maximumFractionDigits:decimals})}}</span></template>
