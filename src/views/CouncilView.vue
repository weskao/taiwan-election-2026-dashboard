<script setup lang="ts">
import DistrictVoteLeaders from '@/components/council/DistrictVoteLeaders.vue'
import {countyLabel} from '@/domain/localizedElection'
import CountUp from '@/components/common/CountUp.vue'
import {computed,nextTick,ref} from 'vue'
import {useRouter} from 'vue-router'
import {storeToRefs} from 'pinia'
import {Info} from '@lucide/vue'
import {Card} from '@/components/ui/card'
import AppSelect from '@/components/common/AppSelect.vue'
import {ToggleGroup,ToggleGroupItem} from '@/components/ui/toggle-group'
import MapPanel from '@/components/map/MapPanel.vue'
import TaiwanMap from '@/components/map/TaiwanMap.vue'
import MapInspector from '@/components/map/MapInspector.vue'
import CouncilCandidatePreview from '@/components/council/CouncilCandidatePreview.vue'
import NationalPanel from '@/components/charts/NationalPanel.vue'
import SeatColumns from '@/components/charts/SeatColumns.vue'
import CountyCouncilCard from '@/components/council/CountyCouncilCard.vue'
import CountyRanks from '@/components/council/CountyRanks.vue'
import {majorityParty,seatCounts,sum,totals,type Mode} from '@/domain/model'
import {PARTY_COLORS,partyName,partyNames,partyShort} from '@/domain/parties'
import {msg,t} from '@/i18n'
import {I18nT} from 'vue-i18n'
import {pct} from '@/domain/format'
import {downloadElectionCsv} from '@/lib/csv'
import {reveal} from '@/lib/reveal'
import {useElectionStore} from '@/stores/election'

const store=useElectionStore()
const {data,mode,selected,paths,mapStatus,counties}=storeToRefs(store)
const router=useRouter()
const metric=ref('all'),hover=ref<number|null>(null)
const modeOptions=computed(()=>[[2,t('council.mode.confirmed')],[3,t('council.mode.projected')]] as const satisfies readonly (readonly [Mode,string])[])
const names=computed(()=>partyNames())
const metricOptions=computed(()=>[['all',t('council.metric.leader')],...names.value.slice(0,4).map((n,i)=>[String(i),t('filter.share',{party:n})] as const)] as const)
function setMetric(value:unknown){
 if(value===''||value==null)metric.value='all'
 else if(typeof value==='string'&&metricOptions.value.some(([key])=>key===value))metric.value=value
}
const rows=computed(()=>data.value.rows)
const distinctModes=computed(()=>rows.value.some(r=>r[2].some((n,i)=>n!==r[3][i])))
const seats=computed(()=>rows.value.map(r=>seatCounts(r,mode.value)))
const all=computed(()=>totals(rows.value,mode.value))
const total=computed(()=>sum(rows.value.map(r=>r[1])))
const confirmed=computed(()=>sum(rows.value.map(r=>sum(r[2]))))
const leader=computed(()=>all.value.slice(0,4).map((n,i)=>({n,i})).sort((a,b)=>b.n-a.n))
const shown=computed(()=>hover.value??selected.value)

const fill=(i:number)=>!store.councilHasData(i)?PARTY_COLORS[4]:PARTY_COLORS[metric.value==='all'?majorityParty(seats.value[i]):+metric.value]
// A rank row selects a county; on narrow layouts the detail card sits far above, so bring it into view.
async function pickRank(i:number){selected.value=i;await nextTick();reveal(document.querySelector<HTMLElement>('[data-county-detail]'))}
const opacity=(i:number)=>metric.value==='all'||!store.councilHasData(i)?1:.18+.82*seats.value[i][+metric.value]/rows.value[i][1]
const describe=(i:number)=>countyLabel(rows.value[i][0])+' · '+(store.councilHasData(i)?seats.value[i].map((n,j)=>t('count.partySeats',{party:partyName(j),n})).join(' / '):t('overview.metricMissing'))
function csv(){
 const header=[t('col.county'),t('col.seats'),...names.value,t('csv.council.received'),t('csv.council.expected'),t('csv.council.basis')]
 downloadElectionCsv('council',header,rows.value.map((row,i)=>{
  const {time,received,expected}=store.csvObservation('council',i)
  const counts=time?seats.value[i]:names.value.map(()=>null)
  return [[countyLabel(row[0]),row[1],...counts,received??null,expected??null,
   time?t('council.modeLabel.'+(!distinctModes.value?'official':mode.value===2?'confirmed':'projected')):null],time]
 }),store.liveState)
}
</script>

