<script setup lang="ts">
import {I18nT} from 'vue-i18n'
import CountUp from '@/components/common/CountUp.vue'
import {msg,t} from '@/i18n'
import {computed,ref,watch} from 'vue'
import {RefreshCw,Timer,ChevronDown} from '@lucide/vue'
import {useDisplayStore} from '@/stores/display'
import {intervalText} from '@/domain/format'
import {Button} from '@/components/ui/button'
import {Card} from '@/components/ui/card'
import {Input} from '@/components/ui/input'
import AppSelect from '@/components/common/AppSelect.vue'
import Countdown from '@/components/common/Countdown.vue'
import {validInterval} from '@/domain/model'
import {useElectionStore} from '@/stores/election'
const store=useElectionStore(),display=useDisplayStore()
const advanced=ref(false)
const hasData=computed(()=>!!(store.mayorLast||store.councilLast))
const statusFields=computed(()=>[
 {label:t('monitor.lastAttempt'),value:store.lastAttempt??t('status.neverAttempted'),numeric:!!store.lastAttempt},
 {label:t('monitor.mayorDataTime'),value:store.mayorLast??t('status.neverUpdated'),numeric:!!store.mayorLast},
 {label:t('monitor.councilDataTime'),value:store.councilLast??t('status.neverUpdated'),numeric:false,coverage:true}
])
const custom=ref(store.defaultInterval)
const options=computed(()=>[...new Set([0,30,60,120,300,600,1800,3600,store.interval])].sort((a,b)=>a-b).map(n=>[n,n?t('countdown.seconds',{n}):t('monitor.pause')] as const))
const canApply=computed(()=>validInterval(custom.value)&&custom.value!==0)
watch(()=>store.interval,n=>{if(n)custom.value=n})
const apply=(n:number)=>store.setIntervalSeconds(n)
</script>

<template>
  <Card id="monitor" :aria-label="t('monitor.region')" role="region" class="gap-4 p-4 md:p-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex min-w-0 items-center gap-3">
        <span class="grid size-11 shrink-0 place-items-center rounded-full bg-accent/40 text-primary"><Timer class="size-5" aria-hidden="true" /></span>
        <div class="min-w-0"><h2 class="font-semibold">{{ t('monitor.title') }}</h2><p class="text-xs text-muted-foreground">{{ store.interval?t('popover.schedule',{interval:intervalText(store.interval)}):t('popover.paused') }} · <Countdown /></p></div>
      </div>
      <Button class="h-11" :disabled="store.busy" :aria-busy="store.busy" @click="store.refresh"><RefreshCw :class="{'atlas-refresh-spin':store.busy}" aria-hidden="true" />{{ t('monitor.refreshNow') }}</Button>
    </div>
    <p class="text-xs text-muted-foreground">{{ t(store.liveMode?'monitor.liveDefault':'monitor.default') }}</p>
    <div data-testid="monitor-note" class="atlas-monitor-note min-w-0 border-t pt-3">
      <!-- Only status changes are announced; timestamps are not live regions. -->
      <p aria-live="polite" class="text-sm leading-relaxed">{{ store.liveState==='status.failed'?t(hasData?'monitor.cachedFailure':'monitor.bundledFailure'):msg(store.message) }}</p>
      <dl class="mt-3 grid min-w-0 gap-x-4 gap-y-3 border-t pt-3 sm:grid-cols-2 lg:grid-cols-3">
        <div v-for="field in statusFields" :key="field.label" class="grid min-w-0 gap-1">
          <dt class="text-xs leading-relaxed text-muted-foreground">{{ field.label }}</dt>
          <dd class="min-w-0 break-words text-sm leading-relaxed" :class="{'tabular-nums':field.numeric}">{{ field.value }}<template v-if="field.coverage"> · <I18nT keypath="council.coverage" tag="span"><template #received><CountUp :value="store.councilReceived" :entrance="false" /></template><template #total>{{ store.districtCount }}</template><template #complete><CountUp :value="store.councilComplete" :entrance="false" /></template></I18nT><template v-if="store.councilFailures"> · <I18nT keypath="council.failed" tag="span"><template #n><CountUp :value="store.councilFailures" :entrance="false" /></template></I18nT></template></template></dd>
        </div>
      </dl>
    </div>
    <button type="button" data-testid="monitor-advanced-toggle" id="monitor-advanced-toggle" aria-controls="monitor-advanced-region" :aria-expanded="advanced" class="atlas-party-toggle flex min-h-11 items-center justify-between gap-2 rounded-md border-t px-2 text-left text-sm font-medium" @click="advanced=!advanced">
      {{ t('monitor.advanced') }}<ChevronDown class="atlas-party-chevron size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </button>
    <div id="monitor-advanced-region" role="region" aria-labelledby="monitor-advanced-toggle" :aria-hidden="!advanced" :inert="!advanced">
    <Transition name="atlas-party-fold" :css="display.effectiveMotion">
      <div v-if="advanced" id="monitor-advanced" class="atlas-party-panel">
        <div class="min-h-0 min-w-0 overflow-hidden">
          <div class="grid gap-3 pb-2 sm:grid-cols-2">
            <div class="grid min-w-0 gap-1.5">
              <label for="interval" class="text-xs text-muted-foreground">{{ t('monitor.interval') }}</label>
              <AppSelect id="interval" :label="t('monitor.interval')" :model-value="store.interval" :options="options" @update:model-value="apply" />
            </div>
            <div class="grid min-w-0 gap-1.5">
              <label for="custom" class="text-xs text-muted-foreground">{{ t('monitor.custom') }}</label>
              <div class="flex gap-2"><Input id="custom" v-model.number="custom" type="number" min="30" max="3600" class="h-11 w-28" /><Button variant="outline" class="h-11" :disabled="!canApply" @click="apply(custom)">{{ t('monitor.apply') }}</Button></div>
            </div>
            <p v-if="store.liveState==='status.failed'" data-testid="monitor-error-detail" class="min-w-0 break-words text-xs text-muted-foreground sm:col-span-2">{{ msg(store.message) }}</p>
          </div>
        </div>
      </div>
    </Transition>
    </div>
  </Card>
</template>
