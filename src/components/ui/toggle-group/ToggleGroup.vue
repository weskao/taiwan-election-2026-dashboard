<script setup lang="ts">
import type { ToggleGroupRootEmits, ToggleGroupRootProps } from "reka-ui"
import type { HTMLAttributes } from "vue"
import { reactiveOmit } from "@vueuse/core"
import { ToggleGroupRoot, useForwardPropsEmits } from "reka-ui"
import { cn } from "@/lib/utils"

const props = withDefaults(defineProps<ToggleGroupRootProps & { class?: HTMLAttributes["class"]; layout?: "segmented" | "wrap" }>(), { layout: "segmented" })
const emits = defineEmits<ToggleGroupRootEmits>()

const delegatedProps = reactiveOmit(props, "class", "layout")
const forwarded = useForwardPropsEmits(delegatedProps, emits)
</script>

<template>
  <ToggleGroupRoot v-slot="slotProps" data-slot="toggle-group" v-bind="forwarded" :data-layout="props.layout" :class="cn('atlas-toggle-group flex min-w-0 max-w-full items-center', props.layout==='wrap'?'w-fit flex-wrap gap-1.5':'w-full rounded-full border bg-background/40 p-1', props.class)">
    <slot v-bind="slotProps" />
  </ToggleGroupRoot>
</template>
