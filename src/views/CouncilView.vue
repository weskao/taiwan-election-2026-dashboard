<script setup lang="ts">
import CountUp from '@/components/common/CountUp.vue'
import {computed,nextTick,ref} from 'vue'
import {useRouter} from 'vue-router'
import {storeToRefs} from 'pinia'
import {Info} from '@lucide/vue'
import {Card} from '@/components/ui/card'
import AppSelect from '@/components/common/AppSelect.vue'
import MapPanel from '@/components/map/MapPanel.vue'
import TaiwanMap from '@/components/map/TaiwanMap.vue'
import MapInspector from '@/components/map/MapInspector.vue'
import NationalPanel from '@/components/charts/NationalPanel.vue'
import SeatColumns from '@/components/charts/SeatColumns.vue'
import CountyCouncilCard from '@/components/council/CountyCouncilCard.vue'
import CountyRanks from '@/components/council/CountyRanks.vue'
import {majorityParty,seatCounts,sum,totals,type Mode} from '@/domain/model'
import {PARTY_COLORS,partyName,partyNames} from '@/domain/parties'
import {msg,t} from '@/i18n'
import {I18nT} from 'vue-i18n'
import {pct} from '@/domain/format'
import {downloadCsv} from '@/lib/csv'
import {reveal} from '@/lib/reveal'
import {useElectionStore} from '@/stores/election'

const store=useElectionStore()
const {data,mode,selected,paths,mapStatus,counties}=storeToRefs(store)
const router=useRouter()
const metric=ref('all'),hover=ref<number|null>(null)
const modeOptions=computed(()=>[[2,t('council.mode.confirmed')],[3,t('council.mode.projected')]] as const satisfies readonly (readonly [Mode,string])[])
const names=computed(()=>partyNames())
const metricOptions=computed(()=>[['all',t('council.metric.leader')],...names.value.slice(0,4).map((n,i)=>[String(i),t('filter.share',{party:n})] as const)] as const)
const rows=computed(()=>data.value.rows)
const seats=computed(()=>rows.value.map(r=>seatCounts(r,mode.value)))
const all=computed(()=>totals(rows.value,mode.value))
const total=computed(()=>sum(rows.value.map(r=>r[1])))
const confirmed=computed(()=>sum(rows.value.map(r=>sum(r[2]))))
const leader=computed(()=>all.value.slice(0,4).map((n,i)=>({n,i})).sort((a,b)=>b.n-a.n))
const shown=computed(()=>hover.value??selected.value)

const fill=(i:number)=>PARTY_COLORS[metric.value==='all'?majorityParty(seats.value[i]):+metric.value]
// A rank row selects a county; on narrow layouts the detail card sits far above, so bring it into view.
async function pickRank(i:number){selected.value=i;await nextTick();reveal(document.querySelector<HTMLElement>('[data-county-detail]'))}
const opacity=(i:number)=>metric.value==='all'?1:.18+.82*seats.value[i][+metric.value]/rows.value[i][1]
const describe=(i:number)=>rows.value[i][0]+' · '+seats.value[i].map((n,j)=>t('count.partySeats',{party:partyName(j),n})).join(' / ')
const csv=()=>downloadCsv('election-council.csv',[[t('col.county'),t('col.seats'),...names.value],...rows.value.map((r,i)=>[r[0],r[1],...seats.value[i]])])
</script>

