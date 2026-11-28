<script setup lang="ts">
import {t} from '@/i18n'
import {computed,ref} from 'vue'
import {Card} from '@/components/ui/card'
import {Badge} from '@/components/ui/badge'
import SeatDonut from './SeatDonut.vue'
import {PARTY_COLORS} from '@/domain/parties'
import {fmt,pct} from '@/domain/format'
const props=defineProps<{title:string;values:number[];labels:string[];total:number;confirmed:number;modeLabel:string;confirmedLabel:string}>()
const selected=ref<number|null>(null),hover=ref<number|null>(null)
const active=computed(()=>hover.value??selected.value)
function select(i:number){selected.value=selected.value===i?null:i;hover.value=null}
const share=(n:number)=>props.total?n/props.total*100:0
</script>

<template>
  <Card class="gap-4 p-4 md:p-5">
    <div class="flex items-center justify-between gap-2"><h2 class="text-sm font-semibold tracking-wide text-muted-foreground">{{ title }}</h2><Badge variant="outline">{{ modeLabel }}</Badge></div>
    <div data-testid="national-total"><span class="text-xs text-muted-foreground">{{ t('national.total') }}</span>
      <div class="font-serif text-5xl leading-none tracking-tight"><span class="count">{{ fmt(total) }}</span><small class="ml-1 text-base text-muted-foreground">{{ t('unit.seat') }}</small></div>
    </div>
    <div class="grid gap-1.5">
      <div class="flex justify-between text-sm"><span class="text-muted-foreground">{{ confirmedLabel }}</span><b><span class="count">{{ fmt(confirmed) }}</span> / {{ total }}</b></div>
      <div class="h-2 overflow-hidden rounded-full bg-track" role="progressbar" :aria-label="t('national.progress')" :aria-valuenow="confirmed" :aria-valuemax="total" aria-valuemin="0">
        <span class="block h-full rounded-full bg-primary" :style="{width:pct(confirmed,total)}" />
      </div>
      <div class="flex justify-between text-xs text-muted-foreground"><span>{{ t('national.pending',{n:total-confirmed}) }}</span><strong class="text-foreground"><span class="count">{{ (share(confirmed)).toFixed(1) }}</span>%</strong></div>
    </div>
    <SeatDonut :values="values" :labels="labels" :colors="PARTY_COLORS" :active="active" :selected="selected" @preview="hover=$event" @select="select" />
    <div class="grid gap-1" :aria-label="t('national.breakdown')" role="group">
      <button v-for="i in [1,0,2,3,4]" :key="i" type="button" :data-testid="'series-control-'+i" :aria-pressed="selected===i"
        class="flex min-h-11 items-center justify-between gap-3 rounded-lg px-3 text-left text-sm transition-colors hover:bg-secondary aria-pressed:bg-secondary aria-pressed:ring-1 aria-pressed:ring-primary/60"
        :class="{'bg-secondary':active===i}"
        @mouseenter="hover=i" @mouseleave="hover=null" @focus="hover=i" @blur="hover=null" @click="select(i)">
        <span class="flex items-center gap-2"><i class="size-2.5 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" />{{ labels[i] }}</span>
        <b class="tabular-nums"><span class="count">{{ fmt(values[i]) }}</span>{{ t('unit.seat') }} <small class="ml-1 font-normal text-muted-foreground"><span class="count">{{ (share(values[i])).toFixed(1) }}</span>%</small></b>
      </button>
    </div>
    <small class="text-xs text-muted-foreground">{{ t('national.hint') }}</small>
  </Card>
</template>
