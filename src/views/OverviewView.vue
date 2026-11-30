<script setup lang="ts">
import CountUp from '@/components/common/CountUp.vue'
import {countyLabel} from '@/domain/localizedElection'
import {computed,nextTick,ref,watch} from 'vue'
import {useRoute,useRouter} from 'vue-router'
import {MousePointerClick} from '@lucide/vue'
import {Card} from '@/components/ui/card'
import AppSelect from '@/components/common/AppSelect.vue'
import LensToggle from '@/components/common/LensToggle.vue'
import TaiwanMap from '@/components/map/TaiwanMap.vue'
import CountySections from '@/components/county/CountySections.vue'
import CouncilCandidatePreview from '@/components/council/CouncilCandidatePreview.vue'
import NationalSummary from '@/components/overview/NationalSummary.vue'
import {isLens,majorityParty,seatCounts,type Lens} from '@/domain/model'
import {metricKeys,metricValue,metricColor,type Metric} from '@/domain/mapMetrics'
import {PARTY_COLORS,partyName,partyShort} from '@/domain/parties'
import {t} from '@/i18n'
import {reveal} from '@/lib/reveal'
import {useElectionStore} from '@/stores/election'

const store=useElectionStore()
const route=useRoute(),router=useRouter()
const picked=ref<number|null>(null),hover=ref<number|null>(null)
const shown=computed(()=>hover.value??picked.value)
const colorBy=ref<'mayor'|'council'|Metric>('mayor')
const colorOptions=computed(()=>(['mayor',...metricKeys.slice(0,3),'council',...metricKeys.slice(3)] as const).map(k=>[k,t('overview.color.'+k)] as const))
const metric=computed(()=>colorBy.value==='mayor'||colorBy.value==='council'?null:colorBy.value)
const ceiling=computed(()=>metric.value==='mayorMargin'?30:100)
const palette=computed(()=>{const i=['dppShare','kmtShare','tppShare','otherShare'].indexOf(metric.value??'');return i>=0?PARTY_COLORS[i]:'#e6ae83'})
const value=(i:number)=>metric.value?metricValue(metric.value,store.data.rows[i],store.data.mayors[i],store.mode):null
const formatted=(i:number)=>{const n=value(i);return n===null?t('overview.metricMissing'):metric.value==='mayorComplete'?t(n===100?'overview.metricComplete':'overview.metricIncomplete'):n.toFixed(1)+(metric.value==='mayorMargin'?t('overview.metricPoints'):'%')}
const party=(i:number)=>colorBy.value==='mayor'?store.data.mayors[i][1]:majorityParty(seatCounts(store.data.rows[i],store.mode))
const fill=(i:number)=>metric.value?metricColor(value(i),ceiling.value,palette.value):PARTY_COLORS[party(i)]
const describe=(i:number)=>metric.value?countyLabel(store.counties[i])+' · '+t('overview.color.'+metric.value)+' '+formatted(i):colorBy.value==='mayor'?t('overview.describe.mayor',{county:countyLabel(store.counties[i]),name:store.data.mayors[i][0],party:partyName(store.data.mayors[i][1])}):t('overview.describe.council',{county:countyLabel(store.counties[i]),party:party(i)===4?t('overview.describe.tie'):partyName(party(i))})
const detail=()=>document.querySelector<HTMLElement>('[data-county-detail]')
const countyOptions=computed(()=>[['none',t('overview.chooseCounty')] as const,...store.counties.map((c,i)=>[String(i),countyLabel(c)] as const)])

// ?lens= is the source of truth on this page; a missing or invalid value is replaced by the current lens.
watch(()=>route.query.lens,q=>{if(isLens(q))store.lens=q;else router.replace({query:{...route.query,lens:store.lens}})},{immediate:true})
watch(()=>store.lens,l=>{if(route.query.lens!==l)router.replace({query:{...route.query,lens:l}})})
function select(i:number){picked.value=i;store.selected=i}
async function selectFromList(value:string){hover.value=null;if(value==='none'){picked.value=null;return}select(Number(value));await nextTick();reveal(detail()?.querySelector<HTMLElement>('[data-inspector-heading]')??null,false)}
// Reveal the relevant heading only when needed; keep focus on the segmented control.
async function setLens(l:Lens){
  store.lens=l
  await nextTick()
  const target=picked.value!==null
    ? detail()?.querySelector<HTMLElement>('[data-inspector-heading]')
    : document.querySelector<HTMLElement>(`[data-testid="overview-national"] [data-summary-heading="${l==='council'?'council':'mayor'}"]`)
  if(target)reveal(target,false)
}
</script>

