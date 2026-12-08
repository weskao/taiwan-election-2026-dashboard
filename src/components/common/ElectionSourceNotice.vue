<script setup lang="ts">
import {computed} from 'vue'
import {useRoute} from 'vue-router'
import {fullDateTimeOf} from '@/domain/format'
import {useElectionStore} from '@/stores/election'
import {t} from '@/i18n'
const route=useRoute(),store=useElectionStore()
const kinds=computed<readonly ('mayor'|'council')[]>(()=>route.path==='/mayor'?['mayor']:route.path==='/overview'?['mayor','council']:['council'])
const retained=computed(()=>store.liveState==='status.cached'||store.liveState==='status.failed')
</script>

<template>
  <aside data-testid="source-notice" :aria-label="t('transparency.sourceLabel')" class="grid min-w-0 items-baseline gap-x-3 border-t pt-2 text-xs leading-relaxed text-muted-foreground sm:flex sm:flex-wrap">
    <p>{{ t('transparency.resultNotice') }}</p>
    <ul data-testid="result-provenance" class="grid w-full min-w-0 gap-1">
      <li v-for="kind in kinds" :key="kind">
        {{ t('transparency.coverage.'+kind,store.observationSummary[kind]) }}
        <span v-if="store.observationSummary[kind].latest!==null">
          · {{ t('transparency.latestObserved') }}
          <time :datetime="new Date(store.observationSummary[kind].latest!).toISOString()">{{ fullDateTimeOf(store.observationSummary[kind].latest!) }}</time>
          <span v-if="retained"> · {{ t('transparency.retainedObservation') }}</span>
        </span>
        <span v-else> · {{ t('transparency.noObservation') }}</span>
      </li>
    </ul>
    <RouterLink to="/sources" class="inline-flex min-h-11 w-fit items-center font-medium text-primary underline underline-offset-2">{{ t('transparency.sources') }}</RouterLink>
  </aside>
</template>
