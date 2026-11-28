<script setup lang="ts">
import {computed} from 'vue'
import CountUp from '@/components/common/CountUp.vue'
const props=defineProps<{values:number[];labels:string[];colors:string[];active:number|null;selected:number|null}>()
const emit=defineEmits<{preview:[number|null];select:[number]}>()
const total=computed(()=>props.values.reduce((a,b)=>a+b,0))
const segments=computed(()=>{
 let offset=0
 return props.values.map((value,i)=>{const share=total.value?value/total.value*100:0;const segment={i,share,offset};offset+=share;return segment})
})
const activeValue=computed(()=>props.active===null?total.value:props.values[props.active])
</script>
<template>
<div class="relative isolate mx-auto my-2 aspect-square w-[min(232px,76%)]" role="group" aria-label="互動席次圓環圖">
 <svg viewBox="0 0 220 220" class="block size-full overflow-visible" aria-label="各分類席次比例">
  <circle cx="110" cy="110" r="86" fill="none" stroke="var(--track)" stroke-width="23"/>
  <template v-for="s in segments" :key="s.i">
   <!-- Always rendered (a zero share is a zero-length dash): a refresh never adds or removes elements. -->
   <circle class="donut-segment" :class="{dimmed:active!==null&&active!==s.i,emphasized:active===s.i}" cx="110" cy="110" r="86" pathLength="100" transform="rotate(-90 110 110)" fill="none" :stroke="colors[s.i]" stroke-width="23" :stroke-dasharray="s.share+' '+(100-s.share)" :stroke-dashoffset="-s.offset" role="button" :tabindex="s.share>0?0:-1" :aria-hidden="s.share>0?undefined:true" :aria-label="labels[s.i]+' '+values[s.i]+'席'" :aria-pressed="selected===s.i" @mouseenter="emit('preview',s.i)" @mouseleave="emit('preview',null)" @focus="emit('preview',s.i)" @blur="emit('preview',null)" @click="emit('select',s.i)" @keydown.enter.prevent="emit('select',s.i)" @keydown.space.prevent="emit('select',s.i)"><title>{{labels[s.i]}}：{{values[s.i]}}席（{{s.share.toFixed(1)}}%）</title></circle>
  </template>
 </svg>
 <div class="pointer-events-none absolute inset-[29%] flex min-w-0 flex-col items-center justify-center text-center leading-tight" data-testid="chart-selection"><small class="text-[.7rem] text-muted-foreground">{{active===null?'總席次':labels[active]}}</small><b class="text-[clamp(26px,3vw,38px)] tracking-tight"><CountUp :value="activeValue"/></b><span class="text-xs text-muted-foreground">{{active===null?'席':(total?activeValue/total*100:0).toFixed(1)+'%'}}</span></div>
</div>
</template>
