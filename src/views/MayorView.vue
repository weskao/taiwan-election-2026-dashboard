<script setup lang="ts">
import VoteGap from '@/components/common/VoteGap.vue'
import {finishRosterLeave} from '@/lib/motion'
import {countyLabel} from '@/domain/localizedElection'
import {computed,ref} from 'vue'
import {storeToRefs} from 'pinia'
import AppSelect from '@/components/common/AppSelect.vue'
import MapPanel from '@/components/map/MapPanel.vue'
import TaiwanMap from '@/components/map/TaiwanMap.vue'
import MapInspector from '@/components/map/MapInspector.vue'
import MayorCountStatus from '@/components/mayor/MayorCountStatus.vue'
import NationalPanel from '@/components/charts/NationalPanel.vue'
import TrendChart from '@/components/charts/TrendChart.vue'
import CountyMayorCard from '@/components/mayor/CountyMayorCard.vue'
import MayorRaces from '@/components/mayor/MayorRaces.vue'
import CandidateVoteRow from '@/components/charts/CandidateVoteRow.vue'
import {hasMayorCandidates,mayorSeatCounts,mayorCandidateResult,type Mode} from '@/domain/model'
import {PARTY_COLORS,mayorLabels,partyName} from '@/domain/parties'
import {msg,t} from '@/i18n'
import {mayorStatus} from '@/domain/format'
import {downloadElectionCsv} from '@/lib/csv'
import {mayorExportCells} from '@/domain/electionCsv'
import {useElectionStore} from '@/stores/election'

const store=useElectionStore()
const {data,mode,selected,paths,mapStatus,counties,mayorLast,history}=storeToRefs(store)
const hover=ref<number|null>(null)
const modeOptions=computed(()=>[[2,t('mayor.mode.complete')],[3,t('mayor.mode.leading')]] as const satisfies readonly (readonly [Mode,string])[])
const labels=computed(()=>mayorLabels())
const mayors=computed(()=>data.value.mayors)
const counts=computed(()=>mayorSeatCounts(mayors.value,mode.value))
const confirmed=computed(()=>mayors.value.filter(m=>m[8]).length)
const shown=computed(()=>hover.value??selected.value)
const candidates=computed(()=>{
 const race=mayors.value[shown.value]
 return [{name:race[0],party:race[1],votes:race[2],rate:race[3],result:mayorCandidateResult(race)},{name:race[4],party:race[5],votes:race[6],rate:race[7]}]
})
const fill=(i:number)=>{const m=mayors.value[i];return PARTY_COLORS[hasMayorCandidates(m)&&(mode.value===3||m[8])?m[1]:4]}
const describe=(i:number)=>{const m=mayors.value[i];return countyLabel(counties.value[i])+' · '+(hasMayorCandidates(m)?m[0]+' '+partyName(m[1])+' · '+mayorStatus(m[8]):t('mayor.noCandidateData'))}
function csv(){
 const header=[t('col.county'),...['highest','other'].flatMap(candidate=>
  ['name','party','votes','rate'].map(field=>t('csv.mayor.'+candidate+'.'+field))
 ),t('csv.mayor.result')]
 downloadElectionCsv('mayor',header,mayors.value.map((race,i)=>{
  const {time,sourceKey}=store.csvObservation('mayor',i)
  const {values,status}=mayorExportCells(race,!!time,partyName)
  return [[countyLabel(counties.value[i]),...values,t('csv.mayor.status.'+status)],time,sourceKey]
 }),store.liveState)
}
</script>

<template>
  <div class="grid gap-4">
    <div class="atlas-map-dashboard grid gap-4 lg:items-stretch">
      <MapPanel :subtitle="t('nav.mayor')" :freshness="t('mayor.freshness',{time:mayorLast??t('status.neverUpdated')})" :ribbon="counts" :status="msg(mapStatus)" @csv="csv">
        <template #controls>
          <AppSelect v-model="mode" :label="t('control.mode')" :options="modeOptions" :short-label="t(mode===2?'compactSelect.counted':'compactSelect.leaders')" />
        </template>
        <template #legend>
          <ul class="flex flex-wrap gap-x-4 gap-y-1 text-sm" :aria-label="t('map.legend')">
            <li v-for="(n,i) in labels" :key="i" class="flex items-center gap-2"><i class="size-2.5 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" />{{ n }}</li>
          </ul>
        </template>
        <TaiwanMap lens="mayor" :paths="paths" :fill="fill" :describe="describe" :selected="selected" :counties="counties" @select="selected=$event" @hover="hover=$event" @retry="store.loadMap()" @import="store.loadMap($event)" />
        <template #inspector>
          <MapInspector :title="countyLabel(counties[shown])" :caption="hover!==null?t('map.preview'):t('map.selected')" :color="fill(shown)">
            <template #badge><MayorCountStatus :complete="mayors[shown][8]" :available="hasMayorCandidates(mayors[shown])" :scope="shown" /></template>
            <div v-live-cue="{scope:shown,value:JSON.stringify(candidates.map(c=>[c.name,c.party])),revision:store.dataRevision,kind:'roster'}" class="grid min-w-0 gap-2 rounded-md">
              <TransitionGroup @leave="finishRosterLeave" name="atlas-live-roster" tag="div" v-live-geometry class="grid min-w-0 gap-2">
                <CandidateVoteRow v-for="(c,j) in candidates" :key="shown+'|'+(c.name&&c.name!=='—'?c.name+'|'+c.party:'empty-'+j)" v-bind="c" :loading="store.mayorLoading(shown)" :secondary="j===1" compact />
              </TransitionGroup>
              <VoteGap :scope="shown" :candidates="candidates" />
            </div>
          </MapInspector>
        </template>
      </MapPanel>
      <aside class="grid content-start gap-4">
        <NationalPanel :loading="store.mayorInitialLoading" :title="t('mayor.national')" :values="counts" :labels="labels" :total="22" :confirmed="confirmed" :mode-label="t(mode===2?'mayor.mode.complete':'mayor.mode.leading')" :confirmed-label="t('col.complete')" />
        <CountyMayorCard v-model="selected" :loading="store.mayorLoading(selected)" :race="mayors[selected]" :county="counties[selected]" :counties="counties" />
      </aside>
    </div>
    <TrendChart :title="t('mayor.trend.title')" :description="t('mayor.trend.description')" :history="history" :labels="labels" :total="22" />
    <MayorRaces :mayors="mayors" :counties="counties" />
  </div>
</template>
