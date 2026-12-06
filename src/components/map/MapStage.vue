<script setup lang="ts">
import {provide,ref} from 'vue'
import ElectionSourceNotice from '@/components/common/ElectionSourceNotice.vue'
const pickerTarget=ref<HTMLElement>()
provide('map-picker-target',pickerTarget)
</script>
<template>
  <div data-testid="map-stage" class="atlas-map-stage">
    <div class="atlas-map-stage-top min-w-0">
      <div class="atlas-map-stage-heading">
        <div class="atlas-map-stage-title min-w-0"><slot name="title" /></div>
        <div class="atlas-map-stage-actions min-w-0">
          <div ref="pickerTarget" class="atlas-map-stage-picker min-w-0" />
          <slot name="filters" />
        </div>
      </div>
      <div class="atlas-map-stage-toolbar min-w-0"><slot name="toolbar" /></div>
    </div>
    <div class="atlas-map-stage-visual min-w-0"><slot /></div>
  </div>
  <div v-if="$slots.controls" class="flex min-w-0 flex-wrap items-end gap-2 border-t pt-3"><slot name="controls" /></div>
  <ElectionSourceNotice />
</template>
