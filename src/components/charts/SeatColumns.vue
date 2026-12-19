<script setup lang="ts">
import {finishRosterLeave} from '@/lib/motion'
import {countyLabel} from '@/domain/localizedElection'
import CountUp from '@/components/common/CountUp.vue'
import {computed,nextTick,ref} from 'vue'
import {Check,ChartColumnIncreasing,X} from '@lucide/vue'
import {Card} from '@/components/ui/card'
import {PARTY_COLORS,partyName,partyShort} from '@/domain/parties'
import {t} from '@/i18n'
import {fmt,pct} from '@/domain/format'
import {reveal} from '@/lib/reveal'
import {nextColumnScale} from '@/lib/liveNumber'

const props=defineProps<{values:number[];total:number;counties:string[];countySeats:number[][];loading?:boolean}>()
const plot=ref<HTMLDivElement|null>(null),detail=ref<HTMLElement|null>(null)
const entered=ref(false),selected=ref<number|null>(null),hover=ref<number|null>(null)
const active=computed(()=>hover.value??selected.value)
const max=computed<number>(previous=>nextColumnScale(props.values,previous))
const ticks=computed(()=>[1,.75,.5,.25,0].map(f=>fmt(max.value*f)))
const confirmed=computed(()=>props.values.slice(0,4).reduce((a,b)=>a+b,0))
const activeSeats=computed(()=>active.value===null?confirmed.value:props.values[active.value]??0)
const breakdown=computed(()=>{
 const i=active.value
 const rows=i===null?props.values.map((n,j)=>({name:partyName(j),n,color:PARTY_COLORS[j]})):
 props.countySeats.map((seats,j)=>({name:countyLabel(props.counties[j]),n:seats[i]??0,color:PARTY_COLORS[i]}))
 return rows.filter(r=>r.n>0).sort((a,b)=>b.n-a.n).slice(0,3)
})
const markEntered=()=>{entered.value=true}

function preview(e:PointerEvent,i:number|null){if(e.pointerType==='mouse')hover.value=i}
function focus(e:FocusEvent,i:number){if((e.currentTarget as Element).matches(':focus-visible'))hover.value=i}
async function select(i:number|null){
 selected.value=i===selected.value?null:i;hover.value=null
 if(selected.value!==null){await nextTick();reveal(detail.value,false)}
}
</script>

