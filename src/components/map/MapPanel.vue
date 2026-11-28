<script setup lang="ts">
import {Download} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {Card} from '@/components/ui/card'
import {PARTY_COLORS} from '@/domain/parties'
defineProps<{subtitle:string;freshness:string;ribbon:number[];status:string}>()
const emit=defineEmits<{csv:[]}>()
</script>

<template>
  <Card class="min-w-0 gap-4 p-4 md:p-6">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 class="font-serif text-3xl leading-tight tracking-tight md:text-4xl">台灣<span class="text-primary">選舉版圖</span><sup class="ml-1 text-sm text-muted-foreground">2026</sup></h1>
        <p class="text-sm text-muted-foreground">{{ subtitle }} · 22 縣市 · 非正式快照</p>
        <small class="text-xs text-muted-foreground">{{ freshness }}</small>
      </div>
      <Button variant="outline" class="h-11" @click="emit('csv')"><Download aria-hidden="true" />CSV</Button>
    </div>
    <div class="flex h-2 overflow-hidden rounded-full bg-track" aria-hidden="true">
      <i v-for="(n,i) in ribbon" :key="i" class="transition-[flex-grow] duration-500" :style="{flexGrow:n,background:PARTY_COLORS[i]}" />
    </div>
    <slot name="notice" />
    <div class="flex flex-wrap gap-3"><slot name="controls" /></div>
    <slot name="legend" />
    <slot />
    <slot name="inspector" />
    <small class="text-xs text-muted-foreground">{{ status }} · 金門、連江為插圖；界線為政府開放圖資簡化版。暖灰色表示待確認或並列。</small>
  </Card>
</template>
