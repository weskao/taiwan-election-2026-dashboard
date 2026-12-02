<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import { cn } from "@/lib/utils"

interface SkeletonProps {
  class?: HTMLAttributes["class"]
  as?: "div" | "span"
}

const props = defineProps<SkeletonProps>()
</script>

<template>
  <component
    :is="props.as ?? 'div'"
    v-data-reveal
    data-slot="skeleton" aria-hidden="true"
    :class="cn('atlas-shared-skeleton atlas-loading-shape', props.class)"
  ><slot /></component>
</template>
