<script setup lang="ts">
import {computed} from 'vue'
import {ArrowRight} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {seatCounts} from '@/domain/model'
import {PARTY_COLORS,partyName,partyShort} from '@/domain/parties'
import {t} from '@/i18n'
import {fmt,mayorStatus} from '@/domain/format'
import {useElectionStore} from '@/stores/election'
// Transient summary over the map; the full detail stays in the normal-flow MapInspector.
const props=defineProps<{index:number;pinned:boolean}>()
const emit=defineEmits<{details:[]}>()
const store=useElectionStore()
const row=computed(()=>store.data.rows[props.index])
const seats=computed(()=>seatCounts(row.value,store.mode))
const mayor=computed(()=>store.data.mayors[props.index])
</script>

<template>
  <div class="grid gap-3">
    <div class="flex items-baseline justify-between gap-3">
      <strong class="font-serif text-lg leading-tight">{{ row[0] }}</strong>
      <small class="text-xs text-muted-foreground">{{ t('float.council',{n:row[1]}) }}</small>
    </div>
    <div class="flex h-1.5 overflow-hidden rounded-full bg-track" aria-hidden="true">
      <i v-for="(n,i) in seats" :key="i" :style="{flexGrow:n,background:PARTY_COLORS[i]}" />
    </div>
    <ul class="flex flex-wrap gap-1.5 text-xs" :aria-label="t('float.councilLabel')">
      <li v-for="(n,i) in seats" :key="i" class="flex items-center gap-1 rounded-full border px-2 py-0.5"><i class="size-2 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" />{{ partyShort(i) }} <b>{{ n }}</b></li>
    </ul>
    <div class="border-t pt-2 text-sm">
      <div class="flex items-center justify-between gap-2"><small class="text-xs text-muted-foreground">{{ t('float.mayorLead') }}</small><small class="text-xs" :class="mayor[8]?'text-primary':'text-muted-foreground'">{{ mayorStatus(mayor[8]) }}</small></div>
      <p class="flex flex-wrap items-baseline gap-x-2"><b :style="{color:PARTY_COLORS[mayor[1]]}">{{ mayor[0] }}</b><span class="text-xs text-muted-foreground">{{ partyName(mayor[1]) }}</span></p>
      <p class="text-xs text-muted-foreground">{{ t('float.votesRate',{n:fmt(mayor[2]),rate:mayor[3]}) }}</p>
    </div>
    <Button v-if="pinned" variant="outline" class="h-11" @click="emit('details')">{{ t('float.details') }}<ArrowRight aria-hidden="true" /></Button>
  </div>
</template>
