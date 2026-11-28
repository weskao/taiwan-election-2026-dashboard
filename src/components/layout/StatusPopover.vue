<script setup lang="ts">
import {computed} from 'vue'
import {RefreshCw} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {Popover,PopoverContent,PopoverTrigger} from '@/components/ui/popover'
import Countdown from '@/components/common/Countdown.vue'
import {hhmm,intervalText} from '@/domain/format'
import {useElectionStore} from '@/stores/election'
const store=useElectionStore()
const failed=computed(()=>store.liveState.includes('失敗'))
const label=computed(()=>failed.value?'更新失敗':store.liveState==='已更新'&&store.mayorLastAt?'已更新 '+hhmm(store.mayorLastAt):store.liveState)
const tone=computed(()=>failed.value?'bg-destructive':store.liveState==='已更新'?'bg-[#8fce9b]':'bg-muted-foreground')
const schedule=computed(()=>store.interval?'每 '+intervalText(store.interval)+'自動更新':'已暫停自動更新')
const unlabel=(e:Event)=>(e.target as HTMLElement).querySelector('[role=dialog]')?.removeAttribute('aria-labelledby')
const toggle=()=>store.setIntervalSeconds(store.interval?0:store.resumeInterval)
</script>

<template>
  <Popover>
    <PopoverTrigger as-child>
      <Button variant="outline" data-testid="live-status" class="h-11 min-w-11 gap-2 rounded-full px-3 text-xs tabular-nums">
        <i class="size-2 shrink-0 rounded-full" :class="tone" aria-hidden="true" />
        <span class="truncate">{{ label }}</span>
        <!-- The only busy cue: space is always reserved, it spins only while busy (and never under reduced motion). -->
        <RefreshCw class="size-3.5 shrink-0 text-muted-foreground" :class="{'motion-safe:animate-spin':store.busy}" aria-hidden="true" />
      </Button>
    </PopoverTrigger>
    <!-- Reka hard-wires aria-labelledby to the trigger (the changing status text) and wins over any attr, so drop it and let the fixed aria-label name the dialog. -->
    <PopoverContent aria-label="更新資訊" align="end" :collision-padding="16" class="w-80 max-w-[calc(100vw-32px)] gap-3 text-sm tabular-nums" @open-auto-focus="unlabel">
      <div class="grid gap-3">
        <p class="font-semibold">{{ schedule }}<small class="ml-2 font-normal text-muted-foreground">{{ store.interval===60?'':'預設每 1 分鐘' }}</small></p>
        <dl class="grid gap-1.5">
          <div class="flex justify-between gap-3"><dt class="text-muted-foreground">最後成功更新</dt><dd>{{ store.mayorLast }}</dd></div>
          <div class="flex justify-between gap-3"><dt class="text-muted-foreground">下次更新</dt><dd><Countdown /></dd></div>
          <div class="flex justify-between gap-3"><dt class="text-muted-foreground">縣市長（中選會）</dt><dd>{{ store.mayorOk===null?'尚未更新':store.mayorOk+'/'+store.counties.length+' 縣市成功' }}</dd></div>
          <p class="text-xs text-destructive empty:hidden">{{ store.mayorFail }}</p>
          <div class="flex justify-between gap-3"><dt class="text-muted-foreground">議員</dt><dd class="text-right">即時資料暫停，顯示內建快照</dd></div>
        </dl>
        <p class="text-xs text-muted-foreground">背景靜默更新，數字自動調整，不影響瀏覽</p>
        <div class="flex gap-2">
          <Button class="h-11 flex-1" @click="store.refresh">立即更新</Button>
          <Button variant="outline" class="h-11 flex-1" @click="toggle">{{ store.interval?'暫停':'繼續' }}</Button>
        </div>
      </div>
    </PopoverContent>
  </Popover>
</template>
