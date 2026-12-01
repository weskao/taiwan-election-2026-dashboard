<script setup lang="ts">
import CandidateName from '@/components/common/CandidateName.vue'
import CountUp from '@/components/common/CountUp.vue'
import {PARTY_COLORS} from '@/domain/parties'
import {isElected} from '@/domain/councilResults'
import type {CouncilCandidate} from '@/services/cecMayor'
import {t} from '@/i18n'
import {officialPartyLabel} from '@/domain/localizedElection'
defineProps<{candidate:CouncilCandidate;district?:number;liveOnly?:boolean;compact?:boolean}>()
</script>

<template>
  <div data-testid="council-candidate-row" class="atlas-live-candidate atlas-scroll-target atlas-council-candidate atlas-directory-row grid min-w-0 gap-2 border-b last:border-b-0" :data-compact="compact?'true':'false'" :class="compact?'px-2 py-1.5':'px-2 py-3'">
    <div class="atlas-live-candidate-line flex min-w-0 items-start justify-between gap-3">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
          <CandidateName :name="candidate.name" :result="isElected(candidate)?(candidate.status==='reserved'?'reserved':'elected'):undefined" class="atlas-comparison-name" :class="isElected(candidate)?'text-foreground':'text-muted-foreground'" />
          <small v-if="district!==undefined" class="text-xs text-muted-foreground">{{ t('people.officialDistrict',{n:district}) }}</small>
        </div>
        <small class="mt-1 flex items-center gap-1.5 text-xs leading-relaxed text-muted-foreground"><i class="size-2 shrink-0 rounded-full" :style="{background:PARTY_COLORS[candidate.party]}" aria-hidden="true" /><span class="min-w-0 break-words">{{ officialPartyLabel(candidate.party,candidate.partyLabel) }}</span></small>
      </div>
      <div class="atlas-live-candidate-values shrink-0 text-right">
        <b class="block text-lg leading-tight tabular-nums"><CountUp :value="candidate.rate" :entrance="false" suffix="%" /></b>
        <small class="text-xs text-muted-foreground"><CountUp :value="candidate.votes" :entrance="false" /> {{ t('unit.vote') }}</small>
      </div>
    </div>
    <div v-if="!compact" v-data-reveal v-live-geometry class="atlas-vote-track" aria-hidden="true"><span :style="{width:candidate.rate+'%',background:PARTY_COLORS[candidate.party]}"/></div>
    <span v-if="candidate.status!=='elected'" class="flex items-center gap-1 text-xs" :class="isElected(candidate)?'font-medium text-primary':'text-muted-foreground'">{{ t('people.officialStatus.'+candidate.status) }}</span>
  </div>
</template>
