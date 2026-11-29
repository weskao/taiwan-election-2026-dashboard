<script setup lang="ts">
import {computed,ref,useId,watch} from 'vue'
import {ChevronDown} from '@lucide/vue'
import CountUp from '@/components/common/CountUp.vue'
import CouncilCandidateRow from '@/components/council/CouncilCandidateRow.vue'
import {PARTY_COLORS,partyName} from '@/domain/parties'
import {isElected} from '@/domain/councilResults'
import {councilDistricts,councilKey} from '../../../relay/upstreams'
import {useElectionStore} from '@/stores/election'
import {useDisplayStore} from '@/stores/display'
import {t} from '@/i18n'

const props=defineProps<{index:number;seats:number[];confirmed?:number[]}>()
const store=useElectionStore(),display=useDisplayStore()
const id=useId(),open=ref<number|null>(null)
const total=computed(()=>store.data.rows[props.index][1])
const districts=computed(()=>councilDistricts.filter(d=>d.county===props.index))
const results=computed(()=>districts.value.flatMap(d=>{
 const result=store.councilResults[councilKey(d)]
 return result?[{district:d.district,result}]:[]
}))
// Match aggregateCouncil: no ranking-based winners or uncompleted district counts.
const winners=computed(()=>results.value.flatMap(({district,result})=>result.sent===result.total&&result.marked?
 result.people.filter(isElected).map(p=>({district,p})):[]))
// Keep each party's content stable while its leave transition runs.
const members=computed(()=>PARTY_COLORS.map((_,i)=>winners.value.filter(({p})=>p.party===i).sort((a,b)=>a.district-b.district||b.p.votes-a.p.votes||a.p.number-b.p.number)))
const items=computed(()=>props.seats.slice(0,props.confirmed?4:5))
watch(()=>props.index,()=>{open.value=null})
function toggle(i:number){
 open.value=open.value===i?null:i
 if(open.value!==null)void store.ensureCouncilCounty(props.index)
}
</script>

<template>
  <ul data-testid="county-party-seats" class="grid min-w-0 gap-1 text-sm">
    <li v-for="(n,i) in items" :key="i" class="atlas-party-disclosure min-w-0 rounded-lg border border-transparent" :class="{'atlas-party-disclosure-open':open===i}">
      <button :id="id+'-trigger-'+i" type="button" :data-testid="'county-party-toggle-'+i" :aria-expanded="open===i" :aria-controls="id+'-panel-'+i" class="atlas-party-toggle grid min-h-11 w-full min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg px-2 py-2 text-left" @click="toggle(i)">
        <span class="flex min-w-0 items-center gap-1.5"><i class="size-2.5 shrink-0 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" /><span class="min-w-0 break-words">{{ partyName(i) }}</span></span>
        <span class="flex shrink-0 items-center gap-2">
          <span class="text-right tabular-nums leading-snug"><b><CountUp :value="confirmed?.[i]??n" :replay-key="index" /></b><small v-if="confirmed" class="text-muted-foreground"> / <CountUp :value="n" :replay-key="index" /></small><small v-else class="ml-0.5 font-normal text-muted-foreground">{{ t('unit.seat') }}</small><small class="block text-muted-foreground"><CountUp :value="total?n/total*100:0" :decimals="1" suffix="%" :replay-key="index" /></small></span>
          <ChevronDown class="atlas-party-chevron size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </span>
      </button>
      <Transition name="atlas-party-fold" :css="display.effectiveMotion">
        <div v-if="open===i" :id="id+'-panel-'+i" :data-testid="'county-party-panel-'+i" role="region" :aria-labelledby="id+'-trigger-'+i" class="atlas-party-panel">
          <div class="min-h-0 min-w-0 overflow-hidden">
            <div class="mx-2 mb-2 grid min-w-0 gap-1 rounded-md border-t bg-background/40 px-2 pt-2 pb-1">
              <div class="flex flex-wrap items-center justify-between gap-1 text-xs text-muted-foreground">
                <strong class="font-medium text-foreground">{{ t(i===4?'partyDisclosure.pending':'partyDisclosure.winners',{n:members[i].length}) }}</strong>
                <span>{{ t('inspector.coverage',{received:results.length,total:districts.length}) }}</span>
              </div>
              <p v-if="i===4" class="py-2 text-xs leading-relaxed text-muted-foreground">{{ t('partyDisclosure.pendingNote') }}</p>
              <template v-else>
                <CouncilCandidateRow v-for="{district,p} in members[i]" :key="district+'-'+p.number" :candidate="p" :district="district" />
                <p v-if="!members[i].length" role="status" class="py-3 text-xs leading-relaxed text-muted-foreground">{{ t(store.busy?'people.officialLoading':results.length?'partyDisclosure.empty':'inspector.noData') }}</p>
                <p v-if="results.length<districts.length" class="pb-2 text-xs leading-relaxed text-muted-foreground">{{ t('partyDisclosure.partial') }}</p>
              </template>
            </div>
          </div>
        </div>
      </Transition>
    </li>
  </ul>
</template>
