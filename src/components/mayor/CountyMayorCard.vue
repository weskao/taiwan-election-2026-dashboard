<script setup lang="ts">
import CountUp from '@/components/common/CountUp.vue'
import {computed,ref,nextTick} from 'vue'
import {reveal} from '@/lib/reveal'
import {ExternalLink} from '@lucide/vue'
import {Card} from '@/components/ui/card'
import {Badge} from '@/components/ui/badge'
import AppSelect from '@/components/common/AppSelect.vue'
import CandidateVoteRow from '@/components/charts/CandidateVoteRow.vue'
import {PARTY_COLORS,partyName} from '@/domain/parties'
import {t} from '@/i18n'
import {fmt,mayorStatus} from '@/domain/format'
import {mayorCandidateResult,type Mayor} from '@/domain/model'
import CandidateName from '@/components/common/CandidateName.vue'
const props=defineProps<{race:Mayor;county:string;counties:string[]}>()
const selected=defineModel<number>({required:true})
const heading=ref<HTMLElement|null>(null)
async function revealSelection(){await nextTick();reveal(heading.value,false)}
const options=computed(()=>props.counties.map((c,i)=>[i,c] as const))
</script>

<template>
  <Card class="gap-4 p-4 md:p-5">
    <h2 class="text-sm font-semibold tracking-wide text-muted-foreground">{{ t('county.details') }}</h2>
    <AppSelect v-model="selected" @update:model-value="revealSelection" :label="t('county.select')" :options="options" />
    <div class="flex items-center justify-between gap-2"><h3 ref="heading" class="atlas-scroll-target font-serif text-2xl">{{ county }}</h3><Badge :variant="race[8]?'default':'outline'">{{ mayorStatus(race[8]) }}</Badge></div>
    <div>
      <div class="font-serif text-3xl"><CandidateName :name="race[0]" :result="mayorCandidateResult(race)" /></div>
      <p class="mt-1 text-sm" :style="{color:PARTY_COLORS[race[1]]}">{{ partyName(race[1]) }}</p>
    </div>
    <div class="atlas-detail-kpi leading-tight"><CountUp :value="race[2]" :replay-key="county" /><small class="ml-1 text-base text-muted-foreground">{{ t('unit.vote') }}</small></div>
    <dl class="grid gap-1 text-sm">
      <div class="flex justify-between border-t pt-2"><dt class="text-muted-foreground">{{ t('col.rate') }}</dt><dd class="font-semibold tabular-nums"><CountUp :value="race[3]" suffix="%" :replay-key="county" /></dd></div>
      <div class="border-t pt-2"><dt class="sr-only">{{ t('col.otherCandidate') }}</dt><dd><CandidateVoteRow :key="county" :name="race[4]" :party="race[5]" :votes="race[6]" :rate="race[7]" secondary /></dd></div>
      <div class="flex justify-between border-t pt-2"><dt class="text-muted-foreground">{{ t('col.margin') }}</dt><dd class="font-semibold">{{ t('count.votes',{n:fmt(race[2]-race[6])}) }}</dd></div>
    </dl>
    <a class="inline-flex min-h-11 items-center gap-1 text-sm text-primary underline-offset-4 hover:underline" href="https://vote.cec.gov.tw/2026-local/zh-TW/index.html" target="_blank" rel="noopener">{{ t('mayor.sourceLink') }}<ExternalLink class="size-3.5" aria-hidden="true" /></a>
  </Card>
</template>
