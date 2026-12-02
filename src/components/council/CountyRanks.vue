<script setup lang="ts">
import {countyLabel} from '@/domain/localizedElection'
import CountUp from '@/components/common/CountUp.vue'
import {computed,ref} from 'vue'
import {Card} from '@/components/ui/card'
import {Table,TableBody,TableCell,TableHead,TableHeader,TableRow} from '@/components/ui/table'
import AppSelect from '@/components/common/AppSelect.vue'
import {PARTY_COLORS,partyNames} from '@/domain/parties'
import {t} from '@/i18n'
import {pct} from '@/domain/format'
import type {Row} from '@/domain/model'
const props=defineProps<{rows:Row[];seats:number[][];selected:number;loading?:boolean}>()
const emit=defineEmits<{select:[number]}>()
const sort=ref('region')
const names=computed(()=>partyNames())
const sortOptions=computed(()=>[['region',t('sort.region')],...names.value.map((n,i)=>[String(i),t('filter.share',{party:n})] as const)] as const)
const ranks=computed(()=>props.rows.map((r,i)=>({r,i,v:props.seats[i]})).sort((a,b)=>sort.value==='region'?0:b.v[+sort.value]/b.r[1]-a.v[+sort.value]/a.r[1]))
</script>

<template>
  <Card v-loading-reveal="!!loading" :class="{'atlas-loading-group':loading}" :data-loading-large="loading||undefined" :aria-busy="loading||undefined" class="min-w-0 gap-4 p-4 md:p-5">
    <div class="flex flex-wrap items-center justify-between gap-3"><h2 class="font-semibold">{{ t('ranks.title') }}</h2><AppSelect v-model="sort" :label="t('sort.label')" :options="sortOptions" /></div>
    <ul role="list" :aria-label="t('ranks.legend')" class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      <li v-for="(name,i) in names" :key="i" class="flex items-center gap-1.5"><i class="size-2.5 shrink-0 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" />{{ name }}</li>
    </ul>
    <p v-if="loading" role="status" class="text-xs text-muted-foreground">{{ t('people.officialLoading') }}</p>
    <div class="grid gap-1">
      <button v-for="(x,rank) in ranks" :key="x.i" v-live-rank="rank" data-loading-rank type="button" :aria-pressed="x.i===selected" :aria-label="loading?countyLabel(x.r[0])+' · '+t('columns.total',{n:x.r[1]}):t('ranks.rowLabel',{county:countyLabel(x.r[0]),total:x.r[1],breakdown:x.v.map((n,i)=>t('ranks.segmentTitle',{party:names[i],n,pct:pct(n,x.r[1])})).join('、')})"
        class="grid min-h-11 grid-cols-[4rem_minmax(0,1fr)_3.25rem] items-center gap-2 rounded-lg px-2 sm:grid-cols-[4.5rem_minmax(0,1fr)_3.5rem] sm:gap-3 text-left text-sm transition-colors hover:bg-secondary aria-pressed:bg-secondary aria-pressed:ring-1 aria-pressed:ring-primary/60"
        @click="emit('select',x.i)">
        <span class="min-w-0 break-words">{{ countyLabel(x.r[0],true) }}</span>
        <span v-data-reveal v-live-geometry  :class="{'atlas-loading-shape':loading}" class="atlas-stacked-reveal flex h-6 min-w-0 overflow-hidden rounded-md bg-track" aria-hidden="true">
          <template v-if="!loading"><span v-for="(n,i) in x.v" :key="i" class="atlas-rank-segment flex items-center justify-center overflow-hidden text-[.65rem] font-semibold text-background" :style="{flexGrow:n,background:PARTY_COLORS[i]}" :title="t('ranks.segmentTitle',{party:names[i],n,pct:pct(n,x.r[1])})"><span data-rank-label class="atlas-rank-label"><CountUp :value="x.r[1]?n/x.r[1]*100:0" :decimals="1" suffix="%" /></span></span></template>
        </span>
        <b class="text-right tabular-nums"><CountUp :value="x.r[1]" /> {{ t('unit.seat') }}</b>
      </button>
    </div>
    <div class="min-w-0 rounded-lg border">
      <Table role="region" tabindex="0" :aria-label="t('ranks.tableLabel')" class="min-w-[640px]">
        <TableHeader><TableRow><TableHead>{{ t('col.county') }}</TableHead><TableHead>{{ t('col.seatsShort') }}</TableHead><TableHead v-for="n in names" :key="n">{{ n }}</TableHead></TableRow></TableHeader>
        <TableBody>
          <TableRow v-for="(x,rank) in ranks" :key="x.i" v-live-rank="rank">
            <TableHead scope="row" class="text-foreground">{{ countyLabel(x.r[0]) }}</TableHead>
            <TableCell><CountUp :value="x.r[1]" :entrance="false" /></TableCell>
            <TableCell v-for="(n,i) in x.v" :key="i"><b :style="{color:PARTY_COLORS[i]}"><CountUp :loading="loading&&i!==4" :value="n" /></b><small class="block text-muted-foreground"><CountUp v-if="x.r[1]" :loading="loading&&i!==4" :value="x.r[1]?n/x.r[1]*100:0" :decimals="1" suffix="%" /><span v-else>—</span></small></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </Card>
</template>