<template>
  <div class="grid gap-4">
    <div class="atlas-map-dashboard grid gap-4 lg:items-stretch">
      <MapPanel :subtitle="t('nav.council')" :freshness="t('council.freshness',{time:store.councilLast??t('status.neverUpdated')})" :ribbon="all" :status="msg(mapStatus)" @csv="csv">
        <template #notice>
          <p role="note" class="flex items-start gap-2 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-sm"><Info class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /><span><I18nT keypath="council.coverage" tag="span"><template #received><CountUp :value="store.councilReceived" :entrance="false" /></template><template #total>{{ store.districtCount }}</template><template #complete><CountUp :value="store.councilComplete" :entrance="false" /></template></I18nT><span v-if="store.councilFailures"> · <I18nT keypath="council.failed" tag="span"><template #n><CountUp :value="store.councilFailures" :entrance="false" /></template></I18nT></span></span></p>
        </template>
        <template #controls>
          <AppSelect v-if="distinctModes" v-model="mode" :label="t('control.mode')" :options="modeOptions" :short-label="t(mode===2?'compactSelect.confirmed':'compactSelect.official')" />
          <AppSelect v-model="metric" :label="t('control.mapColor')" :options="metricOptions" :short-label="metric==='all'?t('compactSelect.largest'):t('compactSelect.share',{party:partyShort(Number(metric))})" />
        </template>
        <template #legend>
          <ToggleGroup type="single" layout="wrap" data-testid="map-filters" :aria-label="t('map.partyFilter')" :model-value="metric" @update:model-value="setMetric">
            <ToggleGroupItem value="all">{{ t('common.all') }}</ToggleGroupItem>
            <ToggleGroupItem v-for="(n,i) in names.slice(0,4)" :key="i" :value="String(i)">
              <i class="mr-1.5 inline-block size-2.5 rounded-full align-middle" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" />{{ n }}
            </ToggleGroupItem>
          </ToggleGroup>
        </template>
        <TaiwanMap lens="council" :paths="paths" :fill="fill" :opacity="opacity" :describe="describe" :selected="selected" :counties="counties" @select="selected=$event;store.ensureCouncilCounty($event)" @hover="hover=$event" @retry="store.loadMap()" @import="store.loadMap($event)" />
        <template #inspector>
          <MapInspector :title="countyLabel(rows[shown][0])" :caption="hover!==null?t('map.preview'):t('map.selected')" :badge="t('count.seatsSpaced',{n:rows[shown][1]})" :color="fill(shown)">
            <DistrictVoteLeaders :index="shown" :compact="hover!==null" />
            <CouncilCandidatePreview :index="shown" :seats="seats[shown]" :preview="hover!==null" />
          </MapInspector>
        </template>
      </MapPanel>
      <aside class="grid content-start gap-4">
        <NationalPanel :loading="store.councilInitialLoading" :title="t('council.national')" :values="all" :labels="names" :total="total" :confirmed="confirmed" :mode-label="t(!distinctModes?'council.modeLabel.official':mode===2?'council.modeLabel.confirmed':'council.modeLabel.projected')" :confirmed-label="t('council.confirmedLabel')" />
        <CountyCouncilCard v-model="selected" :row="rows[selected]" :seats="seats[selected]" :counties="counties" @people="router.push({path:'/people',query:{county:rows[selected][0]}})" />
      </aside>
    </div>
    <div class="grid gap-4 md:grid-cols-2">
      <SeatColumns :loading="store.councilInitialLoading" :values="all" :total="total" :counties="counties" :county-seats="seats" />
      <Card class="gap-3 p-4 md:p-5">
        <h2 class="font-semibold">{{ t('council.overview.title') }}</h2>
        <p class="text-sm text-muted-foreground">{{ t('council.overview.note',{basis:t(mode===2?'council.overview.basisConfirmed':'council.overview.basisProjected')}) }}</p>
        <I18nT v-if="leader[0].n>leader[1].n" keypath="council.overview.leader" tag="p" class="font-serif text-xl leading-relaxed"><template #party>{{ names[leader[0].i] }}</template><template #n><b class="text-primary"><CountUp :value="leader[0].n" :identity-key="leader[0].i" /></b></template><template #gap><b class="text-primary"><CountUp :value="leader[0].n-leader[1].n" /></b></template></I18nT>
        <p v-else class="text-sm text-muted-foreground">{{ t('section.noLeader') }}</p>
        <div class="flex justify-between border-t pt-2 text-sm"><span>{{ t('council.overview.blueGreen') }}</span><b><CountUp :value="(all[0]+all[1])/total*100" :decimals="1" suffix="%" /></b></div>
        <div class="flex justify-between border-t pt-2 text-sm"><span>{{ t('council.overview.kmtTpp') }}</span><b><CountUp :value="(all[1]+all[2])/total*100" :decimals="1" suffix="%" /></b></div>
        <small class="text-xs text-muted-foreground">{{ t('council.overview.footnote') }}</small>
      </Card>
    </div>
    <CountyRanks :loading="store.councilInitialLoading" :rows="rows" :seats="seats" :selected="selected" @select="pickRank" />
  </div>
</template>
