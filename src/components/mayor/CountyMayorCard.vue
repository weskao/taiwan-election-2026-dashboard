<script setup lang="ts">
import {countyLabel} from '@/domain/localizedElection'
import {computed,ref,nextTick} from 'vue'
import {reveal} from '@/lib/reveal'
import {ExternalLink} from '@lucide/vue'
import {Card} from '@/components/ui/card'
import {Badge} from '@/components/ui/badge'
import AppSelect from '@/components/common/AppSelect.vue'
import CandidateVoteRow from '@/components/charts/CandidateVoteRow.vue'
import {t} from '@/i18n'
import {fmt,mayorStatus} from '@/domain/format'
import {mayorCandidateResult,type Mayor} from '@/domain/model'
const props=defineProps<{race:Mayor;county:string;counties:string[]}>()
const selected=defineModel<number>({required:true})
const heading=ref<HTMLElement|null>(null)
async function revealSelection(){await nextTick();reveal(heading.value,false)}
const options=computed(()=>props.counties.map((c,i)=>[i,countyLabel(c)] as const))
</script>

<template>
  <Card class="gap-4 p-4 md:p-5">
    <h2 class="text-sm font-semibold tracking-wide text-muted-foreground">{{ t('county.details') }}</h2>
    <AppSelect v-model="selected" @update:model-value="revealSelection" :label="t('county.select')" :options="options" />
    <div class="flex items-center justify-between gap-2"><h3 ref="heading" class="atlas-scroll-target font-serif text-2xl">{{ countyLabel(county) }}</h3><Badge :variant="race[8]?'default':'outline'">{{ mayorStatus(race[8]) }}</Badge></div>
    <CandidateVoteRow :key="county" :name="race[0]" :party="race[1]" :votes="race[2]" :rate="race[3]" :result="mayorCandidateResult(race)" />
    <CandidateVoteRow :key="county+'-other'" :name="race[4]" :party="race[5]" :votes="race[6]" :rate="race[7]" secondary />
    <dl class="grid gap-2 text-sm">
      <div class="flex flex-wrap justify-between gap-2 border-t pt-2"><dt class="text-muted-foreground">{{ t('col.margin') }}</dt><dd class="font-semibold tabular-nums">{{ t('count.votes',{n:fmt(race[2]-race[6])}) }}</dd></div>
      <div class="flex flex-wrap justify-between gap-2"><dt class="text-muted-foreground">{{ t('section.rateGap') }}</dt><dd class="font-semibold tabular-nums">{{ t('section.points',{n:(race[3]-race[7]).toFixed(2)}) }}</dd></div>
    </dl>
    <a class="inline-flex min-h-11 items-center gap-1 text-sm text-primary underline-offset-4 hover:underline" href="https://vote.cec.gov.tw/2026-local/zh-TW/index.html" target="_blank" rel="noopener">{{ t('mayor.sourceLink') }}<ExternalLink class="size-3.5" aria-hidden="true" /></a>
  </Card>
</template>
