<script setup lang="ts">
import CountUp from '@/components/common/CountUp.vue'
import {computed,useId} from 'vue'
import {t} from '@/i18n'
const props=defineProps<{values:number[];labels:string[];colors:string[];active:number|null;selected:number|null}>()
const emit=defineEmits<{preview:[number|null];select:[number]}>()
const maskId='donut-'+useId()
const total=computed(()=>props.values.reduce((a,b)=>a+b,0))
const segments=computed(()=>{
 let offset=0
 return props.values.map((value,i)=>{const share=total.value?value/total.value*100:0;const segment={i,share,offset};offset+=share;return segment})
})
const activeValue=computed(()=>props.active===null?total.value:props.values[props.active])
</script>
<template>
<div v-data-reveal v-live-geometry class="relative isolate mx-auto my-2 aspect-square w-[min(248px,92%)]" role="group" :aria-label="t('donut.group')">
 <svg viewBox="0 0 220 220" class="block size-full overflow-visible" :aria-label="t('donut.svg')">
  <circle cx="110" cy="110" r="86" fill="none" stroke="var(--track)" stroke-width="23"/>
  <defs>
    <mask :id="maskId" maskUnits="userSpaceOnUse" x="0" y="0" width="220" height="220">
      <circle data-testid="donut-reveal" class="atlas-donut-reveal" cx="110" cy="110" r="86" pathLength="100" transform="rotate(-90 110 110)" fill="none" stroke="white" stroke-width="46" stroke-dasharray="100 100" stroke-dashoffset="0" />
    </mask>
  </defs>
  <g :mask="'url(#'+maskId+')'">
  <template v-for="s in segments" :key="s.i">
   <!-- Always rendered (a zero share is a zero-length dash): a refresh never adds or removes elements. -->
   <circle class="donut-segment" :class="{dimmed:active!==null&&active!==s.i,emphasized:active===s.i}" cx="110" cy="110" r="86" pathLength="100" transform="rotate(-90 110 110)" fill="none" :stroke="colors[s.i]" stroke-width="23" :stroke-dasharray="s.share+' '+(100-s.share)" :stroke-dashoffset="-s.offset" role="button" :tabindex="s.share>0?0:-1" :aria-hidden="s.share>0?undefined:true" :aria-label="t('count.partySeats',{party:labels[s.i],n:values[s.i]})" :aria-pressed="selected===s.i" @pointerenter="s.share>0&&$event.pointerType==='mouse'&&emit('preview',s.i)" @pointerleave="s.share>0&&$event.pointerType==='mouse'&&emit('preview',null)" @focus="s.share>0&&($event.currentTarget as Element).matches(':focus-visible')&&emit('preview',s.i)" @blur="s.share>0&&emit('preview',null)" @click="s.share>0&&emit('select',s.i)" @keydown.enter.prevent="emit('select',s.i)" @keydown.space.prevent="emit('select',s.i)"><title>{{t('donut.segment',{label:labels[s.i],n:values[s.i],pct:s.share.toFixed(1)})}}</title></circle>
  </template>
  </g>
 </svg>
 <div class="pointer-events-none absolute inset-[29%] flex min-w-0 flex-col items-center justify-center text-center leading-tight" data-testid="chart-selection" :class="{'series-active':active!==null}"><small class="text-[.7rem] text-muted-foreground">{{active===null?t('donut.total'):labels[active]}}</small><b class="text-[clamp(26px,3vw,38px)] tracking-tight"><CountUp :value="activeValue" :replay-key="selected" :identity-key="active" /></b><span class="text-xs text-muted-foreground"><template v-if="active===null">{{ t('unit.seat') }}</template><CountUp v-else :value="total?activeValue/total*100:0" :decimals="1" suffix="%" :identity-key="active" :entrance="false" /></span></div>
</div>
</template>
