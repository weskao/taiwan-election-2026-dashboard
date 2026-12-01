<script setup lang="ts">
import DistrictVoteLeaders from '@/components/council/DistrictVoteLeaders.vue'
import {countyLabel} from '@/domain/localizedElection'
import CountUp from '@/components/common/CountUp.vue'
import {computed,ref,nextTick} from 'vue'
import {reveal} from '@/lib/reveal'
import {ArrowRight,ExternalLink} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {Card} from '@/components/ui/card'
import AppSelect from '@/components/common/AppSelect.vue'
import CountyPartySeats from '@/components/council/CountyPartySeats.vue'
import {t} from '@/i18n'
import type {Row} from '@/domain/model'
import {councilSource} from '../../../relay/upstreams'
const props=defineProps<{row:Row;seats:number[];counties:string[]}>()
const selected=defineModel<number>({required:true})
const heading=ref<HTMLElement|null>(null)
async function revealSelection(){await nextTick();reveal(heading.value,false)}
const emit=defineEmits<{people:[]}>()
const options=computed(()=>props.counties.map((c,i)=>[i,countyLabel(c)] as const))
const majority=computed(()=>Math.floor(props.row[1]/2)+1)
</script>

<template>
  <Card data-county-detail class="scroll-mt-20 scroll-mb-24 gap-4 p-4 md:scroll-mb-4 md:p-5">
    <h2 class="text-sm font-semibold tracking-wide text-muted-foreground">{{ t('county.details') }}</h2>
    <AppSelect v-model="selected" @update:model-value="revealSelection" :label="t('county.select')" :options="options" :short-label="countyLabel(counties[selected],true)" />
    <div class="flex items-end justify-between gap-2">
      <h3 ref="heading" data-inspector-heading tabindex="-1" class="atlas-scroll-target font-serif text-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring">{{ countyLabel(row[0]) }}</h3>
      <div class="atlas-detail-kpi leading-tight"><CountUp :value="row[1]" :replay-key="row[0]" /><small class="ml-1 text-base text-muted-foreground">{{ t('unit.seat') }}</small></div>
    </div>
    <p class="text-xs text-muted-foreground">{{ t('county.majority',{n:majority}) }}</p>
    <DistrictVoteLeaders :index="selected" />
    <CountyPartySeats :key="selected" :index="selected" :seats="seats" show-majority />
    <Button variant="secondary" class="h-11 w-full" @click="emit('people')">{{ t('county.viewPeople') }}<ArrowRight aria-hidden="true" /></Button>
    <a class="inline-flex min-h-11 items-center gap-1 text-sm text-primary underline-offset-4 hover:underline" :href="councilSource" target="_blank" rel="noopener">{{ t('county.sourceLink') }}<ExternalLink class="size-3.5" aria-hidden="true" /></a>
  </Card>
</template>
