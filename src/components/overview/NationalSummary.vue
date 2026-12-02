<script setup lang="ts">
import {I18nT} from 'vue-i18n'
import CountUp from '@/components/common/CountUp.vue'
import {computed,ref} from 'vue'
import {useMediaQuery} from '@vueuse/core'
import {Card} from '@/components/ui/card'
import SeatDonut from '@/components/charts/SeatDonut.vue'
import PartyLegend from '@/components/charts/PartyLegend.vue'
import {mayorSeatCounts,totals,type Lens} from '@/domain/model'
import {PARTY_COLORS,partyShort} from '@/domain/parties'
import {t} from '@/i18n'
import {pct} from '@/domain/format'
import {useElectionStore} from '@/stores/election'
import {useDisplayStore} from '@/stores/display'
// Overview national summary: mayors by party before council seats (donut) (confirmed vs leading).
defineProps<{lens:Lens}>()
const store=useElectionStore(),display=useDisplayStore()
const labels=computed(()=>[0,1,2,3,4].map(i=>partyShort(i)))
const seats=computed(()=>totals(store.data.rows,store.mode))
const confirmed=computed(()=>mayorSeatCounts(store.data.mayors,2))
const leading=computed(()=>mayorSeatCounts(store.data.mayors,3))
const done=computed(()=>store.data.mayors.length-confirmed.value[4])
const hover=ref<number|null>(null),picked=ref<number|null>(null)
const finePointer=useMediaQuery('(hover: hover) and (pointer: fine)')
// Pointer exit always restores the total on desktop. Touch retains a tap-to-toggle preview.
function preview(i:number|null){hover.value=i;if(i===null&&finePointer.value)picked.value=null}
function pick(i:number){picked.value=picked.value===i?null:i;if(!finePointer.value)hover.value=null;else if(picked.value===null)hover.value=null}
const seatTotal=computed(()=>seats.value.reduce((a,b)=>a+b,0))
const confirmedSeats=computed(()=>totals(store.data.rows,2).slice(0,4).reduce((a,b)=>a+b,0))
</script>

<template>
  <div :key="lens" data-testid="overview-national" class="atlas-national-grid">
    <Card v-if="lens!=='council'" v-loading-reveal="store.mayorInitialLoading" :class="{'atlas-loading-group':store.mayorInitialLoading}" class="atlas-statistics min-w-0 gap-3 p-4">
      <h2 data-summary-heading="mayor" class="atlas-section-title atlas-scroll-target">{{ t('mayor.national') }}</h2>
      <div data-testid="overview-mayor-progress" class="grid gap-1 border-b pb-3">
        <span class="text-xs text-muted-foreground">{{ t('overview.mayorProgress') }}</span>
        <div class="flex flex-wrap items-baseline justify-between gap-2"><b class="text-2xl tabular-nums"><CountUp :loading="store.mayorInitialLoading" :value="done" /> / {{ store.data.mayors.length }}</b><strong class="text-sm tabular-nums text-primary"><CountUp :loading="store.mayorInitialLoading" :value="store.data.mayors.length?done/store.data.mayors.length*100:0" :decimals="1" suffix="%" /></strong></div>
      </div>
      <ul class="grid gap-4 text-sm">
        <li v-for="i in [1,0,2,3]" :key="i" class="grid gap-1">
          <div class="flex items-center justify-between gap-2">
            <span class="flex min-w-0 items-center gap-1.5"><i class="size-2.5 shrink-0 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" /><span class="min-w-0 break-words">{{ labels[i] }}</span></span>
            <span class="whitespace-nowrap text-xs text-muted-foreground" :aria-label="t('overview.mayorAria',{confirmed:confirmed[i],leading:leading[i]})"><b class="text-sm text-foreground tabular-nums"><CountUp :loading="store.mayorInitialLoading" :value="confirmed[i]" /></b><template v-if="confirmed[i]!==leading[i]"> / <CountUp :loading="store.mayorInitialLoading" :value="leading[i]" /></template><small v-else class="ml-1">{{ t('unit.seat') }}</small></span>
          </div>
          <div v-data-reveal v-live-geometry  :class="{'atlas-loading-shape':store.mayorInitialLoading}" class="relative h-2.5 overflow-hidden rounded-full bg-track" aria-hidden="true">
            <span v-if="!store.mayorInitialLoading" class="atlas-bar-fill absolute inset-y-0 left-0 opacity-45" :style="{width:pct(leading[i],store.data.mayors.length),background:PARTY_COLORS[i]}" />
            <span class="atlas-bar-fill absolute inset-y-0 left-0" :style="{width:pct(confirmed[i],store.data.mayors.length),background:PARTY_COLORS[i]}" />
          </div>
        </li>
      </ul>
      <small v-if="confirmed.some((n,i)=>n!==leading[i])" class="mt-auto text-xs text-muted-foreground">{{ t('overview.mayorNote') }}</small>
    </Card>
    <Card v-if="lens!=='mayor'" v-loading-reveal="store.councilInitialLoading" :class="{'atlas-loading-group':store.councilInitialLoading}" class="atlas-statistics min-w-0 gap-2 p-4">
      <h2 data-summary-heading="council" class="atlas-section-title atlas-scroll-target">{{ t('council.national') }}</h2>
      <div data-testid="overview-council-progress" class="grid gap-1 border-b pb-3">
        <span class="text-xs text-muted-foreground">{{ t('overview.councilProgress') }}</span>
        <div class="flex flex-wrap items-baseline justify-between gap-2"><b class="text-2xl tabular-nums"><CountUp :loading="store.councilInitialLoading" :value="confirmedSeats" /> / {{ seatTotal }}</b><strong class="text-sm tabular-nums text-primary"><CountUp :loading="store.councilInitialLoading" :value="seatTotal?confirmedSeats/seatTotal*100:0" :decimals="1" suffix="%" /></strong></div>
        <small class="text-xs text-muted-foreground"><I18nT keypath="national.pending" tag="span"><template #n><CountUp :value="seatTotal-confirmedSeats" /></template></I18nT></small>
      </div>
      <p class="text-xs leading-relaxed text-muted-foreground"><I18nT keypath="council.coverage" tag="span"><template #received><CountUp :value="store.councilReceived" :entrance="false" /></template><template #total>{{ store.districtCount }}</template><template #complete><CountUp :value="store.councilComplete" :entrance="false" /></template></I18nT></p>
      <div v-if="display.seatChartView==='chart'" class="mx-auto w-full max-w-[280px]"><SeatDonut :loading="store.councilInitialLoading" :values="seats" :labels="labels" :colors="PARTY_COLORS" :active="hover??picked" :selected="picked" @preview="preview" @select="pick" /></div>
      <small v-if="store.councilInitialLoading" role="status" class="text-xs text-muted-foreground">{{ t('people.officialLoading') }}</small>
      <PartyLegend :loading="store.councilInitialLoading" prefix="overview-series" :show-share="display.seatChartView==='legend'" :values="seats" :labels="labels" :total="seatTotal" :active="hover??picked" :selected="picked" @preview="preview" @select="pick" />
    </Card>
  </div>
</template>
