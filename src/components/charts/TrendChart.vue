<script setup lang="ts">
import {t} from '@/i18n'
import {computed,ref,watch} from 'vue'
import {Card} from '@/components/ui/card'
import {PARTY_COLORS} from '@/domain/parties'
import {timeOf} from '@/domain/format'
// Only plots observations actually fetched in this session; nothing is back-filled.
const props=defineProps<{title:string;description:string;history:{t:number;v:number[]}[];labels:string[];total:number}>()
const index=ref(-1)
watch(()=>props.history.length,()=>{index.value=-1})
const point=computed(()=>props.history[index.value<0?props.history.length-1:Math.min(index.value,props.history.length-1)])
function x(t:number){const a=props.history,t0=a[0]?.t??0,dt=(a.at(-1)?.t??0)-t0||1;return 42+540*(t-t0)/dt}
function y(n:number){return 205-175*n/(props.total||1)}
function line(i:number){return props.history.map(p=>[x(p.t),y(p.v[i])].join(',')).join(' ')}
</script>

<template>
  <Card class="atlas-statistics min-w-0 gap-3 p-4 md:p-5">
    <h2 class="font-semibold">{{ title }}</h2>
    <p class="text-sm text-muted-foreground">{{ description }}</p>
    <template v-if="history.length>=2&&point">
      <svg data-testid="trend" class="w-full" viewBox="0 0 620 240" role="img" :aria-label="t('trend.aria',{title})">
        <g v-for="n in [0,25,50,75,100]" :key="n">
          <line x1="42" x2="582" :y1="205-175*n/100" :y2="205-175*n/100" stroke="var(--chart-grid)" stroke-dasharray="2 5"/>
          <text x="3" :y="209-175*n/100" fill="var(--muted-foreground)" font-size="10">{{ Math.round(total*n/100) }}</text>
        </g>
        <polyline v-for="(n,i) in labels" :key="i" :points="line(i)" :stroke="PARTY_COLORS[i]" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><title>{{ n }}</title></polyline>
        <g :class="{'trend-inspecting':index>=0}" class="trend-marker" aria-hidden="true">
          <line :x1="x(point.t)" :x2="x(point.t)" y1="30" y2="205" stroke="var(--primary)" stroke-dasharray="4 4" />
          <circle v-for="(n,i) in point.v" :key="i" :cx="x(point.t)" :cy="y(n)" r="4.5" :fill="PARTY_COLORS[i]" stroke="var(--background)" stroke-width="1.5"/>
        </g>
        <text x="42" y="229" fill="var(--muted-foreground)" font-size="10">{{ timeOf(history[0].t) }}</text>
        <text x="582" y="229" text-anchor="end" fill="var(--muted-foreground)" font-size="10">{{ timeOf(history[history.length-1].t) }}</text>
      </svg>
      <label for="trend-time" class="text-sm">{{ t('trend.viewLog') }} <strong class="tabular-nums">{{ timeOf(point.t) }}</strong></label>
      <input id="trend-time" type="range" min="0" :max="history.length-1" :value="index<0?history.length-1:index" class="h-11 w-full accent-primary" @input="index=Number(($event.target as HTMLInputElement).value)">
      <div class="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <span v-for="(n,i) in point.v" :key="i" class="flex items-center gap-1.5"><i class="size-2.5 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" />{{ labels[i] }} <b class="tabular-nums">{{ n }}</b></span>
      </div>
    </template>
    <p v-else data-testid="trend-empty" class="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">{{ t('trend.empty',{n:history.length}) }}</p>
  </Card>
</template>
