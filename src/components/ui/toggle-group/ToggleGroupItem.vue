<script setup lang="ts">
import type { ToggleGroupItemProps } from "reka-ui"
import type { HTMLAttributes } from "vue"
import { reactiveOmit } from "@vueuse/core"
import { ToggleGroupItem, useForwardProps } from "reka-ui"
import { cn } from "@/lib/utils"
import { Check } from "@lucide/vue"

const props = defineProps<ToggleGroupItemProps & { class?: HTMLAttributes["class"] }>()
const delegatedProps = reactiveOmit(props, "class")
const forwarded = useForwardProps(delegatedProps)
</script>

<template>
  <ToggleGroupItem
    v-slot="slotProps"
    data-slot="toggle-group-item"
    v-bind="forwarded"
    :class="cn('atlas-toggle-item inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1 rounded-full text-center text-sm font-semibold leading-tight disabled:opacity-50', props.class)"
  >
    <Check class="atlas-toggle-check size-3.5 shrink-0" aria-hidden="true" />
    <span class="atlas-control-label"><slot v-bind="slotProps" /></span>
  </ToggleGroupItem>
</template>
