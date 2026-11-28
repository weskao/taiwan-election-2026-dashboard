<script setup lang="ts">
import CountUp from '@/components/common/CountUp.vue'
import {PARTY_COLORS,partyName} from '@/domain/parties'
import {t} from '@/i18n'
defineProps<{name:string;party:number;votes:number;rate:number}>()
</script>

<template>
  <div class="grid min-w-0 gap-1.5">
    <div class="flex items-baseline justify-between gap-2 text-sm">
      <div class="min-w-0 break-words"><strong>{{ name }}</strong> <small class="text-muted-foreground">{{ partyName(party) }}</small></div>
      <b class="shrink-0 tabular-nums"><CountUp :value="rate" suffix="%" /></b>
    </div>
    <div class="atlas-vote-track" aria-hidden="true"><span :style="{width:Math.max(0,Math.min(100,rate))+'%',background:PARTY_COLORS[party]}" /></div>
    <small class="text-xs text-muted-foreground"><CountUp :value="votes" /> {{ t('unit.vote') }}</small>
  </div>
</template>
