<script setup lang="ts">
import {computed} from 'vue'
import {CheckCircle2,AlertCircle,RefreshCw,Info} from '@lucide/vue'
import {useElectionStore} from '@/stores/election'
import {t} from '@/i18n'
const props=defineProps<{county?:number;announcement?:boolean}>()
const store=useElectionStore()
const feedback=computed(()=>props.county===undefined||store.manualScope===props.county?store.manualFeedback:null)
const summary=computed(()=>{
 const f=feedback.value
 if(!f||f.state==='checking')return ''
 return [f.mayors?t('refresh.mayors',{n:f.mayors}):'',f.districts?t('refresh.districts',{n:f.districts}):'',f.counties?t('refresh.counties',{n:f.counties}):'',f.history?t('refresh.history'):''].filter(Boolean).join(t('refresh.separator'))
})
</script>
<template>
 <div v-if="announcement" class="sr-only" role="status" aria-live="polite" aria-atomic="true">{{ feedback?t('refresh.'+feedback.state):'' }} {{ summary }}</div>
 <div v-else-if="feedback" data-testid="refresh-feedback" :data-refresh-state="feedback.state" v-live-cue="{value:feedback.state+'|'+summary,kind:'status'}" class="atlas-refresh-feedback min-w-0 rounded-lg border p-2.5 text-xs">
  <div class="flex items-start gap-2">
   <component :is="feedback.state==='checking'?RefreshCw:feedback.state==='failed'||feedback.state==='partial'?AlertCircle:feedback.state==='unchanged'?Info:CheckCircle2" class="size-4 shrink-0" :class="{'atlas-refresh-spin':feedback.state==='checking'}" aria-hidden="true" />
   <div class="min-w-0 grid gap-1"><strong class="text-sm">{{ t('refresh.'+feedback.state) }}</strong><span v-if="summary" class="break-words text-muted-foreground">{{ summary }}</span></div>
  </div>
  <div v-if="feedback.state==='checking'" class="atlas-refresh-progress mt-2 h-1 overflow-hidden rounded-full bg-track" aria-hidden="true"><i /></div>
 </div>
</template>
