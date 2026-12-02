<script setup lang="ts">
import {I18nT} from 'vue-i18n'
import CountUp from '@/components/common/CountUp.vue'
import {t} from '@/i18n'
import {computed,ref} from 'vue'
import {Card} from '@/components/ui/card'
import {Badge} from '@/components/ui/badge'
import SeatDonut from './SeatDonut.vue'
import PartyLegend from './PartyLegend.vue'
import {PARTY_COLORS} from '@/domain/parties'
import {pct} from '@/domain/format'
import {useDisplayStore} from '@/stores/display'
const props=defineProps<{title:string;values:number[];labels:string[];total:number;confirmed:number;modeLabel:string;confirmedLabel:string;loading?:boolean}>()
const display=useDisplayStore()
const selected=ref<number|null>(null),hover=ref<number|null>(null)
const active=computed(()=>hover.value??selected.value)
function select(i:number){selected.value=selected.value===i?null:i;hover.value=null}
const share=(n:number)=>props.total?n/props.total*100:0
</script>

<template>
  <Card v-loading-reveal="!!loading" :class="{'atlas-loading-group':loading}" :aria-busy="loading||undefined" class="atlas-statistics min-w-0 gap-4 p-4 md:p-5">
    <div class="flex items-center justify-between gap-2"><h2 class="text-sm font-semibold tracking-wide text-muted-foreground">{{ title }}</h2><Badge variant="outline">{{ modeLabel }}</Badge></div>
    <div data-testid="national-total"><span class="text-xs text-muted-foreground">{{ t('national.total') }}</span>
      <div class="atlas-kpi leading-none"><CountUp :value="total" /><small class="ml-1 text-base text-muted-foreground">{{ t('unit.seat') }}</small></div>
    </div>
    <div class="grid gap-1.5">
      <div class="flex justify-between text-sm"><span class="text-muted-foreground">{{ confirmedLabel }}</span><b><CountUp :loading="loading" :value="confirmed" /> / {{ total }}</b></div>
      <div v-data-reveal v-live-geometry class="h-2 overflow-hidden rounded-full bg-track" :class="{'atlas-loading-shape':loading}" role="progressbar" :aria-label="t('national.progress')" :aria-valuenow="loading?undefined:confirmed" :aria-valuemax="total" aria-valuemin="0">
        <span v-if="!loading" class="atlas-bar-fill block h-full rounded-full bg-primary" :style="{width:pct(confirmed,total)}" />
      </div>
      <div class="flex justify-between text-xs text-muted-foreground"><span><I18nT keypath="national.pending" tag="span"><template #n><CountUp :value="total-confirmed" /></template></I18nT></span><strong class="text-foreground"><CountUp :loading="loading" :value="share(confirmed)" :decimals="1" suffix="%" /></strong></div>
    </div>
    <SeatDonut v-if="display.seatChartView==='chart'" :loading="loading" :values="values" :labels="labels" :colors="PARTY_COLORS" :active="active" :selected="selected" @preview="hover=$event" @select="select" />
    <PartyLegend :loading="loading" :values="values" :labels="labels" :total="total" :active="active" :selected="selected" @preview="hover=$event" @select="select" />
    <small v-if="loading" role="status" class="text-xs text-muted-foreground">{{ t('people.officialLoading') }}</small>
    <small class="text-xs text-muted-foreground">{{ t('national.hint') }}</small>
  </Card>
</template>
