<script setup lang="ts">
import CountUp from '@/components/common/CountUp.vue'
import {computed} from 'vue'
import {Card} from '@/components/ui/card'
import {PARTY_COLORS,partyName,partyShort} from '@/domain/parties'
import {t} from '@/i18n'
import {pct} from '@/domain/format'
const props=defineProps<{values:number[];total:number}>()
const max=computed(()=>Math.max(1,...props.values))
</script>

<template>
  <Card class="atlas-statistics min-w-0 gap-4 p-4 md:p-5">
    <h2 class="font-semibold">{{ t('columns.title') }}</h2>
    <div class="atlas-columns grid grid-cols-5 items-end gap-1 sm:gap-3">
      <div v-for="(n,i) in values" :key="i" data-testid="seat-column" tabindex="0" :aria-label="t('columns.aria',{party:partyName(i),n,pct:pct(n,total)})"
        class="flex h-full min-w-0 flex-col items-center justify-end gap-1 rounded-lg p-1 text-center transition-colors hover:bg-secondary focus-visible:bg-secondary">
        <b class="text-lg tabular-nums"><CountUp :value="n" /></b>
        <small class="text-[.7rem] text-muted-foreground"><CountUp v-if="total" :value="n/total*100" :decimals="1" suffix="%" /><span v-else>—</span></small>
        <div class="flex w-full max-w-14 flex-1 items-end overflow-hidden rounded-t-md bg-track/35">
          <span class="atlas-column-fill block w-full rounded-t-md" :style="{height:pct(n,max),background:PARTY_COLORS[i]}" :title="t('count.partySeats',{party:partyName(i),n})" />
        </div>
        <small class="atlas-column-label w-full text-[.7rem]">{{ partyShort(i) }}</small>
      </div>
    </div>
  </Card>
</template>
