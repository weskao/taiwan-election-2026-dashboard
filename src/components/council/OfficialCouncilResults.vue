<script setup lang="ts">
import {provideRosterEntrance} from '@/lib/rosterEntrance'
import RefreshButton from '@/components/common/RefreshButton.vue'
import RefreshFeedback from '@/components/common/RefreshFeedback.vue'
import {I18nT} from 'vue-i18n'
import CountUp from '@/components/common/CountUp.vue'
import CouncilCandidateRow from '@/components/council/CouncilCandidateRow.vue'
import {computed,ref,watch,nextTick,onBeforeUnmount,useId} from 'vue'
import {useDisplayStore} from '@/stores/display'
import {scheduleRenderBatch,renderBatches} from '@/lib/performance'
import {reveal} from '@/lib/reveal'
import {ChevronDown,ExternalLink} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {t} from '@/i18n'
import {loadingState} from '@/lib/loadingPolicy'
import {useElectionStore} from '@/stores/election'
import {councilDistricts,councilKey,upstream,councilSource} from '../../../relay/upstreams'
const props=defineProps<{county:string}>()
const store=useElectionStore(),display=useDisplayStore()
const id=useId()
const index=computed(()=>store.counties.indexOf(props.county))
const districts=computed(()=>councilDistricts.filter(d=>d.county===index.value).map(d=>({key:councilKey(d),n:d.district})))
const results=computed(()=>districts.value.flatMap(d=>{const result=store.councilResults[d.key];return result?[{...d,result}]:[]}))
const pending=computed(()=>loadingState({hasData:results.value.length>0,pending:store.busy||!!store.councilLoading[index.value],failed:!!store.councilErrors[index.value]})==='loading')
const expanded=ref(new Set<string>())
let cancelExpansion:(()=>void)|undefined
watch(index,()=>{cancelExpansion?.();expanded.value=new Set()})
onBeforeUnmount(()=>cancelExpansion?.())
function toggle(key:string,open:boolean){if(expanded.value.has(key)===open)return;const next=new Set(expanded.value);if(open)next.add(key);else next.delete(key);expanded.value=next}
const section=ref<HTMLElement|null>(null)
async function all(open:boolean){
 cancelExpansion?.()
 if(!open){expanded.value=new Set();return}
 const missing=results.value.map(d=>d.key).filter(key=>!expanded.value.has(key))
 cancelExpansion=renderBatches(missing,4,scheduleRenderBatch,batch=>{expanded.value=new Set([...expanded.value,...batch])})
 await nextTick();reveal(section.value?.querySelector<HTMLElement>('[data-testid="council-candidate-row"]')??null,false)
}
async function openDistrict(key:string,event:MouseEvent){
 cancelExpansion?.()
 const trigger=event.currentTarget as HTMLElement
 const details=trigger.closest('[data-testid^="official-district-"]')
 const open=!expanded.value.has(key)
 toggle(key,open)
 if(open){await nextTick();reveal(details?.querySelector<HTMLElement>('[data-testid="council-candidate-row"]')??null,false)}
}
const elected=(d:typeof results.value[number])=>d.result.people.filter(p=>p.status==='elected'||p.status==='reserved').length
provideRosterEntrance()
</script>
<template>
  <section ref="section" class="atlas-section grid min-w-0 gap-3 pt-4">
    <h2 class="font-semibold text-lg">{{ t('people.officialTitle') }}</h2>
    <p class="text-sm text-muted-foreground">{{ t('people.officialHint') }}</p>
    <p v-if="index<0" class="text-sm">{{ t('people.officialChoose') }}</p>
    <p v-else-if="!districts.length" class="text-sm">{{ t('people.officialUnavailable') }}</p>
    <template v-else>
      <div class="flex flex-wrap gap-2">
        <RefreshButton variant="outline" :county="index" :label="t(results.length?'people.officialReload':'people.officialLoad')" />
        <template v-if="results.length">
          <Button variant="ghost" class="h-11" @click="all(true)">{{ t('people.officialExpand') }}</Button>
          <Button variant="ghost" class="h-11" @click="all(false)">{{ t('people.officialCollapse') }}</Button>
        </template>
      </div>
      <RefreshFeedback :county="index" />
      <p data-testid="official-results-status" aria-live="polite" class="text-xs text-muted-foreground">
        <I18nT keypath="people.officialReady" tag="span"><template #n><CountUp :value="results.length" :identity-key="index" :entrance="false" /></template><template #total>{{ districts.length }}</template></I18nT>
        <span v-if="store.councilErrors[index]" class="text-destructive"><I18nT keypath="people.officialFailed" tag="span"><template #n><CountUp :value="store.councilErrors[index]" :identity-key="index" :entrance="false" /></template></I18nT></span>
      </p>
      <div v-if="pending" v-data-reveal class="atlas-loading-group" :aria-busy="true"><p role="status" class="text-xs text-muted-foreground">{{ t('people.officialLoading') }}</p><CouncilCandidateRow v-for="n in 2" :key="n" /></div>
      <div v-for="d in results" :key="d.key" :data-testid="'official-district-'+d.key.slice(8)" class="atlas-official-district min-w-0 border-t">
        <button v-live-cue="{scope:d.key,value:d.result.people.map(p=>p.number).join(','),revision:store.dataRevision,kind:'roster'}" type="button" :id="id+'-trigger-'+d.key" :aria-expanded="expanded.has(d.key)" :aria-controls="id+'-panel-'+d.key" @click="openDistrict(d.key,$event)" :aria-label="t('people.officialDistrict',{n:d.n})" class="flex min-h-14 w-full flex-wrap items-center gap-x-3 gap-y-1 py-2 text-left">
          <ChevronDown class="atlas-disclosure-icon size-4 shrink-0 text-primary" aria-hidden="true" />
          <strong>{{ t('people.officialDistrict',{n:d.n}) }}</strong>
          <small class="text-muted-foreground">{{ t('people.officialSeats',{n:d.result.seats}) }}</small>
          <small class="ml-auto text-muted-foreground"><I18nT keypath="people.officialMarked" tag="span"><template #n><CountUp :value="elected(d)" :entrance="false" /></template></I18nT></small>
        </button>
        <div :id="id+'-panel-'+d.key" data-district-panel role="region" :aria-labelledby="id+'-trigger-'+d.key" :inert="!expanded.has(d.key)" :aria-hidden="!expanded.has(d.key)">
          <Transition name="atlas-party-fold" :css="display.effectiveMotion">
            <div v-if="expanded.has(d.key)" class="atlas-party-panel">
              <div class="min-h-0 min-w-0 overflow-hidden">
                <div class="grid min-w-0 gap-3 pb-4">
                  <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span><I18nT keypath="people.officialStations" tag="span"><template #sent><CountUp :value="d.result.sent" :entrance="false" /></template><template #total>{{ d.result.total }}</template></I18nT></span>
                    <a :href="upstream(d.key)??undefined" target="_blank" rel="noopener" class="inline-flex min-h-11 items-center gap-1 text-primary hover:underline">{{ t('people.officialSource') }}<ExternalLink class="size-3" aria-hidden="true" /></a>
                  </div>
                  <CouncilCandidateRow v-for="(p,rank) in d.result.people" v-live-rank="rank" :key="p.number" :candidate="p" />
                </div>
              </div>
            </div>
          </Transition>
        </div>
      </div>
    </template>
    <a :href="councilSource" target="_blank" rel="noopener" class="inline-flex min-h-11 items-center gap-1 text-sm text-primary hover:underline">{{ t('people.officialSource') }}<ExternalLink class="size-3.5" aria-hidden="true" /></a>
  </section>
</template>
