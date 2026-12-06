<script setup lang="ts">
import ElectionSourceNotice from '@/components/common/ElectionSourceNotice.vue'
import RefreshButton from '@/components/common/RefreshButton.vue'
import RefreshFeedback from '@/components/common/RefreshFeedback.vue'
import {I18nT} from 'vue-i18n'
import CountUp from '@/components/common/CountUp.vue'
import {computed,ref,watch,nextTick} from 'vue'
import {useMediaQuery} from '@vueuse/core'
import {useDisplayStore} from '@/stores/display'
import {reveal} from '@/lib/reveal'
import {pageWindow,type Person} from '@/domain/model'
import {indexPeople,filterPeople,parsePageNumber,type PeopleStatus} from '@/domain/peopleSearch'
import {useRoute} from 'vue-router'
import {storeToRefs} from 'pinia'
import {Download,SearchX,X} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {Card} from '@/components/ui/card'
import {Input} from '@/components/ui/input'
import {Table,TableBody,TableCell,TableHead,TableHeader,TableRow} from '@/components/ui/table'
import AppSelect from '@/components/common/AppSelect.vue'
import {ToggleGroup,ToggleGroupItem} from '@/components/ui/toggle-group'
import CandidateName from '@/components/common/CandidateName.vue'
import OfficialCouncilResults from '@/components/council/OfficialCouncilResults.vue'
import {PARTY_COLORS,partyFilterOptions,partyShort} from '@/domain/parties'
import {currentLocale,t} from '@/i18n'
import {countyLabel,districtLabel,officialPartyLabel,personStatus} from '@/domain/localizedElection'
import {downloadElectionCsv} from '@/lib/csv'
import {useElectionStore} from '@/stores/election'
import {loadingState} from '@/lib/loadingPolicy'

const store=useElectionStore()
const {data,counties}=storeToRefs(store)
const route=useRoute()
const display=useDisplayStore(),wide=useMediaQuery('(min-width: 768px)')
const listView=computed(()=>display.directoryView==='list'||(display.directoryView!=='table'&&!wide.value))
const status=ref<PeopleStatus>('all')
const statuses=['all','elected','unsuccessful','pending'] as const
function setStatus(value:unknown){const next=statuses.find(s=>s===value);if(next)status.value=next}
const viewOptions=computed(()=>[['auto',t('people.viewAuto')],['list',t('people.viewList')],['table',t('people.viewTable')]] as const)
const initial=String(route.query.county??'')
const query=ref(''),county=ref(counties.value.includes(initial)?initial:'all'),party=ref('all'),sort=ref('region')
const countyOptions=computed(()=>[['all',t('filter.allCounties')] as const,...counties.value.map(c=>[c,countyLabel(c)] as const)])
const sortOptions=computed(()=>[['region',t('sort.region')],['vote',t('sort.vote')],['rate',t('sort.rate')]] as const)
const partyOptions=computed(()=>partyFilterOptions())
const sortedPeople=computed(()=>{
 const aliases=new Map<string,string[]>()
 return indexPeople(data.value.people,sort.value,currentLocale(),p=>{
  const key=p[0]+'\u0000'+p[1]
  let labels=aliases.get(key)
  if(!labels){labels=[countyLabel(p[0]),districtLabel(p[1])];aliases.set(key,labels)}
  return labels
 })
})
const people=computed(()=>filterPeople(sortedPeople.value,query.value,county.value,party.value,status.value))
const page=ref(1)
const visiblePeople=computed(()=>pageWindow(people.value,page.value,100))
const directoryLoading=computed(()=>loadingState({hasData:!!data.value.people.length||store.councilReceived>0,pending:store.busy,failed:!!store.mayorFail})==='loading')
// Reuse the actual list/table markup and its responsive typography. Placeholder rows are never part of data, search or CSV.
const placeholderPeople:Person[]=Array.from({length:4},(_,i):Person=>['—','——','—'.repeat(4+i),4,null,null,'—',undefined,'pending'])
const directoryRows=computed(()=>directoryLoading.value?placeholderPeople:visiblePeople.value.items)
const districtStart=(p:Person,i:number)=>!directoryLoading.value&&sort.value==='region'&&(i===0||visiblePeople.value.items[i-1]?.[0]!==p[0]||visiblePeople.value.items[i-1]?.[1]!==p[1])
const pageInput=ref('1'),heading=ref<HTMLElement|null>(null)
const validPage=computed(()=>parsePageNumber(pageInput.value,visiblePeople.value.pages))
watch([query,county,party,sort,status],()=>{page.value=1;pageInput.value='1'})
watch(()=>visiblePeople.value.page,n=>{page.value=n;pageInput.value=String(n)})
async function go(n:number|null){
 if(n===null||n<1||n>visiblePeople.value.pages)return
 page.value=n;pageInput.value=String(n)
 await nextTick();reveal(heading.value,false)
}
function clearSearch(event:MouseEvent){
 query.value=''
 ;(event.currentTarget as HTMLElement).parentElement?.querySelector('input')?.focus()
}
const clear=()=>{query.value='';county.value='all';party.value='all';status.value='all';sort.value='region'}
function csv(){
 const header=['county','district','name','party','votes','rate','status'].map(key=>t('col.'+key))
 const countyIndices=new Map(counties.value.map((name,i)=>[name,i]))
 downloadElectionCsv('people',header,people.value.flatMap(person=>{
  const {time,sourceKey}=store.csvObservation('candidate',countyIndices.get(person[0])??-1,person[1])
  if(!time)return []
  return [[[countyLabel(person[0]),districtLabel(person[1]),person[2],officialPartyLabel(person[3],person[7]),
   person[4],person[5],person[8]?t('people.officialStatus.'+person[8]):null],time,sourceKey] as const]
 }),store.liveState)
}
</script>

