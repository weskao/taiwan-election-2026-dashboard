<script setup lang="ts">
import {computed} from 'vue'
import {Card} from '@/components/ui/card'
import CountUp from '@/components/common/CountUp.vue'
import {PARTY_COLORS,PARTY_NAMES,SHORT_LABELS} from '@/domain/parties'
import {pct} from '@/domain/format'
const props=defineProps<{values:number[];total:number}>()
const max=computed(()=>Math.max(1,...props.values))
</script>

<template>
  <Card class="gap-4 p-4 md:p-5">
    <h2 class="font-semibold">全國席次柱狀圖</h2>
    <div class="grid h-64 grid-cols-5 items-end gap-2">
      <div v-for="(n,i) in values" :key="i" data-testid="seat-column" tabindex="0" :aria-label="PARTY_NAMES[i]+' '+n+'席 '+pct(n,total)"
        class="flex h-full min-w-0 flex-col items-center justify-end gap-1 rounded-lg p-1 text-center transition-colors hover:bg-secondary focus-visible:bg-secondary">
        <b class="text-lg tabular-nums"><CountUp :value="n" /></b>
        <small class="text-[.7rem] text-muted-foreground">{{ pct(n,total) }}</small>
        <div class="flex w-full max-w-14 flex-1 items-end overflow-hidden rounded-md bg-track/60">
          <span class="block w-full rounded-md transition-[height] duration-700" :style="{height:pct(n,max),background:PARTY_COLORS[i]}" :title="PARTY_NAMES[i]+' '+n+'席'" />
        </div>
        <small class="w-full truncate text-[.7rem]">{{ SHORT_LABELS[i] }}</small>
      </div>
    </div>
  </Card>
</template>
