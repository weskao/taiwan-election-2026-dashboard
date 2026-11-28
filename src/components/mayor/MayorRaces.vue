<script setup lang="ts">
import {computed,ref} from 'vue'
import {Card} from '@/components/ui/card'
import AppSelect from '@/components/common/AppSelect.vue'
import {PARTY_COLORS,PARTY_FILTER_OPTIONS,PARTY_NAMES} from '@/domain/parties'
import {fmt,mayorStatus} from '@/domain/format'
import type {Mayor} from '@/domain/model'
const props=defineProps<{mayors:Mayor[];counties:string[]}>()
const filter=ref('all'),sort=ref('region')
const sortOptions=[['region','縣市排序'],['margin','票差最小'],['rate','得票率最高']] as const
const races=computed(()=>props.mayors.map((m,i)=>({m,i}))
 .filter(x=>filter.value==='all'||x.m[1]===+filter.value||x.m[5]===+filter.value)
 .sort((a,b)=>sort.value==='margin'?(a.m[2]-a.m[6])-(b.m[2]-b.m[6]):sort.value==='rate'?b.m[3]-a.m[3]:0))
const candidates=(m:Mayor)=>[{name:m[0],party:m[1],votes:m[2],rate:m[3]},{name:m[4],party:m[5],votes:m[6],rate:m[7]}]
</script>

<template>
  <Card class="min-w-0 gap-4 p-4 md:p-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="font-semibold">首長候選人票數比較</h2>
      <div class="flex flex-wrap gap-2"><AppSelect v-model="filter" label="政黨篩選" :options="PARTY_FILTER_OPTIONS" /><AppSelect v-model="sort" label="排序" :options="sortOptions" /></div>
    </div>
    <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <article v-for="x in races" :key="x.i" data-testid="race" class="grid gap-3 rounded-xl border bg-background/40 p-3">
        <div class="flex items-center justify-between gap-2"><h3 class="font-serif text-lg">{{ counties[x.i] }}</h3><small class="text-xs" :class="x.m[8]?'text-primary':'text-muted-foreground'">{{ mayorStatus(x.m[8]) }}</small></div>
        <div v-for="(c,j) in candidates(x.m)" :key="j" class="grid gap-1">
          <div class="flex justify-between gap-2 text-sm"><b class="truncate">{{ c.name }} <small class="font-normal text-muted-foreground">{{ PARTY_NAMES[c.party] }}</small></b><b class="tabular-nums">{{ c.rate }}%</b></div>
          <div class="h-1.5 overflow-hidden rounded-full bg-track"><span class="block h-full rounded-full transition-[width] duration-500" :style="{width:Math.min(100,c.rate)+'%',background:PARTY_COLORS[c.party]}" /></div>
          <small class="text-xs text-muted-foreground tabular-nums">{{ fmt(c.votes) }} 票</small>
        </div>
        <small class="border-t pt-2 text-xs text-muted-foreground">票差 {{ fmt(x.m[2]-x.m[6]) }} 票</small>
      </article>
    </div>
  </Card>
</template>
