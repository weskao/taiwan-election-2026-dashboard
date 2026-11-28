<script setup lang="ts">
import CountUp from '@/components/common/CountUp.vue'
import {computed,ref,watch} from 'vue'
import {ChevronDown,ExternalLink} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {PARTY_COLORS} from '@/domain/parties'
import {t} from '@/i18n'
import {useElectionStore} from '@/stores/election'
import {councilDistricts,upstream} from '../../../relay/upstreams'
const props=defineProps<{county:string}>()
const store=useElectionStore()
const index=computed(()=>store.counties.indexOf(props.county))
const districts=computed(()=>councilDistricts.filter(d=>d.county===index.value).map(d=>({key:'council-'+d.county+'-'+d.district,n:d.district})))
const results=computed(()=>districts.value.flatMap(d=>{const result=store.councilResults[d.key];return result?[{...d,result}]:[]}))
const expanded=ref(new Set<string>())
watch(index,()=>{expanded.value=new Set()})
function toggle(key:string,open:boolean){const next=new Set(expanded.value);if(open)next.add(key);else next.delete(key);expanded.value=next}
const all=(open:boolean)=>{expanded.value=new Set(open?results.value.map(d=>d.key):[])}
const elected=(d:typeof results.value[number])=>d.result.people.filter(p=>p.status==='elected'||p.status==='reserved').length
</script>
<template>
  <section class="atlas-section grid min-w-0 gap-3 pt-4">
    <h2 class="font-semibold text-lg">{{ t('people.officialTitle') }}</h2>
    <p class="text-sm text-muted-foreground">{{ t('people.officialHint') }}</p>
    <p v-if="index<0" class="text-sm">{{ t('people.officialChoose') }}</p>
    <p v-else-if="!districts.length" class="text-sm">{{ t('people.officialUnavailable') }}</p>
    <template v-else>
      <div class="flex flex-wrap gap-2">
        <Button variant="outline" class="h-11" :disabled="store.councilLoading[index]" @click="store.loadCouncilCounty(index)">{{ t(store.councilLoading[index]?'people.officialLoading':results.length?'people.officialReload':'people.officialLoad') }}</Button>
        <template v-if="results.length">
          <Button variant="ghost" class="h-11" @click="all(true)">{{ t('people.officialExpand') }}</Button>
          <Button variant="ghost" class="h-11" @click="all(false)">{{ t('people.officialCollapse') }}</Button>
        </template>
      </div>
      <p data-testid="official-results-status" aria-live="polite" class="text-xs text-muted-foreground">
        {{ t('people.officialReady',{n:results.length,total:districts.length}) }}
        <span v-if="store.councilErrors[index]" class="text-destructive">{{ t('people.officialFailed',{n:store.councilErrors[index]}) }}</span>
      </p>
      <p class="text-xs text-muted-foreground">{{ t('people.officialNoMark') }}</p>
      <details v-for="d in results" :key="d.key" :data-testid="'official-district-'+d.key.slice(8)" :open="expanded.has(d.key)" class="atlas-official-district min-w-0 border-t" @toggle="toggle(d.key,($event.target as HTMLDetailsElement).open)">
        <summary :aria-label="t('people.officialDistrict',{n:d.n})" class="flex min-h-14 list-none flex-wrap items-center gap-x-3 gap-y-1 py-2">
          <ChevronDown class="atlas-disclosure-icon size-4 shrink-0 text-primary" aria-hidden="true" />
          <strong>{{ t('people.officialDistrict',{n:d.n}) }}</strong>
          <small class="text-muted-foreground">{{ t('people.officialSeats',{n:d.result.seats}) }}</small>
          <small class="ml-auto text-muted-foreground">{{ t('people.officialMarked',{n:elected(d)}) }}</small>
        </summary>
        <div v-if="expanded.has(d.key)" class="grid min-w-0 gap-3 pb-4">
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>{{ t('people.officialStations',{sent:d.result.sent,total:d.result.total}) }}</span>
            <a :href="upstream(d.key)??undefined" target="_blank" rel="noopener" class="inline-flex min-h-11 items-center gap-1 text-primary hover:underline">{{ t('people.officialSource') }}<ExternalLink class="size-3" aria-hidden="true" /></a>
          </div>
          <div v-for="p in d.result.people" :key="p.number" class="grid min-w-0 gap-1.5 border-t pt-2">
            <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
              <div class="min-w-0 break-words"><strong>{{ p.name }}</strong> <small :style="{color:PARTY_COLORS[p.party]}">{{ p.partyLabel }}</small></div>
              <b class="shrink-0 tabular-nums"><CountUp :value="p.rate" suffix="%" /></b>
            </div>
            <div class="atlas-vote-track" aria-hidden="true"><span :style="{width:p.rate+'%',background:PARTY_COLORS[p.party]}"/></div>
            <div class="flex flex-wrap justify-between gap-2 text-xs"><span class="text-muted-foreground"><CountUp :value="p.votes" /> {{ t('unit.vote') }}</span><span :class="p.status==='elected'||p.status==='reserved'?'text-primary font-semibold':'text-muted-foreground'">{{ t('people.officialStatus.'+p.status) }}</span></div>
          </div>
        </div>
      </details>
    </template>
    <a href="https://vote.cec.gov.tw/2026-local/zh-TW/indexP.html?cr=0" target="_blank" rel="noopener" class="inline-flex min-h-11 items-center gap-1 text-sm text-primary hover:underline">{{ t('people.officialSource') }}<ExternalLink class="size-3.5" aria-hidden="true" /></a>
  </section>
</template>
