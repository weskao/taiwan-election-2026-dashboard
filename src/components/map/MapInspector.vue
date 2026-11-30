<script setup lang="ts">
// Sits in normal flow under the map so it never covers geography (DESIGN.md).
defineProps<{title:string;caption:string;badge?:string;color:string}>()
</script>

<template>
  <div data-testid="map-inspector" class="min-w-0 scroll-mt-20 scroll-mb-24 rounded-xl border bg-background/50 p-3 sm:p-4 md:scroll-mb-4">
    <div class="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3" aria-live="polite">
      <span class="h-9 w-1.5 shrink-0 rounded-full" :style="{background:color}" aria-hidden="true" />
      <div class="min-w-0"><strong data-inspector-heading tabindex="-1" class="block font-serif text-lg leading-tight outline-none focus-visible:ring-2 focus-visible:ring-ring">{{ title }}</strong><small class="text-xs text-muted-foreground">{{ caption }}</small></div>
      <div class="ml-auto min-w-0 shrink-0 text-right"><slot name="badge"><b class="text-sm">{{ badge }}</b></slot></div>
    </div>
    <div class="mt-3"><slot /></div>
  </div>
</template>
