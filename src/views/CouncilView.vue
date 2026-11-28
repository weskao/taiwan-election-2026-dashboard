<script setup lang="ts">
import {computed,nextTick,ref} from 'vue'
import {useRouter} from 'vue-router'
import {storeToRefs} from 'pinia'
import {PauseCircle} from '@lucide/vue'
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
import {PARTY_COLORS,PARTY_NAMES} from '@/domain/parties'
import {pct} from '@/domain/format'
import {downloadCsv} from '@/lib/csv'
import {reveal} from '@/lib/reveal'
import {COUNCIL_PAUSED_NOTE,useElectionStore} from '@/stores/election'

const store=useElectionStore()
const {data,mode,selected,paths,mapStatus,counties}=storeToRefs(store)
const router=useRouter()
const metric=ref('all'),hover=ref<number|null>(null)
const modeOptions=[[2,'僅來源標記當選'],[3,'含暫居當選／領先']] as const satisfies readonly (readonly [Mode,string])[]
const metricOptions=[['all','最大席次分類'],...PARTY_NAMES.slice(0,4).map((n,i)=>[String(i),n+'佔比'] as const)] as const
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
const describe=(i:number)=>rows.value[i][0]+' · '+seats.value[i].map((n,j)=>PARTY_NAMES[j]+' '+n+'席').join(' / ')
const csv=()=>downloadCsv('election-council.csv',[['縣市','總席次',...PARTY_NAMES],...rows.value.map((r,i)=>[r[0],r[1],...seats.value[i]])])
</script>

<template>
  <div class="grid gap-4">
    <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)]">
      <MapPanel subtitle="議員席次" freshness="即時更新暫停，顯示內建快照" :ribbon="all" :status="mapStatus" @csv="csv">
        <template #notice>
          <p role="note" class="flex items-start gap-2 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-sm"><PauseCircle class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />{{ COUNCIL_PAUSED_NOTE }}</p>
        </template>
        <template #controls>
          <AppSelect v-model="mode" caption="統計口徑" label="統計模式" :options="modeOptions" />
          <AppSelect v-model="metric" caption="地圖視角" label="地圖顯色" :options="metricOptions" />
        </template>
        <template #legend>
          <div data-testid="map-filters" role="group" aria-label="地圖政黨篩選" class="flex flex-wrap gap-1.5">
            <button type="button" :aria-pressed="metric==='all'" class="min-h-11 rounded-full border px-4 text-sm transition-colors hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-primary/15" @click="metric='all'">全部</button>
            <button v-for="(n,i) in PARTY_NAMES.slice(0,4)" :key="i" type="button" :aria-pressed="metric===String(i)" class="flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm transition-colors hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-primary/15" @click="metric=metric===String(i)?'all':String(i)">
              <i class="size-2.5 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" />{{ n }}
            </button>
          </div>
        </template>
        <TaiwanMap lens="council" :paths="paths" :fill="fill" :opacity="opacity" :describe="describe" :selected="selected" :counties="counties" @select="selected=$event" @hover="hover=$event" @retry="store.loadMap()" @import="store.loadMap($event)" />
        <template #inspector>
          <MapInspector v-if="paths.length" :title="rows[shown][0]" :caption="hover!==null?'預覽縣市':'目前選取'" :badge="rows[shown][1]+' 席'" :color="fill(shown)">
            <div class="grid grid-cols-3 gap-2 sm:grid-cols-5">
              <div v-for="(n,i) in seats[shown]" :key="i" class="rounded-lg bg-secondary/60 p-2">
                <small class="flex items-center gap-1 truncate text-[.7rem] text-muted-foreground"><i class="size-2 shrink-0 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" />{{ PARTY_NAMES[i] }}</small>
                <strong class="text-lg tabular-nums">{{ n }}<em class="ml-0.5 text-xs not-italic text-muted-foreground">席</em></strong>
                <span class="block text-xs text-muted-foreground">{{ pct(n,rows[shown][1]) }}</span>
              </div>
            </div>
          </MapInspector>
        </template>
      </MapPanel>
      <aside class="grid content-start gap-4">
        <NationalPanel title="全國議員席次" :values="all" :labels="PARTY_NAMES" :total="total" :confirmed="confirmed" :mode-label="mode===2?'已標記當選':'含暫居領先'" confirmed-label="來源標記當選" />
        <CountyCouncilCard v-model="selected" :row="rows[selected]" :seats="seats[selected]" :counties="counties" @people="router.push({path:'/people',query:{county:rows[selected][0]}})" />
      </aside>
    </div>
    <div class="grid gap-4 md:grid-cols-2">
      <SeatColumns :values="all" :total="total" />
      <Card class="gap-3 p-4 md:p-5">
        <h2 class="font-semibold">總體情勢</h2>
        <p class="text-sm text-muted-foreground">{{ mode===2?'僅以來源標記當選席次比較':'包含暫居當選席次' }}，不是正式當選公告。</p>
        <p class="font-serif text-xl leading-relaxed">{{ PARTY_NAMES[leader[0].i] }}是目前最大席次分類，共 <b class="text-primary">{{ leader[0].n }}</b> 席，與次大分類差 <b class="text-primary">{{ leader[0].n-leader[1].n }}</b> 席。</p>
        <div class="flex justify-between border-t pt-2 text-sm"><span>藍綠合計</span><b>{{ pct(all[0]+all[1],total) }}</b></div>
        <div class="flex justify-between border-t pt-2 text-sm"><span>國民黨＋民眾黨</span><b>{{ pct(all[1]+all[2],total) }}</b></div>
        <small class="text-xs text-muted-foreground">其他及無黨籍為合併分類，非單一政黨；議員與首長不混算。數值不代表政治聯盟。</small>
      </Card>
    </div>
    <CountyRanks :rows="rows" :seats="seats" :selected="selected" @select="pickRank" />
  </div>
</template>
