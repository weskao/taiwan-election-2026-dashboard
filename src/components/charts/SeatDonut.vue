<script setup lang="ts">
import CountUp from '@/components/common/CountUp.vue'
import {computed,useId} from 'vue'
import {t} from '@/i18n'
const props=defineProps<{values:number[];labels:string[];colors:string[];active:number|null;selected:number|null;loading?:boolean}>()
const emit=defineEmits<{preview:[number|null];select:[number]}>()
const maskId='donut-'+useId()
const ring={cx:110,cy:110,r:86,'stroke-width':23,fill:'none'}
const diameter=ring.cx*2
const ringRotation=`rotate(-90 ${ring.cx} ${ring.cy})`
const total=computed(()=>props.values.reduce((a,b)=>a+b,0))
const segments=computed(()=>{
 let offset=0
 return props.values.map((value,i)=>{const share=total.value?value/total.value*100:0;const segment={i,share,offset};offset+=share;return segment})
})
const activeValue=computed(()=>props.active===null?total.value:props.values[props.active])
</script>
<template>
<div v-data-reveal v-live-geometry :aria-busy="loading||undefined" class="relative isolate mx-auto my-2 aspect-square w-[min(248px,92%)]" role="group" :aria-label="t('donut.group')">
 <svg :viewBox="`0 0 ${diameter} ${diameter}`" class="block size-full overflow-visible" :aria-label="t('donut.svg')">
  <circle v-bind="ring" stroke="var(--track)" :class="{'atlas-svg-loading':loading}"/>
  <defs>
    <mask :id="maskId" maskUnits="userSpaceOnUse" x="0" y="0" :width="diameter" :height="diameter">
      <circle data-testid="donut-reveal" class="atlas-donut-reveal" v-bind="ring" pathLength="100" :transform="ringRotation" stroke="white" :stroke-width="ring['stroke-width']*2" stroke-dasharray="100 100" stroke-dashoffset="0" />
    </mask>
    <mask :id="maskId+'-loading'" maskUnits="userSpaceOnUse" x="0" y="0" :width="diameter" :height="diameter"><circle v-bind="ring" stroke="white"/></mask>
    <linearGradient :id="maskId+'-shine'"><stop offset="0%" stop-color="var(--muted-foreground)" stop-opacity="0"/><stop offset="50%" stop-color="var(--muted-foreground)" stop-opacity=".25"/><stop offset="100%" stop-color="var(--muted-foreground)" stop-opacity="0"/></linearGradient>
  </defs>
  <g v-if="loading" v-data-reveal class="atlas-svg-loading" :mask="'url(#'+maskId+'-loading)'"><rect class="atlas-svg-shimmer" :width="diameter" :height="diameter" :fill="'url(#'+maskId+'-shine)'"/></g>
  <g v-else :mask="'url(#'+maskId+')'">
  <template v-for="s in segments" :key="s.i">
   <!-- Always rendered (a zero share is a zero-length dash): a refresh never adds or removes elements. -->
   <circle class="donut-segment" :class="{dimmed:active!==null&&active!==s.i,emphasized:active===s.i}" v-bind="ring" pathLength="100" :transform="ringRotation" :stroke="colors[s.i]" :stroke-dasharray="s.share+' '+(100-s.share)" :stroke-dashoffset="-s.offset" role="button" :tabindex="s.share>0?0:-1" :aria-hidden="s.share>0?undefined:true" :aria-label="t('count.partySeats',{party:labels[s.i],n:values[s.i]})" :aria-pressed="selected===s.i" @pointerenter="s.share>0&&$event.pointerType==='mouse'&&emit('preview',s.i)" @pointerleave="$event.pointerType==='mouse'&&emit('preview',null)" @focus="s.share>0&&($event.currentTarget as Element).matches(':focus-visible')&&emit('preview',s.i)" @blur="s.share>0&&emit('preview',null)" @click="s.share>0&&emit('select',s.i)" @keydown.enter.prevent="emit('select',s.i)" @keydown.space.prevent="emit('select',s.i)"><title>{{t('donut.segment',{label:labels[s.i],n:values[s.i],pct:s.share.toFixed(1)})}}</title></circle>
  </template>
  </g>
 </svg>
 <div class="pointer-events-none absolute inset-[29%] flex min-w-0 flex-col items-center justify-center text-center leading-tight" data-testid="chart-selection" :class="{'series-active':active!==null}"><small class="text-[.7rem] text-muted-foreground">{{active===null?t('donut.total'):labels[active]}}</small><b class="text-[clamp(26px,3vw,38px)] tracking-tight"><CountUp :loading="loading&&active!==null" :value="activeValue" :replay-key="selected" :identity-key="active" /></b><span class="text-xs text-muted-foreground"><template v-if="active===null">{{ t('unit.seat') }}</template><CountUp v-else :loading="loading" :value="total?activeValue/total*100:0" :decimals="1" suffix="%" :identity-key="active" :entrance="false" /></span></div>
</div>
</template>
