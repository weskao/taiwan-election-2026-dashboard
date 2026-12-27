<script setup lang="ts">
import RefreshButton from '@/components/common/RefreshButton.vue'
import RefreshFeedback from '@/components/common/RefreshFeedback.vue'
import {I18nT} from 'vue-i18n'
import CountUp from '@/components/common/CountUp.vue'
import {t} from '@/i18n'
import {computed} from 'vue'
import {RefreshCw} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {Popover,PopoverContent,PopoverTrigger} from '@/components/ui/popover'
import Countdown from '@/components/common/Countdown.vue'
import {fullDateTimeOf,intervalText,observationDateOf} from '@/domain/format'
import {useElectionStore} from '@/stores/election'
const store=useElectionStore()
const failed=computed(()=>store.liveState==='status.failed')
const latest=computed(()=>Math.max(store.observationSummary.mayor.latest??0,store.observationSummary.council.latest??0))
const label=computed(()=>store.busy?t('status.updating'):failed.value?t('status.failedShort'):latest.value&&(store.liveState==='status.updated'||store.liveState==='status.checked')?t(store.liveState==='status.updated'?'status.updatedAt':'status.checkedAt',{time:observationDateOf(latest.value)}):t(store.liveState))
const observationTitle=computed(()=>latest.value?t('status.latestObservation',{time:fullDateTimeOf(latest.value)}):undefined)
const tone=computed(()=>failed.value?'bg-destructive':(store.liveState==='status.updated'||store.liveState==='status.checked')?'bg-[#8fce9b]':'bg-muted-foreground')
const schedule=computed(()=>store.interval?t('popover.schedule',{interval:intervalText(store.interval)}):t('popover.paused'))
const unlabel=(e:Event)=>(e.target as HTMLElement).querySelector('[role=dialog]')?.removeAttribute('aria-labelledby')
const toggle=()=>store.setIntervalSeconds(store.interval?0:store.resumeInterval)
</script>

<template>
  <Popover>
    <PopoverTrigger as-child>
      <Button v-live-cue="{value:store.dataRevision,kind:'status'}" variant="outline" data-testid="live-status" :title="observationTitle" :data-refresh-state="store.busy?'status.updating':store.liveState" class="h-11 min-w-11 gap-2 rounded-full px-3 text-xs tabular-nums">
        <i class="size-2 shrink-0 rounded-full" :class="tone" aria-hidden="true" />
        <span class="truncate">{{ label }}</span>
        <!-- The only busy cue: space is always reserved, it spins only while busy (and never under reduced motion). -->
        <RefreshCw class="size-3.5 shrink-0 text-muted-foreground" :class="{'atlas-refresh-spin':store.busy}" aria-hidden="true" />
      </Button>
    </PopoverTrigger>
    <!-- Reka hard-wires aria-labelledby to the trigger (the changing status text) and wins over any attr, so drop it and let the fixed aria-label name the dialog. -->
    <PopoverContent :aria-label="t('popover.title')" align="end" :collision-padding="16" class="atlas-status-content w-80 max-w-[calc(100vw-32px)] gap-3 text-sm" @open-auto-focus="unlabel">
      <div class="grid gap-3">
        <p class="font-semibold">{{ schedule }}<small class="ml-2 font-normal text-muted-foreground">{{ store.interval===store.defaultInterval?'':t(store.liveMode?'popover.liveDefaultHint':'popover.defaultHint') }}</small></p>
        <dl class="grid gap-1.5">
          <div class="flex justify-between gap-3"><dt class="text-muted-foreground">{{ t('monitor.mayorDataTime') }}</dt><dd class="min-w-0 text-right tabular-nums">{{ store.mayorLast??t('status.neverUpdated') }}</dd></div>
          <div class="flex justify-between gap-3"><dt class="text-muted-foreground">{{ t('monitor.councilDataTime') }}</dt><dd class="min-w-0 text-right tabular-nums">{{ store.councilLast??t('status.neverUpdated') }}</dd></div>
          <div class="flex justify-between gap-3"><dt class="text-muted-foreground">{{ t('monitor.lastAttempt') }}</dt><dd class="min-w-0 text-right tabular-nums">{{ store.lastAttempt??t('status.neverAttempted') }}</dd></div>
          <div class="flex justify-between gap-3"><dt class="text-muted-foreground">{{ t('popover.next') }}</dt><dd class="tabular-nums"><Countdown /></dd></div>
          <div class="flex justify-between gap-3"><dt class="text-muted-foreground">{{ t('popover.mayor') }}</dt><dd class="text-right tabular-nums"><template v-if="store.mayorOk===null">{{ t('popover.mayorNever') }}</template><I18nT v-else keypath="popover.mayorOk" tag="span"><template #ok><CountUp :value="store.mayorOk" :entrance="false" /></template><template #total>{{ store.counties.length }}</template></I18nT></dd></div>
          <p class="text-xs text-destructive empty:hidden">{{ store.mayorFail }}</p>
          <div class="flex justify-between gap-3"><dt class="text-muted-foreground">{{ t('popover.council') }}</dt><dd class="text-right"><I18nT keypath="council.coverage" tag="span"><template #received><CountUp :value="store.councilReceived" :entrance="false" /></template><template #total>{{ store.districtCount }}</template><template #complete><CountUp :value="store.councilComplete" :entrance="false" /></template></I18nT><span v-if="store.councilFailures" class="block"><I18nT keypath="council.failed" tag="span"><template #n><CountUp :value="store.councilFailures" :entrance="false" /></template></I18nT></span></dd></div>
        </dl>
        <p class="text-xs text-muted-foreground">{{ t('popover.silent') }}</p>
        <RefreshFeedback />
        <div class="flex flex-wrap gap-2">
          <RefreshButton class="flex-1" />
          <Button variant="outline" class="h-11 flex-1" @click="toggle">{{ store.interval?t('monitor.pause'):t('popover.resume') }}</Button>
        </div>
      </div>
    </PopoverContent>
  </Popover>
</template>
