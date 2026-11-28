<script setup lang="ts">
import {computed,nextTick,ref,watch} from 'vue'
import {useRoute,useRouter} from 'vue-router'
import {MousePointerClick} from '@lucide/vue'
import {Card} from '@/components/ui/card'
import AppSelect from '@/components/common/AppSelect.vue'
import LensToggle from '@/components/common/LensToggle.vue'
import TaiwanMap from '@/components/map/TaiwanMap.vue'
import CountySections from '@/components/county/CountySections.vue'
import NationalSummary from '@/components/overview/NationalSummary.vue'
import {isLens,majorityParty,seatCounts,type Lens} from '@/domain/model'
import {PARTY_COLORS,PARTY_NAMES,SHORT_LABELS} from '@/domain/parties'
import {reveal} from '@/lib/reveal'
import {useElectionStore} from '@/stores/election'

const store=useElectionStore()
const route=useRoute(),router=useRouter()
const picked=ref<number|null>(null),hover=ref<number|null>(null)
const shown=computed(()=>hover.value??picked.value)
const colorBy=ref<'mayor'|'council'>('mayor')
const colorOptions=[['mayor','縣市長領先政黨'],['council','議會最大黨']] as const
const party=(i:number)=>colorBy.value==='mayor'?store.data.mayors[i][1]:majorityParty(seatCounts(store.data.rows[i],store.mode))
const fill=(i:number)=>PARTY_COLORS[party(i)]
const describe=(i:number)=>store.counties[i]+' · '+(colorBy.value==='mayor'?'縣市長領先 '+store.data.mayors[i][0]+' '+PARTY_NAMES[store.data.mayors[i][1]]:'議會最大黨 '+(party(i)===4?'並列或待確認':PARTY_NAMES[party(i)]))
const detail=()=>document.querySelector<HTMLElement>('[data-county-detail]')

// ?lens= is the source of truth on this page; a missing or invalid value is replaced by the current lens.
watch(()=>route.query.lens,q=>{if(isLens(q))store.lens=q;else router.replace({query:{...route.query,lens:store.lens}})},{immediate:true})
watch(()=>store.lens,l=>{if(route.query.lens!==l)router.replace({query:{...route.query,lens:l}})})
function select(i:number){picked.value=i;store.selected=i}
// Page-level lens switch reveals the detail card without stealing focus from the toggle.
async function setLens(l:Lens){store.lens=l;if(picked.value!==null){await nextTick();reveal(detail(),false)}}
</script>

<template>
  <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(380px,460px)] lg:items-start">
    <Card class="min-w-0 gap-3 p-4 md:p-5 lg:sticky lg:top-20">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-serif text-2xl leading-tight tracking-tight md:text-3xl">台灣<span class="text-primary">選舉版圖</span><sup class="ml-1 text-sm text-muted-foreground">2026</sup></h1>
          <p class="text-xs text-muted-foreground">總覽 · 議員與縣市長 · 22 縣市 · 非正式快照</p>
        </div>
        <div class="hidden lg:block"><AppSelect v-model="colorBy" caption="地圖著色" label="地圖著色" :options="colorOptions" /></div>
      </div>
      <ul class="flex flex-wrap gap-x-3 gap-y-0.5 text-xs" aria-label="地圖圖例">
        <li v-for="(n,i) in SHORT_LABELS" :key="i" class="flex items-center gap-1.5"><i class="size-2 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" />{{ i===4?(colorBy==='council'?'並列／待確認':'待確認'):n }}</li>
      </ul>
      <!-- Phone: the map fits above the tab bar at rest; desktop: the sticky card fits the viewport. -->
      <div class="[&_svg[data-testid=map]]:max-h-[max(18rem,calc(100dvh-16.5rem-env(safe-area-inset-bottom)))] lg:[&_svg[data-testid=map]]:max-h-[calc(100dvh-13rem)]">
        <TaiwanMap v-model:lens="store.lens" lens-control details-target="[data-county-detail]" :paths="store.paths" :fill="fill" :describe="describe" :selected="picked??-1" :counties="store.counties" @select="select" @hover="hover=$event" @retry="store.loadMap()" @import="store.loadMap($event)" />
      </div>
    </Card>

    <div class="grid min-w-0 content-start gap-4">
      <div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end lg:hidden">
        <LensToggle :model-value="store.lens" @update:model-value="setLens" />
        <AppSelect v-model="colorBy" caption="地圖著色" label="地圖著色" :options="colorOptions" />
      </div>
      <NationalSummary />
      <div class="hidden lg:block"><LensToggle :model-value="store.lens" @update:model-value="setLens" /></div>
      <Card data-county-detail class="scroll-mt-20 scroll-mb-24 gap-3 p-4 md:scroll-mb-4 md:p-5" aria-live="polite">
        <template v-if="shown!==null">
          <div class="flex items-baseline justify-between gap-2">
            <h2 data-inspector-heading tabindex="-1" class="font-serif text-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring">{{ store.counties[shown] }}</h2>
            <small class="text-xs text-muted-foreground">{{ hover!==null&&hover!==picked?'預覽縣市':'目前選取' }}</small>
          </div>
          <CountySections :index="shown" :lens="store.lens" />
        </template>
        <div v-else class="grid justify-items-center gap-2 py-6 text-center text-sm text-muted-foreground">
          <MousePointerClick class="size-6 text-primary" aria-hidden="true" />
          <p data-inspector-heading tabindex="-1" class="outline-none">點選地圖上的縣市，查看議員席次與縣市長開票。</p>
        </div>
      </Card>
    </div>
  </div>
</template>