<template>
  <Card class="min-w-0 gap-4 p-4 md:p-6">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div><h1 class="font-serif text-3xl">{{ t('people.title') }}</h1><p class="text-sm text-muted-foreground"><I18nT keypath="people.count" tag="span"><template #n><CountUp :value="data.people.length" :entrance="false" /></template></I18nT></p></div>
      <Button variant="outline" class="h-11" @click="csv"><Download aria-hidden="true" />{{ t('common.csv') }}</Button>
    </div>
    <ElectionSourceNotice />
    <div class="flex flex-wrap items-end gap-2">
      <div class="relative min-w-0 flex-1 basis-56">
        <Input v-model="query" :aria-label="t('people.searchLabel')" :placeholder="t('people.searchPlaceholder')" class="h-11 w-full pr-12" />
        <button v-if="query" type="button" :aria-label="t('common.clearSearch')" class="absolute inset-y-0 right-0 grid size-11 place-items-center rounded-md text-muted-foreground hover:text-foreground" @click="clearSearch"><X class="size-4" aria-hidden="true" /></button>
      </div>
      <AppSelect v-model="county" :label="t('col.county')" :options="countyOptions" :short-label="county==='all'?t('compactSelect.allCounties'):countyLabel(county,true)" />
      <AppSelect v-model="party" :label="t('col.party')" :options="partyOptions" :short-label="party==='all'?undefined:partyShort(Number(party))" />
      <AppSelect v-model="sort" :label="t('sort.label')" :options="sortOptions" :short-label="sort==='region'?t('compactSelect.sortRegion'):undefined" />
    </div>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <ToggleGroup type="single" layout="wrap" :aria-label="t('people.statusFilter')" :model-value="status" @update:model-value="setStatus">
        <ToggleGroupItem v-for="s in statuses" :key="s" :value="s">{{ t('people.status.'+s) }}</ToggleGroupItem>
      </ToggleGroup>
      <AppSelect v-model="display.directoryView" :label="t('people.view')" :options="viewOptions" />
    </div>
    <OfficialCouncilResults :county="county" />
    <h2 v-live-cue="{scope:JSON.stringify([county,party,status,query,sort,page]),value:visiblePeople.items.map(p=>JSON.stringify([p[0],p[1],p[2],p[3]])).join(','),revision:store.dataRevision,kind:'roster'}" ref="heading" class="atlas-section atlas-scroll-target pt-4 font-semibold">{{ t('people.resultsTitle') }}</h2>
    <p class="text-sm text-muted-foreground" aria-live="polite"><span v-if="directoryLoading">{{ t('people.officialLoading') }}</span><I18nT v-else keypath="people.matched" tag="span"><template #n><CountUp :value="people.length" :identity-key="JSON.stringify([query,county,party,status])" :entrance="false" /></template></I18nT></p>
    <div v-if="!people.length&&!directoryLoading" data-testid="directory-empty" role="status" class="grid min-h-40 justify-items-center content-center gap-2 rounded-lg border border-dashed p-4 text-center sm:p-6">
      <SearchX class="size-8 text-muted-foreground" aria-hidden="true" />
      <strong>{{ t(data.people.length?'people.empty.title':'people.empty.unavailable') }}</strong>
      <p class="text-sm text-muted-foreground">{{ t(data.people.length?'people.empty.hint':'people.empty.sourceHint') }}</p>
      <Button v-if="data.people.length" variant="outline" class="h-11" @click="clear">{{ t('people.empty.clear') }}</Button>
      <RefreshButton v-else variant="outline" :label="t('map.missing.retry')" />
    </div>
    <ul v-else-if="listView" :key="directoryLoading?'loading-list':'ready-list'" v-loading-reveal="directoryLoading" data-testid="directory-list" :aria-busy="directoryLoading" class="grid min-w-0 divide-y" :class="{'atlas-loading-group':directoryLoading}">
      <li v-for="(p,i) in directoryRows" :data-loading-row="directoryLoading||undefined" :aria-hidden="directoryLoading||undefined" v-memo="[p,i,sort,districtStart(p,i),currentLocale(),directoryLoading]" v-live-rank="i" :key="JSON.stringify([p[0],p[1],p[2],p[3]])" class="atlas-directory-row grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 px-2 py-3">
        <div v-if="districtStart(p,i)" data-testid="directory-district-heading" class="col-span-2 mb-1 border-b pb-1 text-xs font-medium text-muted-foreground">{{ t('people.districtGroup',{county:countyLabel(p[0]),district:districtLabel(p[1])}) }}</div>
        <div class="grid min-w-0 gap-1">
          <CandidateName data-loading-part :name="p[2]" :result="p[8]==='elected'||p[8]==='reserved'?p[8]:undefined" class="font-semibold" />
          <span v-if="sort!=='region'" data-loading-part class="text-xs text-muted-foreground">{{ countyLabel(p[0]) }} · {{ districtLabel(p[1]) }}</span>
          <span data-loading-part class="break-words text-xs" :style="{color:PARTY_COLORS[p[3]]}">{{ officialPartyLabel(p[3],p[7]) }}</span>
          <span v-if="p[8]!=='elected'" data-loading-part class="text-xs text-muted-foreground">{{ personStatus(p) }}</span>
        </div>
        <div class="text-right tabular-nums"><strong data-loading-part class="text-lg"><CountUp v-if="p[5]!==null" :value="p[5]" :entrance="false" suffix="%" /><span v-else>—</span></strong><p data-loading-part class="text-xs text-muted-foreground"><CountUp v-if="p[4]!==null" :value="p[4]" :entrance="false" /><span v-else>—</span> {{ t('unit.vote') }}</p></div>
      </li>
    </ul>
    <div v-else :key="directoryLoading?'loading-table':'ready-table'" v-loading-reveal="directoryLoading" data-testid="directory-table" :aria-busy="directoryLoading" class="min-w-0 rounded-lg border" :class="{'atlas-loading-group':directoryLoading}">
      <Table role="region" tabindex="0" :aria-label="t('people.tableLabel')" class="min-w-[640px]">
        <TableHeader><TableRow><TableHead>{{ t('col.county') }}</TableHead><TableHead>{{ t('col.district') }}</TableHead><TableHead>{{ t('col.name') }}</TableHead><TableHead>{{ t('col.party') }}</TableHead><TableHead class="text-right">{{ t('col.votes') }}</TableHead><TableHead class="text-right">{{ t('col.rate') }}</TableHead><TableHead>{{ t('col.status') }}</TableHead></TableRow></TableHeader>
        <TableBody>
          <TableRow v-for="(p,i) in directoryRows" :data-loading-row="directoryLoading||undefined" :aria-hidden="directoryLoading||undefined" class="atlas-directory-row" v-memo="[p,i,currentLocale(),directoryLoading]" v-live-rank="i" :key="JSON.stringify([p[0],p[1],p[2],p[3]])">
            <TableCell><span data-loading-part>{{ countyLabel(p[0]) }}</span></TableCell><TableCell><span data-loading-part>{{ districtLabel(p[1]) }}</span></TableCell><TableCell class="font-semibold"><CandidateName data-loading-part :name="p[2]" :result="p[8]==='elected'||p[8]==='reserved'?p[8]:undefined" /></TableCell>
            <TableCell :style="{color:PARTY_COLORS[p[3]]}"><span data-loading-part>{{ officialPartyLabel(p[3],p[7]) }}</span></TableCell>
            <TableCell class="text-right tabular-nums"><span data-loading-part><CountUp v-if="p[4]!==null" :value="p[4]" :entrance="false" /><span v-else>—</span></span></TableCell><TableCell class="text-right tabular-nums"><span data-loading-part><CountUp v-if="p[5]!==null" :value="p[5]" :entrance="false" suffix="%" /><span v-else>—</span></span></TableCell><TableCell><span data-loading-part v-if="p[8]!=='elected'">{{ personStatus(p) }}</span></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
    <form v-if="people.length" class="grid justify-items-center gap-2" :aria-label="t('people.pagination')" @submit.prevent="go(validPage)">
      <span data-testid="directory-page-status" class="text-sm tabular-nums" aria-live="polite">{{ t('people.page',{page:visiblePeople.page,total:visiblePeople.pages}) }}</span>
      <div class="flex flex-wrap items-center justify-center gap-2">
        <Button type="button" variant="outline" class="h-11" :disabled="visiblePeople.page===1" @click="go(visiblePeople.page-1)">{{ t('people.previous') }}</Button>
        <Input :model-value="pageInput" @update:model-value="pageInput=String($event)" type="text" inputmode="numeric" enterkeyhint="go" autocomplete="off" :aria-label="t('people.pageInput')" :aria-invalid="validPage===null" aria-describedby="directory-page-hint" class="h-11 w-20 text-center tabular-nums" />
        <span class="text-xs text-muted-foreground tabular-nums">/ {{ visiblePeople.pages }}</span>
        <Button type="submit" variant="outline" class="h-11" :disabled="validPage===null">{{ t('people.jump') }}</Button>
        <Button type="button" variant="outline" class="h-11" :disabled="visiblePeople.page===visiblePeople.pages" @click="go(visiblePeople.page+1)">{{ t('people.next') }}</Button>
      </div>
      <p id="directory-page-hint" :class="validPage===null?'text-xs text-muted-foreground':'sr-only'" role="status">{{ t('people.pageRange',{total:visiblePeople.pages}) }}</p>
    </form>
  <RefreshFeedback />
  </Card>
</template>
