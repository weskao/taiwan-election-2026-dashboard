<script lang="ts">
// Module-level, so it is once per page load, not per instance: components mounted in the first paint count up,
// and the flag closes as soon as that animation (or any later value change) finishes. Route/tab-switch mounts
// after that render final values immediately.
// shortcut: a tab switch while the first animation is still running would replay it; fine for an 850 ms window.
let intro=true
</script>
<script setup lang="ts">
import {ref,watch,onMounted,onUnmounted} from 'vue'
const props=withDefaults(defineProps<{value:number;decimals?:number}>(),{decimals:0})
const animate=intro&&!matchMedia('(prefers-reduced-motion: reduce)').matches
const display=ref(animate?0:props.value)
let frame=0
onMounted(()=>{
 if(!animate)return
 const to=props.value,start=performance.now()
 function step(t:number){const p=Math.min(1,Math.max(0,(t-start)/850));display.value=p===1?to:to*(1-Math.pow(1-p,3));if(p<1)frame=requestAnimationFrame(step);else intro=false}
 frame=requestAnimationFrame(step)
})
// Any later change (refresh, mode switch) swaps in place: no tween.
watch(()=>props.value,to=>{cancelAnimationFrame(frame);display.value=to;intro=false})
onUnmounted(()=>cancelAnimationFrame(frame))
</script>
<template><span class="count" :aria-label="String(value)">{{display.toLocaleString('zh-TW',{minimumFractionDigits:decimals,maximumFractionDigits:decimals})}}</span></template>
