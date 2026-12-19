<script setup lang="ts">
import {computed,ref} from 'vue'
import {useRosterEntrance} from '@/lib/rosterEntrance'
import {loadingState} from '@/lib/loadingPolicy'
import CountUp from '@/components/common/CountUp.vue'
import CandidateName from '@/components/common/CandidateName.vue'
import type {CandidateResult} from '@/domain/model'
import {PARTY_COLORS,partyName} from '@/domain/parties'
import {t} from '@/i18n'
const props=withDefaults(defineProps<{name:string;party:number;votes:number;rate:number;secondary?:boolean;compact?:boolean;liveOnly?:boolean;result?:CandidateResult;loading?:boolean}>(),{secondary:false,compact:false})
const allowEntrance=useRosterEntrance()
const enterProgress=!props.compact&&!props.liveOnly&&allowEntrance()
const entered=ref(!enterProgress)
const markEntered=()=>{entered.value=true}
const hasCandidate=computed(()=>!!props.name&&props.name!=='—')
const pending=computed(()=>loadingState({hasData:hasCandidate.value,pending:!!props.loading})==='loading')
</script>

<template>
  <div :data-testid="secondary?'mayor-runner-up':'mayor-leader'" v-loading-reveal="pending" :data-loading-row="pending||undefined" :aria-busy="pending||undefined" class="atlas-live-candidate relative grid min-w-0 gap-1.5" :data-compact="compact?'true':'false'" :class="[secondary?'atlas-candidate-secondary':'atlas-candidate-primary',{'atlas-loading-group':pending}]">
    <template v-if="hasCandidate||pending">
      <div class="atlas-live-candidate-line flex items-start justify-between gap-3" :class="secondary?'text-xs':'text-sm'">
        <div class="grid min-w-0 gap-1">
          <CandidateName v-if="hasCandidate" :name="name" :result="secondary?undefined:result" class="atlas-comparison-name" /><strong v-else data-loading-part class="atlas-comparison-name">————</strong>
          <small class="flex min-w-0 items-center gap-1.5 text-muted-foreground"><i v-if="hasCandidate" class="size-2 shrink-0 rounded-full" :style="{background:PARTY_COLORS[party]}" aria-hidden="true" /><span data-loading-part class="min-w-0 break-words">{{ pending?'——————':partyName(party) }}</span></small>
        </div>
        <div class="atlas-live-candidate-values shrink-0 text-right tabular-nums">
          <b class="block leading-tight" :class="compact?(secondary?'font-medium':'font-semibold'):secondary?'text-base font-medium':'text-xl font-semibold'"><CountUp :loading="pending" :value="rate" :identity-key="name+party" :entrance="enterProgress" :ready="entered" suffix="%" /></b>
          <small data-loading-part class="text-xs text-muted-foreground"><CountUp :loading="pending" :value="votes" :identity-key="name+party" :entrance="enterProgress" :ready="entered" /> {{ t('unit.vote') }}</small>
        </div>
      </div>
      <div v-if="!compact" v-data-reveal="enterProgress ? markEntered : false" v-live-geometry data-loading-part class="atlas-vote-track" aria-hidden="true"><span v-if="hasCandidate" :style="{width:Math.max(0,Math.min(100,rate))+'%',background:PARTY_COLORS[party]}"/></div>
      <small v-if="pending" class="atlas-loading-no-shapes pointer-events-none absolute inset-0 m-auto h-fit text-center text-xs text-muted-foreground" role="status">{{ t('map.status.loading') }}</small>
    </template>
    <small v-else class="text-xs text-muted-foreground">{{ t('mayor.noCandidateData') }}</small>
  </div>
</template>
