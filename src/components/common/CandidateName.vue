<script setup lang="ts">
import {Check} from '@lucide/vue'
import {computed} from 'vue'
import type {CandidateResult} from '@/domain/model'
import {t} from '@/i18n'
const props=defineProps<{name:string;result?:CandidateResult}>()
const elected=computed(()=>props.result==='elected'||props.result==='reserved')
</script>

<template>
  <span v-live-cue="{scope:name,value:result,kind:'badge'}" class="atlas-candidate-name" :data-elected="elected?'true':undefined">
    <strong>{{ name }}</strong>
    <span v-if="result" :data-testid="elected?'elected-badge':'candidate-result-badge'" class="atlas-result-badge" :class="{'atlas-result-elected':elected}" :title="t('result.description.'+result)">
      <Check v-if="elected" class="size-3 shrink-0" aria-hidden="true" />
      {{ t('result.label.'+result) }}
    </span>
  </span>
</template>
