<script setup lang="ts">
import {msg,t} from '@/i18n'
import {computed,ref,watch} from 'vue'
import {RefreshCw,Timer} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {Card} from '@/components/ui/card'
import {Input} from '@/components/ui/input'
import AppSelect from '@/components/common/AppSelect.vue'
import Countdown from '@/components/common/Countdown.vue'
import {validInterval} from '@/domain/model'
import {useElectionStore} from '@/stores/election'
const store=useElectionStore()
const statusFields=computed(()=>[
 {label:t('monitor.lastAttempt'),value:store.lastAttempt??t('status.neverAttempted'),numeric:!!store.lastAttempt},
 {label:t('popover.mayor'),value:store.mayorLast??t('status.neverUpdated'),numeric:!!store.mayorLast},
 {label:t('popover.council'),value:t('council.coverage',{received:store.councilReceived,total:store.districtCount,complete:store.councilComplete})+(store.councilFailures?' · '+t('council.failed',{n:store.councilFailures}):''),numeric:false}
])
const custom=ref(store.defaultInterval)
const options=computed(()=>[...new Set([0,30,60,120,300,600,1800,3600,store.interval])].sort((a,b)=>a-b).map(n=>[n,n?t('countdown.seconds',{n}):t('monitor.pause')] as const))
const canApply=computed(()=>validInterval(custom.value)&&custom.value!==0)
watch(()=>store.interval,n=>{if(n)custom.value=n})
const apply=(n:number)=>store.setIntervalSeconds(n)
</script>

<template>
  <Card id="monitor" :aria-label="t('monitor.region')" role="region" class="gap-4 p-4 md:p-5">
    <div class="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[auto_auto_auto_1fr]">
      <div class="flex items-center gap-3">
        <span class="grid size-11 place-items-center rounded-full bg-accent/40 text-primary"><Timer class="size-5" aria-hidden="true" /></span>
        <div><p class="text-xs text-muted-foreground">{{ t('monitor.countdown') }}</p><b class="text-xl"><Countdown /></b></div>
      </div>
      <div class="grid gap-1.5">
        <label for="interval" class="text-xs text-muted-foreground">{{ t('monitor.interval') }}</label>
        <AppSelect id="interval" :label="t('monitor.interval')" :model-value="store.interval" :options="options" @update:model-value="apply" />
        <small class="text-xs text-muted-foreground">{{ t(store.liveMode?'monitor.liveDefault':'monitor.default') }}</small>
      </div>
      <div class="grid gap-1.5">
        <label for="custom" class="text-xs text-muted-foreground">{{ t('monitor.custom') }}</label>
        <div class="flex gap-2">
          <Input id="custom" v-model.number="custom" type="number" min="30" max="3600" class="h-11 w-28" />
          <Button variant="outline" class="h-11" :disabled="!canApply" @click="apply(custom)">{{ t('monitor.apply') }}</Button>
        </div>
      </div>
      <!-- Neither disabled nor relabelled while busy (store.refresh ignores re-entry): a refresh must not dim or flash the UI. -->
      <Button class="h-11 justify-self-start lg:justify-self-end" @click="store.refresh">
        <RefreshCw aria-hidden="true" />{{ t('monitor.refreshNow') }}
      </Button>
    </div>
    <div data-testid="monitor-note" class="atlas-monitor-note min-w-0 rounded-lg border bg-background/40 p-3 sm:p-4">
      <!-- Only status changes are announced; timestamps are not live regions. -->
      <p aria-live="polite" class="text-sm leading-relaxed">{{ msg(store.message) }}</p>
      <dl class="mt-3 grid min-w-0 gap-x-4 gap-y-3 border-t pt-3 sm:grid-cols-2 lg:grid-cols-3">
        <div v-for="field in statusFields" :key="field.label" class="grid min-w-0 gap-1">
          <dt class="text-xs leading-relaxed text-muted-foreground">{{ field.label }}</dt>
          <dd class="min-w-0 break-words text-sm leading-relaxed" :class="{'tabular-nums':field.numeric}">{{ field.value }}</dd>
        </div>
      </dl>
    </div>
  </Card>
</template>
