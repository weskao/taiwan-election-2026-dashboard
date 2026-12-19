<script setup lang="ts">
import {provideRosterEntrance} from '@/lib/rosterEntrance'
import VoteGap from '@/components/common/VoteGap.vue'
import {finishRosterLeave} from '@/lib/motion'
import {countyLabel} from '@/domain/localizedElection'
import {computed,ref} from 'vue'
import {Card} from '@/components/ui/card'
import AppSelect from '@/components/common/AppSelect.vue'
import {partyFilterOptions,partyShort} from '@/domain/parties'
import CandidateVoteRow from '@/components/charts/CandidateVoteRow.vue'
import {t,currentLocale} from '@/i18n'
import MayorCountStatus from '@/components/mayor/MayorCountStatus.vue'
import {useElectionStore} from '@/stores/election'
import {hasMayorCandidates,isMayorCandidateName,mayorCandidateResult,type Mayor} from '@/domain/model'
const props=defineProps<{mayors:Mayor[];counties:string[]}>()
const store=useElectionStore()
const filter=ref('all'),sort=ref('region')
const sortOptions=computed(()=>[['region',t('sort.region')],['margin',t('sort.margin')],['rate',t('sort.rateTop')]] as const)
const partyOptions=computed(()=>partyFilterOptions())
const races=computed(()=>props.mayors.map((m,i)=>({m,i}))
 .filter(x=>filter.value==='all'||(isMayorCandidateName(x.m[0])&&x.m[1]===+filter.value)||(isMayorCandidateName(x.m[4])&&x.m[5]===+filter.value))
 .sort((a,b)=>sort.value==='region'?0:Number(hasMayorCandidates(b.m))-Number(hasMayorCandidates(a.m))||(sort.value==='margin'?(a.m[2]-a.m[6])-(b.m[2]-b.m[6]):b.m[3]-a.m[3])))
const candidates=(m:Mayor)=>[{name:m[0],party:m[1],votes:m[2],rate:m[3],result:mayorCandidateResult(m)},{name:m[4],party:m[5],votes:m[6],rate:m[7]}]
provideRosterEntrance()
</script>

<template>
  <Card class="min-w-0 gap-4 p-4 md:p-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="font-semibold">{{ t('races.title') }}</h2>
      <div class="flex flex-wrap gap-2"><AppSelect v-model="filter" :label="t('races.partyFilter')" :options="partyOptions" :short-label="filter==='all'?undefined:partyShort(Number(filter))" /><AppSelect v-model="sort" :label="t('sort.label')" :options="sortOptions" :short-label="sort==='region'?t('compactSelect.sortRegion'):undefined" /></div>
    </div>
    <div class="grid gap-x-6 gap-y-1 sm:grid-cols-2 xl:grid-cols-3">
      <article v-for="(x,rank) in races" v-memo="[x.m,rank,counties[x.i],currentLocale(),store.mayorLoading(x.i)]" v-live-rank="rank" :key="x.i" data-testid="race" v-live-cue="{scope:x.i,value:JSON.stringify([x.m[0],x.m[1],x.m[4],x.m[5]]),kind:'roster'}" class="atlas-race grid gap-3">
        <div class="flex flex-wrap items-center justify-between gap-2"><h3 class="font-serif text-lg">{{ countyLabel(counties[x.i]) }}</h3><MayorCountStatus :complete="x.m[8]" :available="hasMayorCandidates(x.m)" :scope="x.i" /></div>
        <TransitionGroup @leave="finishRosterLeave" name="atlas-live-roster" tag="div" v-live-geometry class="grid min-w-0 gap-2">
          <CandidateVoteRow v-for="(c,j) in candidates(x.m)" :key="c.name&&c.name!=='—'?c.name+'|'+c.party:'empty-'+j" v-bind="c" :loading="store.mayorLoading(x.i)" :secondary="j===1" />
        </TransitionGroup>
        <VoteGap entrance :scope="x.i" :candidates="candidates(x.m)" />
      </article>
    </div>
  </Card>
</template>
