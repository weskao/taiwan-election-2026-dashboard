<script setup lang="ts">
import { computed, onMounted, ref, useId, type HTMLAttributes } from "vue"
import { useResizeObserver } from "@vueuse/core"
import { ChevronLeft, ChevronRight } from "@lucide/vue"
import { cn } from "@/lib/utils"
import { t } from "@/i18n"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ class?: HTMLAttributes["class"] }>()
const viewport = ref<HTMLDivElement | null>(null)
const table = ref<HTMLTableElement | null>(null)
const hintId = useId()
const canLeft = ref(false), canRight = ref(false)
const overflowing = computed(() => canLeft.value || canRight.value)

function measure() {
  const el = viewport.value
  if (!el) return
  // Tolerate subpixel rounding on zoomed and high-DPI displays.
  const max = el.scrollWidth - el.clientWidth
  canLeft.value = max > 1 && el.scrollLeft > 1
  canRight.value = max > 1 && el.scrollLeft < max - 1
}
function move(direction: -1 | 1) {
  const el = viewport.value
  if (!el) return
  // Keep part of the previous view visible for context. Native swiping remains available.
  el.scrollBy({ left: direction * Math.round(el.clientWidth * .8), behavior: "auto" })
  measure()
}
useResizeObserver([viewport, table], measure)
onMounted(measure)
</script>

<template>
  <div class="atlas-table-frame min-w-0">
    <div v-if="overflowing" data-testid="table-scroll-hint" class="atlas-table-hint flex min-w-0 items-center gap-2 border-b px-2 sm:px-3">
      <span :id="hintId" class="min-w-0 flex-1 text-xs leading-relaxed text-muted-foreground">{{ t('common.tableScrollHint') }}</span>
      <div class="flex shrink-0 items-center">
        <button type="button" class="atlas-table-scroll-button" :aria-label="t('common.tableScrollLeft')" :disabled="!canLeft" @click="move(-1)">
          <ChevronLeft class="size-4" aria-hidden="true" />
        </button>
        <button type="button" class="atlas-table-scroll-button" :aria-label="t('common.tableScrollRight')" :disabled="!canRight" @click="move(1)">
          <ChevronRight class="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
    <div class="relative min-w-0">
      <div ref="viewport" v-bind="$attrs" data-slot="table-container" class="relative w-full overflow-auto" :aria-describedby="[$attrs['aria-describedby'], overflowing ? hintId : null].filter(Boolean).join(' ') || undefined" @scroll.passive="measure">
        <table ref="table" data-slot="table" :class="cn('w-full caption-bottom text-sm', props.class)">
          <slot />
        </table>
      </div>
      <span v-if="canLeft" data-slot="table-scroll-edge-left" class="atlas-table-scroll-edge atlas-table-scroll-edge-left" aria-hidden="true" />
      <span v-if="canRight" data-slot="table-scroll-edge-right" class="atlas-table-scroll-edge atlas-table-scroll-edge-right" aria-hidden="true" />
    </div>
  </div>
</template>
