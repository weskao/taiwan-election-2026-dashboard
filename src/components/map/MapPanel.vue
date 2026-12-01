<script setup lang="ts">
import {t} from '@/i18n'
import {Download} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {Card} from '@/components/ui/card'
import {PARTY_COLORS} from '@/domain/parties'
import MapStage from './MapStage.vue'
defineProps<{subtitle:string;freshness:string;ribbon:number[];status:string}>()
const emit=defineEmits<{csv:[]}>()
</script>

<template>
  <Card class="atlas-map min-w-0 gap-4 py-0">
    <MapStage>
      <template #title>
        <h1 class="font-serif text-3xl leading-tight tracking-tight md:text-4xl">{{ t('map.title.prefix') }}<span class="text-primary">{{ t('map.title.accent') }}</span><sup class="ml-1 text-sm text-muted-foreground tabular-nums">{{ t('app.year') }}</sup></h1>
        <p class="text-xs text-muted-foreground">{{ t('map.header',{subtitle}) }}</p>
      </template>
      <template #toolbar>
        <slot name="legend" />
        <div v-live-geometry class="atlas-mini-stack flex h-2 overflow-hidden rounded-full bg-track" aria-hidden="true">
          <i v-for="(n,i) in ribbon" :key="i" class="atlas-bar-fill" :style="{flexGrow:n,background:PARTY_COLORS[i]}" />
        </div>
      </template>
      <template #filters><slot name="controls" /></template>
      <template #controls>
        <Button variant="outline" class="h-11" @click="emit('csv')"><Download aria-hidden="true" />{{ t('common.csv') }}</Button>
      </template>
      <slot />
    </MapStage>
    <small class="text-xs text-muted-foreground">{{ freshness }}</small>
    <slot name="notice" />
    <slot name="inspector" />
    <small class="text-xs text-muted-foreground">{{ t('map.footnote',{status}) }}</small>
  </Card>
</template>
