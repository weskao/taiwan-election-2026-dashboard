<script setup lang="ts">
import {finishRosterLeave} from '@/lib/motion'
import {I18nT} from 'vue-i18n'
import CountUp from '@/components/common/CountUp.vue'
import {countyLabel} from '@/domain/localizedElection'
import {computed,ref,nextTick} from 'vue'
import {reveal} from '@/lib/reveal'
import {ExternalLink} from '@lucide/vue'
import {Card} from '@/components/ui/card'
import MayorCountStatus from '@/components/mayor/MayorCountStatus.vue'
import AppSelect from '@/components/common/AppSelect.vue'
import CandidateVoteRow from '@/components/charts/CandidateVoteRow.vue'
import {t} from '@/i18n'
import {mayorCandidateResult,type Mayor} from '@/domain/model'
const props=defineProps<{race:Mayor;county:string;counties:string[]}>()
const selected=defineModel<number>({required:true})
const heading=ref<HTMLElement|null>(null)
async function revealSelection(){await nextTick();reveal(heading.value,false)}
const candidates=computed(()=>{
 const race=props.race
 return [{name:race[0],party:race[1],votes:race[2],rate:race[3],result:mayorCandidateResult(race)},{name:race[4],party:race[5],votes:race[6],rate:race[7]}]
})
const options=computed(()=>props.counties.map((c,i)=>[i,countyLabel(c)] as const))
</script>

<template>
  <Card v-live-cue="{scope:county,value:JSON.stringify(candidates.map(c=>[c.name,c.party])),kind:'roster'}" class="gap-4 p-4 md:p-5">
    <h2 class="text-sm font-semibold tracking-wide text-muted-foreground">{{ t('county.details') }}</h2>
    <AppSelect v-model="selected" @update:model-value="revealSelection" :label="t('county.select')" :options="options" />
    <div class="flex flex-wrap items-center justify-between gap-2"><h3 ref="heading" class="atlas-scroll-target font-serif text-2xl">{{ countyLabel(county) }}</h3><MayorCountStatus :complete="race[8]" :scope="county" /></div>
    <TransitionGroup @leave="finishRosterLeave" name="atlas-live-roster" tag="div" v-live-geometry class="grid min-w-0 gap-2">
      <CandidateVoteRow v-for="(c,j) in candidates" :key="county+'|'+(c.name&&c.name!=='—'?c.name+'|'+c.party:'empty-'+j)" v-bind="c" :secondary="j===1" />
    </TransitionGroup>
    <dl class="grid gap-2 text-sm">
      <div class="flex flex-wrap justify-between gap-2 border-t pt-2"><dt class="text-muted-foreground">{{ t('col.margin') }}</dt><dd class="font-semibold tabular-nums"><I18nT keypath="count.votes" tag="span"><template #n><CountUp :value="race[2]-race[6]" :identity-key="county" /></template></I18nT></dd></div>
      <div class="flex flex-wrap justify-between gap-2"><dt class="text-muted-foreground">{{ t('section.rateGap') }}</dt><dd class="font-semibold tabular-nums"><I18nT keypath="section.points" tag="span"><template #n><CountUp :value="race[3]-race[7]" :decimals="2" :identity-key="county" /></template></I18nT></dd></div>
    </dl>
    <a class="inline-flex min-h-11 items-center gap-1 text-sm text-primary underline-offset-4 hover:underline" href="https://vote.cec.gov.tw/2026-local/zh-TW/index.html" target="_blank" rel="noopener">{{ t('mayor.sourceLink') }}<ExternalLink class="size-3.5" aria-hidden="true" /></a>
  </Card>
</template>
