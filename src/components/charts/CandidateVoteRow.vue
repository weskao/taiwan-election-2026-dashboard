<script setup lang="ts">
import CountUp from '@/components/common/CountUp.vue'
import CandidateName from '@/components/common/CandidateName.vue'
import type {CandidateResult} from '@/domain/model'
import {PARTY_COLORS,partyName} from '@/domain/parties'
import {t} from '@/i18n'
withDefaults(defineProps<{name:string;party:number;votes:number;rate:number;secondary?:boolean;compact?:boolean;liveOnly?:boolean;result?:CandidateResult}>(),{secondary:false,compact:false})
</script>

<template>
  <div :data-testid="secondary?'mayor-runner-up':'mayor-leader'" class="atlas-live-candidate grid min-w-0 gap-1.5" :class="secondary?'atlas-candidate-secondary':'atlas-candidate-primary'">
    <template v-if="name&&name!=='—'">
      <div class="atlas-live-candidate-line flex items-start justify-between gap-3" :class="secondary?'text-xs':'text-sm'">
        <div class="grid min-w-0 gap-1">
          <CandidateName :name="name" :result="secondary?undefined:result" :class="secondary?'font-medium':compact?'font-semibold':'text-base font-semibold'" />
          <small class="flex min-w-0 items-center gap-1.5 text-muted-foreground"><i class="size-2 shrink-0 rounded-full" :style="{background:PARTY_COLORS[party]}" aria-hidden="true" /><span class="min-w-0 break-words">{{ partyName(party) }}</span></small>
        </div>
        <div class="atlas-live-candidate-values shrink-0 text-right tabular-nums">
          <b class="block leading-tight" :class="compact?(secondary?'font-medium':'font-semibold'):secondary?'text-base font-medium':'text-xl font-semibold'"><CountUp :value="rate" :identity-key="name+party" :entrance="false" suffix="%" /></b>
          <small class="text-xs text-muted-foreground"><CountUp :value="votes" :identity-key="name+party" :entrance="false" /> {{ t('unit.vote') }}</small>
        </div>
      </div>
      <div v-if="!compact" v-data-reveal v-live-geometry class="atlas-vote-track" aria-hidden="true"><span :style="{width:Math.max(0,Math.min(100,rate))+'%',background:PARTY_COLORS[party]}"/></div>
    </template>
    <small v-else class="text-xs text-muted-foreground">{{ t('mayor.noCandidateData') }}</small>
  </div>
</template>
