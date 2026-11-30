<script setup lang="ts">
import {mayorStatus} from '@/domain/format'
import {t} from '@/i18n'
defineProps<{complete:number;scope:string|number}>()
</script>

<template>
  <span v-live-cue="{scope,value:Boolean(complete),kind:'badge'}" data-testid="mayor-count-status" :data-count-status="complete?'complete':'counting'" class="atlas-count-status" :title="t(complete?'mayor.status.doneHint':'mayor.status.leadingHint')">
    <i class="atlas-count-status-dot" aria-hidden="true" />
    {{ mayorStatus(complete) }}
  </span>
</template>
