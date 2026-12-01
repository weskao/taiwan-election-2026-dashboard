<script setup lang="ts">
import {countyLabel} from '@/domain/localizedElection'
import {ArrowRight,X} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {t} from '@/i18n'
import ScrollRegion from '@/components/common/ScrollRegion.vue'
import LensToggle from '@/components/common/LensToggle.vue'
import CountySections from '@/components/county/CountySections.vue'
import type {Lens} from '@/domain/model'
import {useElectionStore} from '@/stores/election'
// Transient summary over the map (fine pointer only): compact preview on hover, full card with the lens once pinned.
defineProps<{index:number;pinned:boolean;lensControl?:boolean}>()
const lens=defineModel<Lens>('lens',{required:true})
const emit=defineEmits<{details:[];close:[]}>()
const store=useElectionStore()
</script>

<template>
  <div :class="pinned?'flex h-full min-h-0 flex-col':'grid gap-3'">
    <div :class="pinned?'shrink-0 space-y-2 border-b px-3 pt-2 pb-2':''">
      <div class="flex items-center justify-between gap-2">
        <strong class="min-w-0 font-serif text-lg leading-tight">{{ countyLabel(store.counties[index]) }}</strong>
        <button v-if="pinned" type="button" class="grid size-11 shrink-0 place-items-center rounded-full hover:bg-secondary" :aria-label="t('sheet.close')" @click="emit('close')"><X class="size-4" aria-hidden="true" /></button>
        <small v-else class="text-xs text-muted-foreground">{{ t('float.clickHint') }}</small>
      </div>
      <LensToggle v-if="pinned&&lensControl" v-model="lens" />
    </div>
    <ScrollRegion v-if="pinned" class="atlas-county-scroll px-3 py-3">
      <CountySections :key="lens" :index="index" :lens="lens" />
    </ScrollRegion>
    <CountySections v-else :index="index" :lens="lens" mini preview />
    <div v-if="pinned" class="shrink-0 border-t bg-card p-3">
      <Button variant="outline" class="h-11 w-full" @click="emit('details')">{{ t('float.details') }}<ArrowRight aria-hidden="true" /></Button>
    </div>
  </div>
</template>