<template>
  <Card v-loading-reveal="!!loading" :class="{'atlas-loading-group':loading}" :aria-busy="loading||undefined" data-testid="seat-columns" class="atlas-statistics atlas-seat-columns min-w-0 gap-4 p-4 md:p-5">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0">
        <h2 class="flex items-center gap-2 font-semibold"><ChartColumnIncreasing class="size-4 shrink-0 text-primary" aria-hidden="true" />{{ t('columns.title') }}</h2>
        <p class="mt-1 text-xs leading-relaxed text-muted-foreground">{{ t('columns.hint') }}</p>
      </div>
      <span class="shrink-0 rounded-md border px-2 py-1 text-xs tabular-nums text-muted-foreground">{{ t('columns.total',{n:fmt(total)}) }}</span>
    </div>
    <div ref="plot" v-data-reveal="markEntered" v-live-geometry data-testid="seat-columns-plot" :data-entered="entered" class="atlas-columns grid items-stretch" role="group" :aria-label="t('columns.title')">
      <div data-testid="column-scale" class="atlas-column-axis" aria-hidden="true">
        <div class="relative row-start-3 min-h-0">
          <span v-for="(tick,i) in ticks" :key="i" v-live-cue="{scope:i,value:tick,kind:'trend'}" class="absolute right-1 -translate-y-1/2 tabular-nums" :style="{top:i*25+'%'}">{{ tick }}</span>
        </div>
      </div>
      <button v-for="(n,i) in values" :key="i" type="button" data-testid="seat-column" :aria-label="loading&&i!==4?partyName(i)+' · '+t('map.status.loading'):t('columns.aria',{party:partyName(i),n,pct:pct(n,total)})" :aria-pressed="selected===i" :disabled="loading&&i!==4" :data-active="active===i" :class="{'atlas-column-active':active===i}" class="atlas-column-control min-w-0 rounded-lg border border-transparent px-0.5 py-2 text-center"
        @pointerenter="preview($event,i)" @pointerleave="preview($event,null)" @focus="focus($event,i)" @blur="hover=null" @click="select(i)" @keydown.esc.stop="select(null)">
        <b class="text-[clamp(1rem,2.6vw,1.5rem)] leading-tight tabular-nums"><CountUp :loading="loading&&i!==4" :value="n" :ready="entered" /></b>
        <small class="text-[.7rem] tabular-nums text-muted-foreground"><CountUp v-if="total" :loading="loading&&i!==4" :value="n/total*100" :decimals="1" suffix="%" :ready="entered" /><span v-else>—</span></small>
        <div  :class="{'atlas-loading-shape':loading&&i!==4}" class="atlas-column-track relative mx-auto flex h-full min-h-0 w-full max-w-14 items-end overflow-hidden rounded-md bg-track/35" aria-hidden="true">
          <span v-if="!loading||i===4" class="atlas-column-fill block w-full rounded-t-md" :style="{height:pct(n,max),background:PARTY_COLORS[i]}" />
        </div>
        <small class="atlas-column-label flex w-full items-start justify-center gap-0.5 text-[.7rem] leading-snug"><Check v-if="selected===i" class="size-3 shrink-0 text-primary" aria-hidden="true" /><span class="min-w-0 break-words">{{ partyShort(i) }}</span></small>
      </button>
    </div>
    <p class="text-right text-xs text-muted-foreground">{{ t(loading?'people.officialLoading':'columns.scale') }}</p>
    <section ref="detail" data-testid="seat-column-detail" class="atlas-scroll-target min-w-0 rounded-xl border bg-background/50 p-3 sm:p-4" :aria-label="t('columns.detail')">
      <div class="flex min-w-0 items-center justify-between gap-2">
        <div class="flex min-w-0 items-center gap-2">
          <i v-if="active!==null" class="h-7 w-1 shrink-0 rounded-full" :style="{background:PARTY_COLORS[active]}" aria-hidden="true" />
          <h3 data-testid="seat-column-detail-title" class="min-w-0 break-words font-serif text-lg font-semibold leading-tight">{{ active===null?t('columns.summary'):partyName(active) }}</h3>
        </div>
        <button v-if="selected!==null" type="button" class="flex min-h-11 shrink-0 items-center gap-1 rounded-md px-2 text-xs text-primary hover:bg-secondary" @click="select(null)"><X class="size-3.5" aria-hidden="true" />{{ t('columns.reset') }}</button>
        <span v-else class="shrink-0 text-xs text-muted-foreground">{{ t(active===null?'columns.summaryTag':'map.preview') }}</span>
      </div>
      <div class="mt-2 grid grid-cols-2 gap-3">
        <div><small class="text-xs text-muted-foreground">{{ t(active===null?'columns.confirmed':'columns.seats') }}</small><p class="text-2xl font-semibold leading-tight tabular-nums"><CountUp :loading="loading&&active!==4" :value="activeSeats" :identity-key="active" :entrance="false" /><small class="ml-1 text-xs font-normal text-muted-foreground">{{ t('unit.seat') }}</small></p></div>
        <div class="border-l pl-3"><small class="text-xs text-muted-foreground">{{ t('columns.share') }}</small><p class="text-2xl font-semibold leading-tight tabular-nums"><CountUp v-if="total" :loading="loading&&active!==4" :value="activeSeats/total*100" :decimals="1" suffix="%" :identity-key="active" :entrance="false" /><span v-else>—</span></p></div>
      </div>
      <div class="mt-3 border-t pt-3">
        <p class="mb-2 text-xs font-medium text-muted-foreground">{{ t(active===null?'columns.categoryBreakdown':'columns.countyBreakdown') }}</p>
        <TransitionGroup @leave="finishRosterLeave" name="atlas-live-roster" tag="div" v-live-geometry class="grid min-w-0 gap-2">
          <div v-for="row in breakdown" :key="row.name" class="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 text-xs">
            <span class="min-w-0 break-words">{{ row.name }}</span><b class="tabular-nums"><CountUp :value="row.n" :identity-key="active" :entrance="active===null" /> {{ t('unit.seat') }}</b>
            <div v-data-reveal="active===null ? undefined : false" v-live-geometry class="col-span-2 h-1 overflow-hidden rounded-full bg-track" aria-hidden="true"><span class="atlas-bar-fill block h-full rounded-full" :style="{width:pct(row.n,active===null?total:activeSeats),background:row.color}"/></div>
          </div>
          <p v-if="!breakdown.length" key="empty" class="py-2 text-xs text-muted-foreground">{{ t('columns.empty') }}</p>
        </TransitionGroup>
      </div>
    </section>
  </Card>
</template>
