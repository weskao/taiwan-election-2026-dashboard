<script setup lang="ts">
import {ref,watchPostEffect} from 'vue'
import {useResizeObserver} from '@vueuse/core'
defineOptions({inheritAttrs:false})
const viewport=ref<HTMLElement|null>(null)
const content=ref<HTMLElement|null>(null)
const more=ref(false)
function measure(){
 const el=viewport.value
 // The decorative edge indicates hidden content, not the viewport's trailing padding.
 // WebKit can settle a few pixels short of the integer scrollHeight after scrolling.
 const padding=el?parseFloat(getComputedStyle(el).paddingBottom)||0:0
 more.value=!!el&&el.scrollHeight - el.clientHeight - el.scrollTop>Math.max(1,padding)
}
watchPostEffect(measure)
useResizeObserver([viewport,content],measure)
defineExpose({viewport})
</script>
<template>
 <div class="relative flex min-h-0 min-w-0 flex-1 flex-col">
  <div ref="viewport" v-bind="$attrs" class="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain" @scroll.passive="measure">
   <div ref="content" class="flow-root min-w-0"><slot /></div>
  </div>
  <span v-if="more" data-testid="scroll-region-bottom-edge" class="atlas-scroll-region-edge" aria-hidden="true" />
 </div>
</template>
