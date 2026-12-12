<script setup lang="ts">
import {mayorStatus} from '@/domain/format'
import {t} from '@/i18n'
defineProps<{complete:number;available:boolean;scope:string|number}>()
</script>

<template>
  <span v-live-cue="{scope,value:available?(complete?'complete':'counting'):'unavailable',kind:'badge'}" data-testid="mayor-count-status" :data-count-status="available?(complete?'complete':'counting'):'unavailable'" class="atlas-count-status" :title="available?t(complete?'mayor.status.doneHint':'mayor.status.leadingHint'):t('mayor.noCandidateData')">
    <i class="atlas-count-status-dot" aria-hidden="true" />
    {{ available?mayorStatus(complete):t('mayor.noCandidateData') }}
  </span>
</template>
