<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {pageWindow} from '@/domain/model'
import {useRoute} from 'vue-router'
import {storeToRefs} from 'pinia'
import {Download,SearchX} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {Card} from '@/components/ui/card'
import {Input} from '@/components/ui/input'
import {Table,TableBody,TableCell,TableHead,TableHeader,TableRow} from '@/components/ui/table'
import AppSelect from '@/components/common/AppSelect.vue'
import CandidateName from '@/components/common/CandidateName.vue'
import OfficialCouncilResults from '@/components/council/OfficialCouncilResults.vue'
import {PARTY_COLORS,partyFilterOptions,partyName} from '@/domain/parties'
import {currentLocale,t} from '@/i18n'
import {fmt} from '@/domain/format'
import {downloadCsv} from '@/lib/csv'
import {useElectionStore} from '@/stores/election'

const {data,counties}=storeToRefs(useElectionStore())
const route=useRoute()
const initial=String(route.query.county??'')
const query=ref(''),county=ref(counties.value.includes(initial)?initial:'all'),party=ref('all'),sort=ref('region')
const countyOptions=computed(()=>[['all',t('filter.allCounties')] as const,...counties.value.map(c=>[c,c] as const)])
const sortOptions=computed(()=>[['region',t('sort.region')],['vote',t('sort.vote')],['rate',t('sort.rate')]] as const)
const partyOptions=computed(()=>partyFilterOptions())
const sortedPeople=computed(()=>{
 const collator=new Intl.Collator(currentLocale())
 return [...data.value.people].sort((a,b)=>sort.value==='vote'?(b[4]??-1)-(a[4]??-1):sort.value==='rate'?(b[5]??-1)-(a[5]??-1):collator.compare(a[0],b[0])||collator.compare(a[1],b[1]))
})
const people=computed(()=>{
 const search=query.value.trim(),selectedCounty=county.value,selectedParty=party.value
 return sortedPeople.value.filter(p=>(selectedCounty==='all'||p[0]===selectedCounty)&&(selectedParty==='all'||p[3]===+selectedParty)&&(!search||[p[0],p[1],p[2]].join(' ').includes(search)))
})
const page=ref(1)
const visiblePeople=computed(()=>pageWindow(people.value,page.value,100))
watch([query,county,party,sort],()=>{page.value=1})
watch(()=>visiblePeople.value.page,n=>{page.value=n})
const clear=()=>{query.value='';county.value='all';party.value='all'}
const csv=()=>downloadCsv('election-people.csv',[[t('col.county'),t('col.district'),t('col.name'),t('col.party'),t('col.votes'),t('col.rate'),t('col.status')],...people.value.map(p=>[p[0],p[1],p[2],p[7]??partyName(p[3]),p[4],p[5],p[6]])])
</script>

<template>
  <Card class="min-w-0 gap-4 p-4 md:p-6">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div><h1 class="font-serif text-3xl">{{ t('people.title') }}</h1><p class="text-sm text-muted-foreground">{{ t('people.count',{n:data.people.length}) }}</p></div>
      <Button variant="outline" class="h-11" @click="csv"><Download aria-hidden="true" />{{ t('common.csv') }}</Button>
    </div>
    <div class="flex flex-wrap items-end gap-2">
      <Input v-model="query" :aria-label="t('people.searchLabel')" :placeholder="t('people.searchPlaceholder')" class="h-11 min-w-0 flex-1 basis-56" />
      <AppSelect v-model="county" :label="t('col.county')" :options="countyOptions" />
      <AppSelect v-model="party" :label="t('col.party')" :options="partyOptions" />
      <AppSelect v-model="sort" :label="t('sort.label')" :options="sortOptions" />
    </div>
    <OfficialCouncilResults :county="county" />
    <h2 class="atlas-section pt-4 font-semibold">{{ t('people.resultsTitle') }}</h2>
    <p class="text-sm text-muted-foreground" aria-live="polite">{{ t('people.matched',{n:people.length}) }}</p>
    <div v-if="!people.length" role="status" class="grid justify-items-center gap-2 rounded-xl border border-dashed p-8 text-center">
      <SearchX class="size-8 text-muted-foreground" aria-hidden="true" />
      <strong>{{ t('people.empty.title') }}</strong>
      <p class="text-sm text-muted-foreground">{{ t('people.empty.hint') }}</p>
      <Button variant="outline" class="h-11" @click="clear">{{ t('people.empty.clear') }}</Button>
    </div>
    <div v-else class="min-w-0 rounded-lg border">
      <Table role="region" tabindex="0" :aria-label="t('people.tableLabel')" class="min-w-[640px]">
        <TableHeader><TableRow><TableHead>{{ t('col.county') }}</TableHead><TableHead>{{ t('col.district') }}</TableHead><TableHead>{{ t('col.name') }}</TableHead><TableHead>{{ t('col.party') }}</TableHead><TableHead class="text-right">{{ t('col.votes') }}</TableHead><TableHead class="text-right">{{ t('col.rate') }}</TableHead><TableHead>{{ t('col.status') }}</TableHead></TableRow></TableHeader>
        <TableBody>
          <TableRow v-for="(p,i) in visiblePeople.items" :key="p[0]+p[1]+p[2]+i">
            <TableCell>{{ p[0] }}</TableCell><TableCell>{{ p[1] }}</TableCell><TableCell class="font-semibold"><CandidateName :name="p[2]" :result="p[8]==='elected'||p[8]==='reserved'?p[8]:undefined" /></TableCell>
            <TableCell :style="{color:PARTY_COLORS[p[3]]}">{{ p[7]??partyName(p[3]) }}</TableCell>
            <TableCell class="text-right tabular-nums">{{ fmt(p[4]) }}</TableCell><TableCell class="text-right tabular-nums">{{ p[5]===null?'—':p[5]+'%' }}</TableCell><TableCell>{{ p[6] }}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
    <div v-if="visiblePeople.pages>1" class="flex flex-wrap items-center justify-center gap-2" :aria-label="t('people.pagination')">
      <Button variant="outline" class="h-11" :disabled="visiblePeople.page===1" @click="page=visiblePeople.page-1">{{ t('people.previous') }}</Button>
      <span class="text-sm tabular-nums" aria-live="polite">{{ t('people.page',{page:visiblePeople.page,total:visiblePeople.pages}) }}</span>
      <Button variant="outline" class="h-11" :disabled="visiblePeople.page===visiblePeople.pages" @click="page=visiblePeople.page+1">{{ t('people.next') }}</Button>
    </div>
  </Card>
</template>