<template>
  <div class="grid gap-4">
    <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)]">
      <MapPanel :subtitle="t('nav.council')" :freshness="t('council.freshness',{time:store.councilLast??t('status.neverUpdated')})" :ribbon="all" :status="msg(mapStatus)" @csv="csv">
        <template #notice>
          <p role="note" class="flex items-start gap-2 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-sm"><Info class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /><span>{{ t('council.coverage',{received:store.councilReceived,total:store.districtCount,complete:store.councilComplete}) }}<span v-if="store.councilFailures"> · {{ t('council.failed',{n:store.councilFailures}) }}</span></span></p>
        </template>
        <template #controls>
          <AppSelect v-model="mode" :caption="t('control.basis')" :label="t('control.mode')" :options="modeOptions" />
          <AppSelect v-model="metric" :caption="t('control.mapView')" :label="t('control.mapColor')" :options="metricOptions" />
        </template>
        <template #legend>
          <div data-testid="map-filters" role="group" :aria-label="t('map.partyFilter')" class="flex flex-wrap gap-1.5">
            <button type="button" :aria-pressed="metric==='all'" class="min-h-11 rounded-full border px-4 text-sm transition-colors hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-primary/15" @click="metric='all'">{{ t('common.all') }}</button>
            <button v-for="(n,i) in names.slice(0,4)" :key="i" type="button" :aria-pressed="metric===String(i)" class="flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm transition-colors hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-primary/15" @click="metric=metric===String(i)?'all':String(i)">
              <i class="size-2.5 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" />{{ n }}
            </button>
          </div>
        </template>
        <TaiwanMap lens="council" :paths="paths" :fill="fill" :opacity="opacity" :describe="describe" :selected="selected" :counties="counties" @select="selected=$event" @hover="hover=$event" @retry="store.loadMap()" @import="store.loadMap($event)" />
        <template #inspector>
          <MapInspector v-if="paths.length" :title="rows[shown][0]" :caption="hover!==null?t('map.preview'):t('map.selected')" :badge="t('count.seatsSpaced',{n:rows[shown][1]})" :color="fill(shown)">
            <div class="grid grid-cols-3 gap-2 sm:grid-cols-5">
              <div v-for="(n,i) in seats[shown]" :key="i" class="rounded-lg bg-secondary/60 p-2">
                <small class="flex items-baseline gap-1 text-[.7rem] text-muted-foreground"><i class="size-2 shrink-0 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" /><span class="min-w-0 break-words">{{ names[i] }}</span></small>
                <strong class="text-lg tabular-nums">{{ n }}<em class="ml-0.5 text-xs not-italic text-muted-foreground">{{ t('unit.seat') }}</em></strong>
                <span class="block text-xs text-muted-foreground">{{ pct(n,rows[shown][1]) }}</span>
              </div>
            </div>
          </MapInspector>
        </template>
      </MapPanel>
      <aside class="grid content-start gap-4">
        <NationalPanel :title="t('council.national')" :values="all" :labels="names" :total="total" :confirmed="confirmed" :mode-label="t(mode===2?'council.modeLabel.confirmed':'council.modeLabel.projected')" :confirmed-label="t('council.confirmedLabel')" />
        <CountyCouncilCard v-model="selected" :row="rows[selected]" :seats="seats[selected]" :counties="counties" @people="router.push({path:'/people',query:{county:rows[selected][0]}})" />
      </aside>
    </div>
    <div class="grid gap-4 md:grid-cols-2">
      <SeatColumns :values="all" :total="total" />
      <Card class="gap-3 p-4 md:p-5">
        <h2 class="font-semibold">{{ t('council.overview.title') }}</h2>
        <p class="text-sm text-muted-foreground">{{ t('council.overview.note',{basis:t(mode===2?'council.overview.basisConfirmed':'council.overview.basisProjected')}) }}</p>
        <I18nT v-if="leader[0].n>leader[1].n" keypath="council.overview.leader" tag="p" class="font-serif text-xl leading-relaxed"><template #party>{{ names[leader[0].i] }}</template><template #n><b class="text-primary"><CountUp :value="leader[0].n" /></b></template><template #gap><b class="text-primary"><CountUp :value="leader[0].n-leader[1].n" /></b></template></I18nT>
        <p v-else class="text-sm text-muted-foreground">{{ t('section.noLeader') }}</p>
        <div class="flex justify-between border-t pt-2 text-sm"><span>{{ t('council.overview.blueGreen') }}</span><b><CountUp :value="(all[0]+all[1])/total*100" :decimals="1" suffix="%" /></b></div>
        <div class="flex justify-between border-t pt-2 text-sm"><span>{{ t('council.overview.kmtTpp') }}</span><b><CountUp :value="(all[1]+all[2])/total*100" :decimals="1" suffix="%" /></b></div>
        <small class="text-xs text-muted-foreground">{{ t('council.overview.footnote') }}</small>
      </Card>
    </div>
    <CountyRanks :rows="rows" :seats="seats" :selected="selected" @select="pickRank" />
  </div>
</template>
