<script setup lang="ts">
import CountUp from '@/components/common/CountUp.vue'
import {onMounted,onUnmounted,ref} from 'vue'
import {Users,ChartNoAxesCombined} from '@lucide/vue'
import {t} from '@/i18n'
import {trafficEnabled,trafficHeartbeat} from '@/services/traffic'
import {createVisibleTicker} from '@/lib/performance'
import type {TrafficMetrics} from '@/domain/traffic'
const metrics=ref<TrafficMetrics>(),stale=ref(false)
let busy=false,lastAttempt=0
async function update(){
 if(!trafficEnabled||document.hidden||busy||Date.now()-lastAttempt<60000)return
 busy=true;lastAttempt=Date.now()
 try{const result=await trafficHeartbeat();if(result){metrics.value=result;stale.value=false}else stale.value=true}
 finally{busy=false}
}
const ticker=createVisibleTicker(()=>{void update()},fn=>setInterval(fn,120000),id=>clearInterval(id))
const visibilityChanged=()=>ticker.setVisible(!document.hidden)
onMounted(()=>{if(!trafficEnabled)return;document.addEventListener('visibilitychange',visibilityChanged);visibilityChanged()})
onUnmounted(()=>{ticker.setVisible(false);document.removeEventListener('visibilitychange',visibilityChanged)})
</script>
<template>
 <section :aria-label="t('traffic.title')" class="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
  <span class="inline-flex items-center gap-1.5"><Users class="size-4" aria-hidden="true"/>{{ t('traffic.online') }} <b class="tabular-nums text-foreground"><CountUp v-if="metrics" :value="metrics.online" :entrance="false" /><span v-else>—</span></b></span>
  <span class="inline-flex items-center gap-1.5"><ChartNoAxesCombined class="size-4" aria-hidden="true"/>{{ t('traffic.visits') }} <b class="tabular-nums text-foreground"><CountUp v-if="metrics" :value="metrics.totalVisits" :entrance="false" /><span v-else>—</span></b></span>
  <small v-if="!trafficEnabled||stale">{{ t(!trafficEnabled?'traffic.unavailable':'traffic.stale') }}</small>
 </section>
</template>
