<script setup lang="ts">
import {computed,ref} from 'vue'
import {useRoute} from 'vue-router'
import {storeToRefs} from 'pinia'
import {Download,SearchX} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {Card} from '@/components/ui/card'
import {Input} from '@/components/ui/input'
import {Table,TableBody,TableCell,TableHead,TableHeader,TableRow} from '@/components/ui/table'
import AppSelect from '@/components/common/AppSelect.vue'
import {PARTY_COLORS,PARTY_FILTER_OPTIONS,PARTY_NAMES} from '@/domain/parties'
import {fmt} from '@/domain/format'
import {downloadCsv} from '@/lib/csv'
import {useElectionStore} from '@/stores/election'

const {data,counties}=storeToRefs(useElectionStore())
const route=useRoute()
const initial=String(route.query.county??'')
const query=ref(''),county=ref(counties.value.includes(initial)?initial:'all'),party=ref('all'),sort=ref('region')
const countyOptions=computed(()=>[['all','全部縣市'] as const,...counties.value.map(c=>[c,c] as const)])
const sortOptions=[['region','縣市排序'],['vote','票數排序'],['rate','得票率排序']] as const
const people=computed(()=>data.value.people
 .filter(p=>(county.value==='all'||p[0]===county.value)&&(party.value==='all'||p[3]===+party.value)&&p.slice(0,3).join(' ').includes(query.value.trim()))
 .sort((a,b)=>sort.value==='vote'?(b[4]??-1)-(a[4]??-1):sort.value==='rate'?(b[5]??-1)-(a[5]??-1):a[0].localeCompare(b[0],'zh-TW')||a[1].localeCompare(b[1],'zh-TW')))
const clear=()=>{query.value='';county.value='all';party.value='all'}
const csv=()=>downloadCsv('election-people.csv',[['縣市','選區','姓名','政黨','票數','得票率','狀態'],...people.value.map(p=>[p[0],p[1],p[2],PARTY_NAMES[p[3]],p[4],p[5],p[6]])])
</script>

<template>
  <Card class="min-w-0 gap-4 p-4 md:p-6">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div><h1 class="font-serif text-3xl">議員名錄</h1><p class="text-sm text-muted-foreground">已收錄 {{ data.people.length }} 筆內建快照；非完整正式名單。</p></div>
      <Button variant="outline" class="h-11" @click="csv"><Download aria-hidden="true" />CSV</Button>
    </div>
    <div class="flex flex-wrap items-end gap-2">
      <Input v-model="query" aria-label="姓名或選區搜尋" placeholder="搜尋姓名、縣市、選區" class="h-11 min-w-0 flex-1 basis-56" />
      <AppSelect v-model="county" label="縣市" :options="countyOptions" />
      <AppSelect v-model="party" label="政黨" :options="PARTY_FILTER_OPTIONS" />
      <AppSelect v-model="sort" label="排序" :options="sortOptions" />
    </div>
    <p class="text-sm text-muted-foreground" aria-live="polite">符合 {{ people.length }} 筆；「—」代表未取得。</p>
    <div v-if="!people.length" role="status" class="grid justify-items-center gap-2 rounded-xl border border-dashed p-8 text-center">
      <SearchX class="size-8 text-muted-foreground" aria-hidden="true" />
      <strong>沒有符合條件的資料</strong>
      <p class="text-sm text-muted-foreground">請嘗試其他姓名、選區或政黨。</p>
      <Button variant="outline" class="h-11" @click="clear">清除篩選</Button>
    </div>
    <div v-else tabindex="0" aria-label="議員名錄，可水平捲動" class="rounded-lg border">
      <Table class="min-w-[640px]">
        <TableHeader><TableRow><TableHead>縣市</TableHead><TableHead>選區</TableHead><TableHead>姓名</TableHead><TableHead>政黨</TableHead><TableHead class="text-right">票數</TableHead><TableHead class="text-right">得票率</TableHead><TableHead>狀態</TableHead></TableRow></TableHeader>
        <TableBody>
          <TableRow v-for="(p,i) in people" :key="i">
            <TableCell>{{ p[0] }}</TableCell><TableCell>{{ p[1] }}</TableCell><TableCell class="font-semibold">{{ p[2] }}</TableCell>
            <TableCell :style="{color:PARTY_COLORS[p[3]]}">{{ PARTY_NAMES[p[3]] }}</TableCell>
            <TableCell class="text-right tabular-nums">{{ fmt(p[4]) }}</TableCell><TableCell class="text-right tabular-nums">{{ p[5]===null?'—':p[5]+'%' }}</TableCell><TableCell>{{ p[6] }}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </Card>
</template>
