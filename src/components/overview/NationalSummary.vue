<script setup lang="ts">
import {computed,ref} from 'vue'
import {Card} from '@/components/ui/card'
import SeatDonut from '@/components/charts/SeatDonut.vue'
import {mayorSeatCounts,totals} from '@/domain/model'
import {PARTY_COLORS,SHORT_LABELS} from '@/domain/parties'
import {fmt,pct} from '@/domain/format'
import {useElectionStore} from '@/stores/election'
// Overview national summary: council seats (donut) beside mayors by party (confirmed vs leading).
const store=useElectionStore()
const seats=computed(()=>totals(store.data.rows,store.mode))
const confirmed=computed(()=>mayorSeatCounts(store.data.mayors,2))
const leading=computed(()=>mayorSeatCounts(store.data.mayors,3))
const done=computed(()=>store.data.mayors.length-confirmed.value[4])
const hover=ref<number|null>(null),picked=ref<number|null>(null)
const pick=(i:number)=>{picked.value=picked.value===i?null:i}
</script>

<template>
  <div data-testid="overview-national" class="grid gap-4 sm:grid-cols-2">
    <Card class="min-w-0 gap-2 p-4">
      <h2 class="text-sm font-semibold tracking-wide text-muted-foreground">全國議員席次</h2>
      <div class="mx-auto w-52 max-w-full"><SeatDonut :values="seats" :labels="SHORT_LABELS" :colors="PARTY_COLORS" :active="hover??picked" :selected="picked" @preview="hover=$event" @select="pick" /></div>
      <ul class="flex flex-wrap justify-center gap-x-3 gap-y-0.5 text-xs">
        <li v-for="i in [1,0,2,3,4]" :key="i" class="flex items-center gap-1.5 whitespace-nowrap">
          <i class="size-2 shrink-0 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" />{{ SHORT_LABELS[i] }}
          <b class="tabular-nums">{{ fmt(seats[i]) }}</b>
        </li>
      </ul>
    </Card>
    <Card class="min-w-0 gap-3 p-4">
      <div class="flex items-baseline justify-between gap-2">
        <h2 class="text-sm font-semibold tracking-wide text-muted-foreground">全國縣市長</h2>
        <small class="text-xs text-muted-foreground">開票完成 <b class="text-foreground tabular-nums">{{ done }}</b> / {{ store.data.mayors.length }}</small>
      </div>
      <ul class="grid gap-2.5 text-sm">
        <li v-for="i in [1,0,2,3]" :key="i" class="grid gap-1">
          <div class="flex items-center justify-between gap-2">
            <span class="flex min-w-0 items-center gap-1.5"><i class="size-2.5 shrink-0 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" /><span class="truncate">{{ SHORT_LABELS[i] }}</span></span>
            <span class="whitespace-nowrap text-xs text-muted-foreground" :aria-label="'確定 '+confirmed[i]+'，含領先 '+leading[i]"><b class="text-sm text-foreground tabular-nums">{{ confirmed[i] }}</b> / {{ leading[i] }}</span>
          </div>
          <div class="relative h-1.5 overflow-hidden rounded-full bg-track" aria-hidden="true">
            <span class="absolute inset-y-0 left-0 opacity-45" :style="{width:pct(leading[i],store.data.mayors.length),background:PARTY_COLORS[i]}" />
            <span class="absolute inset-y-0 left-0" :style="{width:pct(confirmed[i],store.data.mayors.length),background:PARTY_COLORS[i]}" />
          </div>
        </li>
      </ul>
      <small class="mt-auto text-xs text-muted-foreground">確定 / 含領先：實色為開票完成，淡色為目前領先。</small>
    </Card>
  </div>
</template>
