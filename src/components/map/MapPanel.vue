<script setup lang="ts">
import {t} from '@/i18n'
import {Download} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {Card} from '@/components/ui/card'
import {PARTY_COLORS} from '@/domain/parties'
defineProps<{subtitle:string;freshness:string;ribbon:number[];status:string}>()
const emit=defineEmits<{csv:[]}>()
</script>

<template>
  <Card class="atlas-map min-w-0 gap-4 p-4 md:p-6">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 class="font-serif text-3xl leading-tight tracking-tight md:text-4xl">{{ t('map.title.prefix') }}<span class="text-primary">{{ t('map.title.accent') }}</span><sup class="ml-1 text-sm text-muted-foreground tabular-nums">{{ t('app.year') }}</sup></h1>
        <p class="text-sm text-muted-foreground">{{ t('map.header',{subtitle}) }}</p>
        <small class="text-xs text-muted-foreground">{{ freshness }}</small>
      </div>
      <Button variant="outline" class="h-11" @click="emit('csv')"><Download aria-hidden="true" />{{ t('common.csv') }}</Button>
    </div>
    <div v-live-geometry class="atlas-mini-stack flex h-2 overflow-hidden rounded-full bg-track" aria-hidden="true">
      <i v-for="(n,i) in ribbon" :key="i" class="atlas-bar-fill" :style="{flexGrow:n,background:PARTY_COLORS[i]}" />
    </div>
    <slot name="notice" />
    <div class="flex flex-wrap gap-3"><slot name="controls" /></div>
    <slot name="legend" />
    <slot />
    <slot name="inspector" />
    <small class="text-xs text-muted-foreground">{{ t('map.footnote',{status}) }}</small>
  </Card>
</template>
