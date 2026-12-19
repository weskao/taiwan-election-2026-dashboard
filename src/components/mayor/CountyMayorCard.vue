<script setup lang="ts">
import {provideRosterEntrance} from '@/lib/rosterEntrance'
import VoteGap from '@/components/common/VoteGap.vue'
import {finishRosterLeave} from '@/lib/motion'
import {countyLabel} from '@/domain/localizedElection'
import {fmt} from '@/domain/format'
import {computed,ref,nextTick} from 'vue'
import {reveal} from '@/lib/reveal'
import {ExternalLink} from '@lucide/vue'
import {Card} from '@/components/ui/card'
import MayorCountStatus from '@/components/mayor/MayorCountStatus.vue'
import AppSelect from '@/components/common/AppSelect.vue'
import CandidateVoteRow from '@/components/charts/CandidateVoteRow.vue'
import {t} from '@/i18n'
import {hasMayorCandidates,mayorCandidateResult,type Mayor} from '@/domain/model'
import config from '../../../config/sources.json'
const props=defineProps<{race:Mayor;county:string;counties:string[];loading?:boolean}>()
const selected=defineModel<number>({required:true})
const heading=ref<HTMLElement|null>(null)
async function revealSelection(){await nextTick();reveal(heading.value,false)}
const candidates=computed(()=>{
 const race=props.race
 return [{name:race[0],party:race[1],votes:race[2],rate:race[3],result:mayorCandidateResult(race)},{name:race[4],party:race[5],votes:race[6],rate:race[7]}]
})
const options=computed(()=>props.counties.map((c,i)=>[i,countyLabel(c)] as const))
const recount=config.editorial.hualienMayorRecount
const recountMargin=recount.candidates[0].votes-recount.candidates[1].votes
provideRosterEntrance()
</script>

<template>
  <Card v-live-cue="{scope:county,value:JSON.stringify(candidates.map(c=>[c.name,c.party])),kind:'roster'}" class="gap-4 p-4 md:p-5">
    <h2 class="text-sm font-semibold tracking-wide text-muted-foreground">{{ t('county.details') }}</h2>
    <AppSelect v-model="selected" @update:model-value="revealSelection" :label="t('county.select')" :options="options" :short-label="countyLabel(counties[selected],true)" />
    <div class="flex flex-wrap items-center justify-between gap-2"><h3 ref="heading" class="atlas-scroll-target font-serif text-2xl">{{ countyLabel(county) }}</h3><MayorCountStatus :complete="race[8]" :available="hasMayorCandidates(race)" :scope="county" /></div>
    <TransitionGroup @leave="finishRosterLeave" name="atlas-live-roster" tag="div" v-live-geometry class="grid min-w-0 gap-2">
      <CandidateVoteRow v-for="(c,j) in candidates" :key="county+'|'+(c.name&&c.name!=='—'?c.name+'|'+c.party:'empty-'+j)" v-bind="c" :loading="loading" :secondary="j===1" />
    </TransitionGroup>
    <VoteGap entrance :scope="county" :candidates="candidates" show-points />
    <a class="inline-flex min-h-11 items-center gap-1 text-sm text-primary underline-offset-4 hover:underline" href="https://vote.cec.gov.tw/2026-local/zh-TW/index.html" target="_blank" rel="noopener">{{ t('mayor.sourceLink') }}<ExternalLink class="size-3.5" aria-hidden="true" /></a>
    <section v-if="county==='花蓮縣'" aria-labelledby="hualien-recount-heading" class="grid min-w-0 gap-2 border-t pt-3 text-sm">
      <h4 id="hualien-recount-heading" class="font-semibold">{{ t('mayor.recount.title') }}</h4>
      <p class="leading-relaxed text-muted-foreground">{{ t('mayor.recount.summary',{date:recount.date,stations:fmt(recount.pollingStations)}) }}</p>
      <dl class="grid gap-1">
        <div v-for="candidate in recount.candidates" :key="candidate.name" class="flex flex-wrap justify-between gap-x-3">
          <dt>{{ candidate.name }}</dt>
          <dd class="count">{{ t('count.votes',{n:fmt(candidate.votes)}) }}</dd>
        </div>
      </dl>
      <p class="leading-relaxed text-muted-foreground">{{ t('mayor.recount.margin',{recount:fmt(recountMargin),original:fmt(recount.originalMargin)}) }}</p>
      <a :href="recount.url" target="_blank" rel="noopener" class="inline-flex min-h-11 w-fit max-w-full items-center gap-1 text-primary underline-offset-4 hover:underline">
        <span>{{ t('mayor.recount.source') }}</span><ExternalLink class="size-3.5 shrink-0" aria-hidden="true" />
      </a>
    </section>
  </Card>
</template>