<template>
  <div class="atlas-overview grid gap-5 lg:items-stretch">
    <Card class="atlas-map min-w-0 gap-3 p-4 md:p-5">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-serif text-2xl leading-tight tracking-tight md:text-3xl">{{ t('map.title.prefix') }}<span class="text-primary">{{ t('map.title.accent') }}</span><sup class="ml-1 text-sm text-muted-foreground tabular-nums">{{ t('app.year') }}</sup></h1>
          <p class="text-xs text-muted-foreground">{{ t('overview.subtitle') }}</p>
        </div>
        <AppSelect v-model="colorBy" :caption="t('overview.colorBy')" :label="t('overview.colorBy')" :options="colorOptions" />
      </div>
      <ul v-if="!metric" class="flex flex-wrap gap-x-3 gap-y-0.5 text-xs" :aria-label="t('map.legend')">
        <li v-for="i in [0,1,2,3,4]" :key="i" class="flex items-center gap-1.5"><i class="size-2 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" />{{ i===4&&colorBy==='council'?t('overview.legendTie'):partyShort(i) }}</li>
      </ul>
      <div v-else data-testid="metric-legend" class="grid gap-1 text-xs text-muted-foreground" :aria-label="t('map.legend')">
        <div class="flex flex-wrap items-baseline justify-between gap-x-3"><strong class="text-foreground">{{ t('overview.color.'+metric) }}</strong><span v-if="shown!==null">{{ countyLabel(store.counties[shown]) }} · <CountUp v-if="metric!=='mayorComplete'&&value(shown)!==null" :value="value(shown)!" :decimals="1" :suffix="metric==='mayorMargin'?t('overview.metricPoints'):'%'" :identity-key="shown+'|'+metric" :entrance="false" /><template v-else>{{ formatted(shown) }}</template></span></div>
        <div v-if="metric==='mayorComplete'" class="flex gap-3"><span>{{ t('overview.metricIncomplete') }}</span><span class="text-primary">{{ t('overview.metricComplete') }}</span></div>
        <template v-else><div class="h-2 rounded-full" :style="{background:'linear-gradient(90deg,#42363a,'+palette+')'}"/><div class="flex justify-between"><span>0{{ metric==='mayorMargin'?t('overview.metricPoints'):'%' }}</span><span>{{ ceiling }}{{ metric==='mayorMargin'?t('overview.metricPoints')+'+':'%' }}</span></div></template>
        <span>{{ t('overview.metricBasis') }}</span>
      </div>
      <!-- Phone: the map fits above the tab bar at rest; desktop: the sticky card fits the viewport. -->
      <div class="[&_svg[data-testid=map]]:max-h-[max(14rem,calc(100dvh-21rem-env(safe-area-inset-bottom)))] lg:[&_svg[data-testid=map]]:max-h-[calc(100dvh-13rem)]">
        <TaiwanMap v-model:lens="store.lens" lens-control details-target="[data-county-detail]" :paths="store.paths" :fill="fill" :describe="describe" :selected="picked??-1" :counties="store.counties" @select="select" @hover="hover=$event" @retry="store.loadMap()" @import="store.loadMap($event)" />
      </div>
    </Card>

    <div class="atlas-overview-stats grid min-w-0 content-start gap-5 lg:grid-rows-[auto_auto_1fr]">
      <LensToggle :model-value="store.lens" @update:model-value="setLens" />
      <NationalSummary :lens="store.lens" />
      <Card data-county-detail class="atlas-statistics min-w-0 scroll-mt-20 scroll-mb-24 gap-3 p-4 md:scroll-mb-4 md:p-5">
        <AppSelect :model-value="picked===null?'none':String(picked)" :label="t('county.select')" :caption="t('county.select')" :options="countyOptions" @update:model-value="selectFromList" />
        <template v-if="shown!==null">
          <div class="flex items-baseline justify-between gap-2">
            <h2 data-inspector-heading tabindex="-1" class="atlas-scroll-target font-serif text-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring">{{ countyLabel(store.counties[shown]) }}</h2>
            <small class="text-xs text-muted-foreground">{{ hover!==null&&hover!==picked?t('map.preview'):t('map.selected') }}</small>
          </div>
          <!-- Remount only on explicit selection, not hover or background refresh. -->
          <CountySections :key="picked ?? 'none'" :index="shown" :lens="store.lens" :preview="hover!==null" />
          <CouncilCandidatePreview v-if="store.lens!=='mayor'" :index="shown" :seats="seatCounts(store.data.rows[shown],store.mode)" :preview="hover!==null" load-on-mount />
        </template>
        <div v-else class="grid justify-items-center gap-2 py-6 text-center text-sm text-muted-foreground lg:flex-1 lg:content-center">
          <MousePointerClick class="size-6 text-primary" aria-hidden="true" />
          <p data-inspector-heading tabindex="-1" class="outline-none">{{ t('overview.empty') }}</p>
        </div>
      </Card>
    </div>
  </div>
</template>
