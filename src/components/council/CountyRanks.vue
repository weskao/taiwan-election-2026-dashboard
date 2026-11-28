<script setup lang="ts">
import {computed,ref} from 'vue'
import {Card} from '@/components/ui/card'
import {Table,TableBody,TableCell,TableHead,TableHeader,TableRow} from '@/components/ui/table'
import AppSelect from '@/components/common/AppSelect.vue'
import {PARTY_COLORS,PARTY_NAMES} from '@/domain/parties'
import {pct} from '@/domain/format'
import type {Row} from '@/domain/model'
const props=defineProps<{rows:Row[];seats:number[][];selected:number}>()
const emit=defineEmits<{select:[number]}>()
const sort=ref('region')
const sortOptions=[['region','縣市排序'],...PARTY_NAMES.map((n,i)=>[String(i),n+'佔比'] as const)] as const
const ranks=computed(()=>props.rows.map((r,i)=>({r,i,v:props.seats[i]})).sort((a,b)=>sort.value==='region'?0:b.v[+sort.value]/b.r[1]-a.v[+sort.value]/a.r[1]))
</script>

<template>
  <Card class="min-w-0 gap-4 p-4 md:p-5">
    <div class="flex flex-wrap items-center justify-between gap-3"><h2 class="font-semibold">各縣市席次比較</h2><AppSelect v-model="sort" label="排序" :options="sortOptions" /></div>
    <div class="grid gap-1">
      <button v-for="x in ranks" :key="x.i" type="button" :aria-pressed="x.i===selected"
        class="grid min-h-11 grid-cols-[4.5rem_1fr_3.5rem] items-center gap-3 rounded-lg px-2 text-left text-sm transition-colors hover:bg-secondary aria-pressed:bg-secondary aria-pressed:ring-1 aria-pressed:ring-primary/60"
        @click="emit('select',x.i)">
        <span>{{ x.r[0] }}</span>
        <span class="flex h-6 overflow-hidden rounded-md bg-track">
          <span v-for="(n,i) in x.v" :key="i" class="flex items-center justify-center overflow-hidden text-[.65rem] font-semibold text-[#151214]" :style="{width:pct(n,x.r[1]),background:PARTY_COLORS[i]}" :title="PARTY_NAMES[i]+' '+n+'席 / '+pct(n,x.r[1])">{{ n/x.r[1]>.13?pct(n,x.r[1]):'' }}</span>
        </span>
        <b class="text-right tabular-nums">{{ x.r[1] }}席</b>
      </button>
    </div>
    <div tabindex="0" aria-label="縣市詳細席次表，可水平捲動" class="rounded-lg border">
      <Table class="min-w-[640px]">
        <TableHeader><TableRow><TableHead>縣市</TableHead><TableHead>總席</TableHead><TableHead v-for="n in PARTY_NAMES" :key="n">{{ n }}</TableHead></TableRow></TableHeader>
        <TableBody>
          <TableRow v-for="x in ranks" :key="x.i">
            <TableHead scope="row" class="text-foreground">{{ x.r[0] }}</TableHead>
            <TableCell>{{ x.r[1] }}</TableCell>
            <TableCell v-for="(n,i) in x.v" :key="i"><b :style="{color:PARTY_COLORS[i]}">{{ n }}</b><small class="block text-muted-foreground">{{ pct(n,x.r[1]) }}</small></TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  </Card>
</template>
