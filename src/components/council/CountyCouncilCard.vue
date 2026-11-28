<script setup lang="ts">
import {computed} from 'vue'
import {ArrowRight,ExternalLink} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {Card} from '@/components/ui/card'
import AppSelect from '@/components/common/AppSelect.vue'
import {PARTY_COLORS,PARTY_NAMES} from '@/domain/parties'
import {fmt,pct} from '@/domain/format'
import type {Row} from '@/domain/model'
const props=defineProps<{row:Row;seats:number[];counties:string[]}>()
const selected=defineModel<number>({required:true})
const emit=defineEmits<{people:[]}>()
const options=computed(()=>props.counties.map((c,i)=>[i,c] as const))
const majority=computed(()=>Math.floor(props.row[1]/2)+1)
</script>

<template>
  <Card data-county-detail class="scroll-mt-20 scroll-mb-24 gap-4 p-4 md:scroll-mb-4 md:p-5">
    <h2 class="text-sm font-semibold tracking-wide text-muted-foreground">縣市詳情</h2>
    <AppSelect v-model="selected" label="選擇縣市" :options="options" />
    <div class="flex items-end justify-between gap-2">
      <h3 data-inspector-heading tabindex="-1" class="font-serif text-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring">{{ row[0] }}</h3>
      <div class="font-serif text-4xl leading-none"><span class="count">{{ fmt(row[1]) }}</span><small class="ml-1 text-base text-muted-foreground">席</small></div>
    </div>
    <div>
      <p class="mb-1.5 text-xs text-muted-foreground">過半門檻 {{ majority }} 席</p>
      <div class="relative flex h-3 overflow-hidden rounded-full bg-track">
        <span v-for="(n,i) in seats" :key="i" class="h-full transition-[width] duration-500" :style="{width:pct(n,row[1]),background:PARTY_COLORS[i]}" />
        <span class="absolute inset-y-0 w-0.5 bg-foreground" :style="{left:pct(majority,row[1])}" title="過半門檻" />
      </div>
    </div>
    <ul class="grid gap-1 text-sm">
      <li v-for="(n,i) in seats" :key="i" class="flex items-center justify-between gap-2">
        <span class="flex items-center gap-2"><i class="size-2.5 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" />{{ PARTY_NAMES[i] }}</span>
        <b class="tabular-nums"><span class="count">{{ fmt(n) }}</span>席 <small class="font-normal text-muted-foreground">{{ pct(n,row[1]) }}</small></b>
      </li>
    </ul>
    <Button variant="secondary" class="h-11 w-full" @click="emit('people')">查看議員名錄<ArrowRight aria-hidden="true" /></Button>
    <a class="inline-flex min-h-11 items-center gap-1 text-sm text-primary underline-offset-4 hover:underline" :href="'https://www.poliwave.com/tw/live/local-2026-councils/'+row[6]+'?lang=zh-Hant'" target="_blank" rel="noopener">快照來源頁（Poliwave）<ExternalLink class="size-3.5" aria-hidden="true" /></a>
  </Card>
</template>
