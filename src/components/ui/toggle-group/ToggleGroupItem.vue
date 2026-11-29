<script setup lang="ts">
import type { ToggleGroupItemProps } from "reka-ui"
import type { HTMLAttributes } from "vue"
import { reactiveOmit } from "@vueuse/core"
import { ToggleGroupItem, useForwardProps } from "reka-ui"
import { cn } from "@/lib/utils"

const props = defineProps<ToggleGroupItemProps & { class?: HTMLAttributes["class"] }>()
const delegatedProps = reactiveOmit(props, "class")
const forwarded = useForwardProps(delegatedProps)
</script>

<template>
  <ToggleGroupItem
    v-slot="slotProps"
    data-slot="toggle-group-item"
    v-bind="forwarded"
    :class="cn('atlas-toggle-item inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1 rounded-full px-1.5 text-center text-sm font-semibold leading-tight disabled:opacity-50 sm:px-3', props.class)"
  >
    <slot v-bind="slotProps" />
  </ToggleGroupItem>
</template>
