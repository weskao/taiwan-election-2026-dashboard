<script setup lang="ts">
import {ArrowRight} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {t} from '@/i18n'
import LensToggle from '@/components/common/LensToggle.vue'
import CountySections from '@/components/county/CountySections.vue'
import type {Lens} from '@/domain/model'
import {useElectionStore} from '@/stores/election'
// Transient summary over the map (fine pointer only): compact preview on hover, full card with the lens once pinned.
defineProps<{index:number;pinned:boolean;lensControl?:boolean}>()
const lens=defineModel<Lens>('lens',{required:true})
const emit=defineEmits<{details:[]}>()
const store=useElectionStore()
</script>

<template>
  <div class="grid gap-3">
    <div class="flex items-baseline justify-between gap-3">
      <strong class="font-serif text-lg leading-tight">{{ store.counties[index] }}</strong>
      <small v-if="!pinned" class="text-xs text-muted-foreground">{{ t('float.clickHint') }}</small>
    </div>
    <LensToggle v-if="pinned&&lensControl" v-model="lens" />
    <CountySections :index="index" :lens="lens" :mini="!pinned" />
    <Button v-if="pinned" variant="outline" class="sticky bottom-0 h-11 bg-card" @click="emit('details')">{{ t('float.details') }}<ArrowRight aria-hidden="true" /></Button>
  </div>
</template>
