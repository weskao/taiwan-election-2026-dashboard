<script setup lang="ts">
import CountUp from '@/components/common/CountUp.vue'
import {t} from '@/i18n'
import {computed,ref} from 'vue'
import {Button} from '@/components/ui/button'
import {Card} from '@/components/ui/card'
import {Skeleton} from '@/components/ui/skeleton'
import {loadingState} from '@/lib/loadingPolicy'
import {useElectionStore} from '@/stores/election'
import {PARTY_COLORS} from '@/domain/parties'
import {dateTimeOf} from '@/domain/format'
// Only plots complete official collection rounds; nothing is back-filled.
const props=defineProps<{title:string;description:string;history:{t:number;v:number[]}[];labels:string[];total:number}>()
// Track the selected timestamp rather than the array index: new rounds and the 120-point cap must not reset inspection.
const trendWidth=620,trendHeight=240
const trendViewBox=`0 0 ${trendWidth} ${trendHeight}`
const trendAspect=`${trendWidth} / ${trendHeight}`
const store=useElectionStore()
const pending=computed(()=>loadingState({hasData:props.history.length>0,pending:store.busy})==='loading')
const selectedAt=ref<number|null>(null)
const index=computed(()=>{
 const a=props.history
 if(selectedAt.value===null)return a.length-1
 const next=a.findIndex(p=>p.t>=selectedAt.value!)
 return next<0?a.length-1:next
})
const point=computed(()=>props.history[index.value])
function selectIndex(i:number){selectedAt.value=props.history[i]?.t??null}
function inspect(e:MouseEvent){
 const matrix=(e.currentTarget as SVGSVGElement).getScreenCTM()
 if(!matrix||!props.history.length)return
 const px=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse()).x
 let nearest=0
 for(let i=1;i<props.history.length;i++)if(Math.abs(x(props.history[i].t)-px)<Math.abs(x(props.history[nearest].t)-px))nearest=i
 selectIndex(nearest)
}
let draggingPointer:number|null=null
function startInspect(e:PointerEvent){
 if(!e.isPrimary||e.button!==0)return
 draggingPointer=e.pointerId
 ;(e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId)
 inspect(e)
}
function moveInspect(e:PointerEvent){if(draggingPointer===e.pointerId)inspect(e)}
function stopInspect(e:PointerEvent){if(draggingPointer===e.pointerId)draggingPointer=null}
function x(t:number){const a=props.history,t0=a[0]?.t??0,dt=(a.at(-1)?.t??0)-t0||1;return 42+540*(t-t0)/dt}
function y(n:number){return 205-175*n/(props.total||1)}
// Inspection changes only the cursor; reuse the SVG series until the underlying data changes.
const lines=computed(()=>props.labels.map((_,i)=>props.history.slice(0,-1).map(p=>[x(p.t),y(p.v[i])].join(',')).join(' ')))
</script>

<template>
  <Card class="atlas-statistics min-w-0 gap-3 p-4 md:p-5">
    <h2 class="font-semibold">{{ title }}</h2>
    <p class="text-sm text-muted-foreground">{{ description }}</p>
    <template v-if="history.length>=2&&point">
      <svg v-data-reveal data-testid="trend" class="atlas-trend-chart w-full" :viewBox="trendViewBox" role="img" @pointerdown="startInspect" @pointermove="moveInspect" @pointerup="stopInspect" @pointercancel="stopInspect" @lostpointercapture="stopInspect" :aria-label="t('trend.aria',{title})">
        <g v-for="n in [0,25,50,75,100]" :key="n">
          <line x1="42" x2="582" :y1="205-175*n/100" :y2="205-175*n/100" stroke="var(--chart-grid)" stroke-dasharray="2 5"/>
          <text x="3" :y="209-175*n/100" fill="var(--muted-foreground)" font-size="10">{{ Math.round(total*n/100) }}</text>
        </g>
        <g class="atlas-trend-reveal" data-testid="trend-reveal">
        <polyline v-for="(n,i) in labels" :key="i" :points="lines[i]" :stroke="PARTY_COLORS[i]" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><title>{{ n }}</title></polyline>
          <g v-live-cue="{scope:'latest-segment',value:history[history.length-1].t,kind:'trend'}">
            <line v-for="(n,i) in labels" :key="i" :x1="x(history[history.length-2].t)" :y1="y(history[history.length-2].v[i])" :x2="x(history[history.length-1].t)" :y2="y(history[history.length-1].v[i])" :stroke="PARTY_COLORS[i]" stroke-width="3" stroke-linecap="round"/>
          </g>
        </g>
        <g :class="{'trend-inspecting':selectedAt!==null}" class="trend-marker" v-live-cue="{scope:selectedAt===null?'latest':String(selectedAt),value:point.t,kind:'trend'}" aria-hidden="true">
          <line :x1="x(point.t)" :x2="x(point.t)" y1="30" y2="205" stroke="var(--primary)" stroke-dasharray="4 4" />
          <circle v-for="(n,i) in point.v" :key="i" :cx="x(point.t)" :cy="y(n)" r="4.5" :fill="PARTY_COLORS[i]" stroke="var(--background)" stroke-width="1.5"/>
        </g>
        <text x="42" y="229" fill="var(--muted-foreground)" font-size="10">{{ dateTimeOf(history[0].t) }}</text>
        <text x="582" y="229" text-anchor="end" fill="var(--muted-foreground)" font-size="10">{{ dateTimeOf(history[history.length-1].t) }}</text>
      </svg>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <label for="trend-time" class="text-sm">{{ t('trend.viewLog') }} <strong class="tabular-nums">{{ dateTimeOf(point.t) }}</strong></label>
        <Button variant="outline" class="h-11" :disabled="selectedAt===null" @click="selectedAt=null">{{ t('trend.latest') }}</Button>
      </div>
      <input id="trend-time" type="range" min="0" :max="history.length-1" :value="index" :aria-valuetext="dateTimeOf(point.t)" class="h-11 w-full accent-primary" @input="selectIndex(Number(($event.target as HTMLInputElement).value))">
      <small class="text-xs text-muted-foreground">{{ t(selectedAt===null?'trend.following':'trend.inspecting') }}</small>
      <div class="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <span v-for="(n,i) in point.v" :key="i" class="flex items-center gap-1.5"><i class="size-2.5 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" />{{ labels[i] }} <b class="tabular-nums"><CountUp :value="n" :identity-key="selectedAt" /></b></span>
      </div>
    </template>
    <div v-else-if="pending" :aria-busy="true" class="grid gap-2"><Skeleton class="w-full" :style="{aspectRatio:trendAspect}" /><small role="status" class="text-xs text-muted-foreground">{{ t('map.status.loading') }}</small></div>
    <p v-else data-testid="trend-empty" class="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">{{ t('trend.empty',{n:history.length}) }}</p>
  </Card>
</template>
