<script setup lang="ts">
import {t} from '@/i18n'
import {Download} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {Card} from '@/components/ui/card'
import {PARTY_COLORS} from '@/domain/parties'
import MapStage from './MapStage.vue'
import {useElectionStore} from '@/stores/election'
const store=useElectionStore()
defineProps<{subtitle:string;freshness:string;ribbon:number[];status:string}>()
const emit=defineEmits<{csv:[]}>()
</script>

<template>
  <Card class="atlas-map min-w-0 gap-3 py-0">
    <MapStage>
      <template #title>
        <h1 class="font-serif leading-tight tracking-tight">{{ t('map.title.prefix') }}<span class="text-primary">{{ t('map.title.accent') }}</span><sup class="ml-1 text-sm text-muted-foreground tabular-nums">{{ t('app.year') }}</sup></h1>
        <p class="text-xs text-muted-foreground">{{ t('map.header',{subtitle}) }}</p>
      </template>
      <template #toolbar>
        <slot name="legend" />
      </template>
      <template #filters><slot name="controls" /></template>
      <template #controls>
        <div v-live-geometry class="atlas-mini-stack flex h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-track" aria-hidden="true">
          <i v-for="(n,i) in ribbon" :key="i" class="atlas-bar-fill" :style="{flexGrow:n,background:PARTY_COLORS[i]}" />
        </div>
        <Button variant="outline" class="h-11" @click="emit('csv')"><Download aria-hidden="true" />{{ t('common.csv') }}</Button>
      </template>
      <slot />
    </MapStage>
    <small class="text-xs text-muted-foreground">{{ freshness }}</small>
    <slot name="notice" />
    <slot name="inspector" />
    <small v-if="store.paths.length" class="text-xs text-muted-foreground">{{ t('map.footnote',{status}) }}</small>
  </Card>
</template>
