<script setup lang="ts">
import CountUp from '@/components/common/CountUp.vue'
import CandidateName from '@/components/common/CandidateName.vue'
import type {CandidateResult} from '@/domain/model'
import {PARTY_COLORS,partyName} from '@/domain/parties'
import {fmt} from '@/domain/format'
import {t} from '@/i18n'
withDefaults(defineProps<{name:string;party:number;votes:number;rate:number;secondary?:boolean;compact?:boolean;result?:CandidateResult}>(),{secondary:false,compact:false})
</script>

<template>
  <div :data-testid="secondary?'mayor-runner-up':'mayor-leader'" class="grid min-w-0 gap-1.5" :class="secondary?'atlas-candidate-secondary':'atlas-candidate-primary'">
    <template v-if="name&&name!=='—'">
      <div class="flex items-baseline justify-between gap-2" :class="secondary?'text-xs':'text-sm'">
        <div class="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-1 break-words">
          <CandidateName :name="name" :result="secondary?undefined:result" :class="secondary?'font-medium':'font-semibold'" />
          <small class="min-w-0 break-words text-muted-foreground">{{ partyName(party) }}</small>
        </div>
        <b class="shrink-0 tabular-nums" :class="secondary?'font-medium':'font-semibold'"><span v-if="compact">{{ rate }}%</span><CountUp v-else :value="rate" suffix="%" /></b>
      </div>
      <div v-if="!compact" v-data-reveal class="atlas-vote-track" aria-hidden="true"><span :style="{width:Math.max(0,Math.min(100,rate))+'%',background:PARTY_COLORS[party]}"/></div>
      <small class="text-xs text-muted-foreground"><span v-if="compact">{{ fmt(votes) }}</span><CountUp v-else :value="votes" /> {{ t('unit.vote') }}</small>
    </template>
    <small v-else class="text-xs text-muted-foreground">{{ t('mayor.noCandidateData') }}</small>
  </div>
</template>
