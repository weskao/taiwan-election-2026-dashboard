<script setup lang="ts">
import type { ToggleGroupRootEmits, ToggleGroupRootProps } from "reka-ui"
import { computed, ref, watchPostEffect, type HTMLAttributes } from "vue"
import { reactiveOmit, useMutationObserver, useResizeObserver } from "@vueuse/core"
import { ToggleGroupRoot, useForwardPropsEmits } from "reka-ui"
import { cn } from "@/lib/utils"

const props = withDefaults(defineProps<ToggleGroupRootProps & { class?: HTMLAttributes["class"]; layout?: "segmented" | "wrap" }>(), { layout: "segmented" })
const emits = defineEmits<ToggleGroupRootEmits>()

const delegatedProps = reactiveOmit(props, "class", "layout")
const forwarded = useForwardPropsEmits(delegatedProps, emits)

const indicator=ref<HTMLSpanElement|null>(null)
const root=computed(()=>indicator.value?.parentElement??null)
const geometry=ref<{x:number;y:number;width:number;height:number}|null>(null)
function measure(){
  const selected=root.value?.querySelector<HTMLElement>(':scope > [data-slot="toggle-group-item"][data-state="on"]')
  if(!selected||!selected.offsetWidth||!selected.offsetHeight){geometry.value=null;return}
  const next={x:selected.offsetLeft,y:selected.offsetTop,width:selected.offsetWidth,height:selected.offsetHeight}
  const old=geometry.value
  if(!old||old.x!==next.x||old.y!==next.y||old.width!==next.width||old.height!==next.height)geometry.value=next
}
watchPostEffect(()=>{void props.modelValue;measure()})
useResizeObserver(root,measure)
useMutationObserver(root,measure,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['data-state']})
const indicatorStyle=computed(()=>geometry.value?{transform:`translate3d(${geometry.value.x}px,${geometry.value.y}px,0)`,width:`${geometry.value.width}px`,height:`${geometry.value.height}px`}:undefined)
</script>

<template>
  <ToggleGroupRoot v-slot="slotProps" data-slot="toggle-group" v-bind="forwarded" :data-layout="props.layout" :data-sliding="geometry?'true':undefined" :class="cn('atlas-toggle-group flex min-w-0 max-w-full items-center', props.layout==='wrap'?'w-fit flex-wrap gap-1 rounded-2xl border bg-background/40 p-1':'w-full rounded-full border bg-background/40 p-1', props.class)">
    <span v-if="props.type==='single'" v-show="geometry" ref="indicator" data-slot="toggle-group-indicator" data-testid="toggle-group-indicator" class="atlas-toggle-indicator" aria-hidden="true" :style="indicatorStyle" />
    <slot v-bind="slotProps" />
  </ToggleGroupRoot>
</template>
