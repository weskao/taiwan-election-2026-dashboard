<script setup lang="ts">
import {Settings} from '@lucide/vue'
import {computed} from 'vue'
import AppSelect from '@/components/common/AppSelect.vue'
import {SwitchRoot,SwitchThumb} from 'reka-ui'
import {Button} from '@/components/ui/button'
import {Popover,PopoverContent,PopoverTrigger} from '@/components/ui/popover'
import {t,localePreference,setLocalePreference} from '@/i18n'
import {loadingModes} from '@/lib/loadingPolicy'
import {useDisplayStore} from '@/stores/display'
const settings=useDisplayStore()
const languageOptions=computed(()=>[['system',t('settings.systemLanguage')],['zh-TW',t('settings.languageNames.zh-TW')],['en',t('settings.languageNames.en')]] as const)
const loadingOptions=computed(()=>loadingModes.map(mode=>[mode,t('settings.loadingModes.'+mode)] as const))
const chartOptions=computed(()=>[['chart',t('settings.chartAndLegend')],['legend',t('settings.legendOnly')]] as const)
const directoryOptions=computed(()=>[['auto',t('people.viewAuto')],['list',t('people.viewList')],['table',t('people.viewTable')]] as const)
</script>
<template>
  <Popover>
    <PopoverTrigger as-child>
      <Button variant="outline" size="icon" class="size-11 shrink-0 rounded-full" :aria-label="t('settings.title')" :title="t('settings.title')">
        <Settings class="size-5" aria-hidden="true" />
      </Button>
    </PopoverTrigger>
    <PopoverContent align="end" :collision-padding="12" :aria-label="t('settings.title')" class="atlas-status-content w-80 max-w-[calc(100vw-24px)]">
      <h2 class="mb-3 text-sm font-semibold">{{ t('settings.title') }}</h2>
      <div class="flex min-h-11 items-center justify-between gap-4">
        <div class="min-w-0">
          <p class="text-sm font-medium">{{ t('settings.dataMotion') }}</p>
          <p class="mt-1 text-xs text-muted-foreground">{{ t('settings.dataMotionHint') }}</p>
        </div>
        <SwitchRoot v-model="settings.animateData" :aria-label="t('settings.dataMotion')" class="atlas-motion-switch relative h-11 w-14 shrink-0 rounded-full">
          <span aria-hidden="true" class="pointer-events-none absolute inset-x-0 inset-y-2.5 rounded-full border border-input bg-secondary transition-colors" />
          <SwitchThumb class="pointer-events-none absolute left-1 top-3.5 size-4 rounded-full bg-muted-foreground transition-[transform,background-color]" />
        </SwitchRoot>
      </div>
      <p v-if="settings.reducedMotion" class="mt-3 text-xs text-muted-foreground">{{ t('settings.reducedMotion') }}</p>
      <div class="mt-3 border-t pt-3">
        <div class="grid gap-3"><AppSelect v-model="settings.loadingMode" :caption="t('settings.loadingMode')" :label="t('settings.loadingMode')" :options="loadingOptions" /><p class="text-xs text-muted-foreground">{{ t('settings.loadingHint') }}</p><AppSelect :model-value="localePreference" @update:model-value="setLocalePreference" :caption="t('settings.language')" :label="t('settings.language')" :options="languageOptions" /><AppSelect v-model="settings.directoryView" :caption="t('people.view')" :label="t('people.view')" :options="directoryOptions" /><AppSelect v-model="settings.seatChartView" :caption="t('settings.seatChartView')" :label="t('settings.seatChartView')" :options="chartOptions" /></div>
      </div>
    </PopoverContent>
  </Popover>
</template>
