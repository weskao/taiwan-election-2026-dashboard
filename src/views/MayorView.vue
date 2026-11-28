<script setup lang="ts">
import {computed,ref} from 'vue'
import {storeToRefs} from 'pinia'
import AppSelect from '@/components/common/AppSelect.vue'
import MapPanel from '@/components/map/MapPanel.vue'
import TaiwanMap from '@/components/map/TaiwanMap.vue'
import MapInspector from '@/components/map/MapInspector.vue'
import NationalPanel from '@/components/charts/NationalPanel.vue'
import TrendChart from '@/components/charts/TrendChart.vue'
import CountyMayorCard from '@/components/mayor/CountyMayorCard.vue'
import MayorRaces from '@/components/mayor/MayorRaces.vue'
import {mayorSeatCounts,type Mode} from '@/domain/model'
import {MAYOR_LABELS,PARTY_COLORS,PARTY_NAMES} from '@/domain/parties'
import {fmt,mayorStatus} from '@/domain/format'
import {downloadCsv} from '@/lib/csv'
import {useElectionStore} from '@/stores/election'

const store=useElectionStore()
const {data,mode,selected,paths,mapStatus,counties,mayorLast,history}=storeToRefs(store)
const hover=ref<number|null>(null)
const modeOptions=[[2,'僅開票完成'],[3,'含領先']] as const satisfies readonly (readonly [Mode,string])[]
const mayors=computed(()=>data.value.mayors)
const counts=computed(()=>mayorSeatCounts(mayors.value,mode.value))
const confirmed=computed(()=>mayors.value.filter(m=>m[8]).length)
const shown=computed(()=>hover.value??selected.value)
const fill=(i:number)=>{const m=mayors.value[i];return PARTY_COLORS[mode.value===3||m[8]?m[1]:4]}
const describe=(i:number)=>{const m=mayors.value[i];return counties.value[i]+' · '+m[0]+' '+PARTY_NAMES[m[1]]+' · '+mayorStatus(m[8])}
const csv=()=>downloadCsv('election-mayor.csv',[['縣市','第一名','政黨','票數','得票率','第二名','政黨','票數','得票率','開票完成'],...mayors.value.map((m,i)=>[counties.value[i],m[0],PARTY_NAMES[m[1]],m[2],m[3],m[4],PARTY_NAMES[m[5]],m[6],m[7],m[8]])])
</script>

<template>
  <div class="grid gap-4">
    <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)]">
      <MapPanel subtitle="縣市長" :freshness="'最近成功抓取：'+mayorLast" :ribbon="counts" :status="mapStatus" @csv="csv">
        <template #controls>
          <AppSelect v-model="mode" caption="統計口徑" label="統計模式" :options="modeOptions" />
        </template>
        <template #legend>
          <ul class="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label="地圖圖例">
            <li v-for="(n,i) in MAYOR_LABELS" :key="i" class="flex items-center gap-2"><i class="size-2.5 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" />{{ n }}</li>
          </ul>
        </template>
        <TaiwanMap lens="mayor" :paths="paths" :fill="fill" :describe="describe" :selected="selected" :counties="counties" @select="selected=$event" @hover="hover=$event" @retry="store.loadMap()" @import="store.loadMap($event)" />
        <template #inspector>
          <MapInspector v-if="paths.length" :title="counties[shown]" :caption="hover!==null?'預覽縣市':'目前選取'" :badge="mayorStatus(mayors[shown][8])" :color="fill(shown)">
            <p class="flex flex-wrap items-baseline gap-x-3 text-sm">
              <strong class="font-serif text-xl" :style="{color:PARTY_COLORS[mayors[shown][1]]}">{{ mayors[shown][0] }}</strong>
              <span class="text-muted-foreground">{{ PARTY_NAMES[mayors[shown][1]] }} · {{ fmt(mayors[shown][2]) }} 票</span>
              <b class="tabular-nums">{{ mayors[shown][3] }}%</b>
            </p>
          </MapInspector>
        </template>
      </MapPanel>
      <aside class="grid content-start gap-4">
        <NationalPanel title="全國縣市長" :values="counts" :labels="MAYOR_LABELS" :total="22" :confirmed="confirmed" :mode-label="mode===2?'僅開票完成':'含領先'" confirmed-label="開票完成" />
        <CountyMayorCard v-model="selected" :race="mayors[selected]" :county="counties[selected]" :counties="counties" />
      </aside>
    </div>
    <TrendChart title="縣市長版圖變化" description="只記錄本次開啟後 22 縣市全數抓取成功的更新，不回填歷史。" :history="history" :labels="MAYOR_LABELS" :total="22" />
    <MayorRaces :mayors="mayors" :counties="counties" />
  </div>
</template>
