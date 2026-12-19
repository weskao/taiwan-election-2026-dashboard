<script setup lang="ts">
import {provideRosterEntrance} from '@/lib/rosterEntrance'
import {I18nT} from 'vue-i18n'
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
import {loadingState} from '@/lib/loadingPolicy'
import {pct} from '@/domain/format'

const props=defineProps<{index:number;seats:number[];confirmed?:number[];showMajority?:boolean;preview?:boolean}>()
const store=useElectionStore(),display=useDisplayStore()
const id=useId(),open=ref<number|null>(null),hover=ref<number|null>(null)
const active=computed(()=>hover.value??open.value)
const plot=ref<HTMLDivElement|null>(null),entered=ref(false)
const markEntered=()=>{entered.value=true}
const total=computed(()=>store.data.rows[props.index][1])
const districts=computed(()=>councilDistricts.filter(d=>d.county===props.index))
const results=computed(()=>districts.value.flatMap(d=>{
 const result=store.councilResults[councilKey(d)]
 return result?[{district:d.district,result}]:[]
}))
// Match aggregateCouncil: no ranking-based winners or uncompleted district counts.
const pending=computed(()=>loadingState({hasData:results.value.length>0,pending:store.busy||!!store.councilLoading[props.index],failed:!!store.councilErrors[props.index]})==='loading')
const winners=computed(()=>results.value.flatMap(({district,result})=>result.sent===result.total&&result.marked?
 result.people.filter(isElected).map(p=>({district,p})):[]))
// Keep each party's content stable while its leave transition runs.
const members=computed(()=>PARTY_COLORS.map((_,i)=>winners.value.filter(({p})=>p.party===i).sort((a,b)=>a.district-b.district||b.p.votes-a.p.votes||a.p.number-b.p.number)))
const items=computed(()=>props.seats)
const majority=computed(()=>Math.floor(total.value/2)+1)
// Keep segment geometry exact; pending is always a single neutral segment.
const width=(n:number,d:number)=>d?100*n/d+'%':'0%'
const confirmedPart=(i:number,n:number)=>i===4?n:Math.min(n,props.confirmed?.[i]??n)
const previewNames=computed(()=>active.value===null?'':members.value[active.value].slice(0,2).map(({p})=>p.name).join('、'))
watch(()=>props.index,()=>{open.value=null;hover.value=null})
function previewParty(e:PointerEvent,i:number|null){if(e.pointerType==='mouse')hover.value=i}
function focus(e:FocusEvent,i:number){if((e.currentTarget as Element).matches(':focus-visible'))hover.value=i}
function toggle(i:number){
 hover.value=null
 open.value=open.value===i?null:i
 if(open.value!==null)void store.ensureCouncilCounty(props.index)
}
provideRosterEntrance()
</script>

<template>
  <div class="grid min-w-0 gap-1">
  <div ref="plot" v-data-reveal="markEntered" v-live-geometry data-testid="county-seat-bar" :data-entered="entered" role="group" :aria-label="t('partyDisclosure.barLabel')" class="atlas-county-seat-bar atlas-stacked-reveal relative flex min-w-0 items-stretch">
    <template v-for="(n,i) in seats" :key="i">
      <button type="button" :tabindex="n>0?0:-1" :aria-hidden="n===0?true:undefined" :disabled="n===0" :data-testid="'county-seat-segment-'+i" :aria-label="t('columns.aria',{party:partyName(i),n,pct:pct(n,total)})" :aria-pressed="open===i" :aria-expanded="open===i" :aria-controls="id+'-panel-'+i" :data-active="active===i" :style="{width:width(n,total),'--party-color':PARTY_COLORS[i]}" class="atlas-county-seat-segment relative flex min-w-0 shrink-0 items-center" @pointerenter="n>0&&previewParty($event,i)" @pointerleave="previewParty($event,null)" @focus="focus($event,i)" @blur="hover=null" @click="toggle(i)">
        <span class="atlas-county-seat-fill flex w-full overflow-hidden" aria-hidden="true">
          <span :style="{width:width(confirmedPart(i,n),n),background:PARTY_COLORS[i]}" />
          <span :style="{width:width(n-confirmedPart(i,n),n),background:PARTY_COLORS[i]}" class="opacity-45" />
        </span>
      </button>
    </template>
    <span v-if="showMajority" class="atlas-county-majority pointer-events-none absolute" :style="{left:width(majority,total)}" :title="t('county.majorityTitle')" aria-hidden="true" />
  </div>
  <div data-testid="county-seat-preview" class="atlas-county-seat-preview min-w-0" aria-live="off">
    <div class="flex min-w-0 items-center justify-between gap-2 text-xs">
      <span class="flex min-w-0 items-center gap-1.5 font-medium"><i v-if="active!==null" class="size-2 shrink-0 rounded-full" :style="{background:PARTY_COLORS[active]}" aria-hidden="true"/><span class="min-w-0 break-words">{{ active===null?t('partyDisclosure.barHint'):partyName(active) }}</span></span>
      <b class="shrink-0 tabular-nums text-foreground"><I18nT v-if="active===null" keypath="columns.total" tag="span"><template #n><CountUp :value="total" :ready="entered" :entrance="!preview" /></template></I18nT><template v-else><CountUp :value="seats[active]" :identity-key="index+'|'+active" :entrance="false" /> {{ t('unit.seat') }} · <CountUp v-if="total" :value="seats[active]/total*100" :decimals="1" suffix="%" :identity-key="index+'|'+active" :entrance="false" /><span v-else>—</span></template></b>
    </div>
    <p class="mt-1 truncate text-xs text-muted-foreground" :title="previewNames||undefined"><template v-if="active===null">{{ t('partyDisclosure.barDetail') }}</template><template v-else-if="active===4">{{ t('partyDisclosure.pending') }}</template><I18nT v-else-if="previewNames" keypath="partyDisclosure.previewNames" tag="span"><template #names>{{ previewNames }}</template><template #n><CountUp :value="members[active].length" :identity-key="active" :entrance="false" /></template></I18nT><template v-else>{{ t('partyDisclosure.empty') }}</template></p>
  </div>
  <ul data-testid="county-party-seats" class="atlas-party-list grid min-w-0 text-sm">
    <li v-for="(n,i) in items" :key="i" class="atlas-party-disclosure min-w-0" :class="{'atlas-party-disclosure-open':open===i}" :style="{'--party-color':PARTY_COLORS[i]}">
      <button :id="id+'-trigger-'+i" type="button" :data-testid="'county-party-toggle-'+i" :aria-expanded="open===i" :aria-controls="id+'-panel-'+i" class="atlas-party-toggle grid min-h-11 w-full min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-2 py-2 text-left" :data-active="active===i" @pointerenter="n>0&&previewParty($event,i)" @pointerleave="previewParty($event,null)" @focus="focus($event,i)" @blur="hover=null" @click="toggle(i)">
        <span class="flex min-w-0 items-center gap-1.5"><i class="size-2.5 shrink-0 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" /><span class="min-w-0 break-words">{{ partyName(i) }}</span></span>
        <span class="flex shrink-0 items-center gap-2">
          <span class="text-right tabular-nums leading-snug"><b><CountUp :value="confirmed?.[i]??n" :replay-key="index" :ready="entered" :entrance="!preview" /></b><small v-if="confirmed&&confirmed[i]!==n" class="text-muted-foreground"> / <CountUp :value="n" :replay-key="index" :ready="entered" :entrance="!preview" /></small><small v-else class="ml-0.5 font-normal text-muted-foreground">{{ t('unit.seat') }}</small><small class="block text-muted-foreground"><CountUp :value="total?n/total*100:0" :decimals="1" suffix="%" :replay-key="index" :ready="entered" :entrance="!preview" /></small></span>
          <span class="atlas-party-chevron-wrap"><ChevronDown class="atlas-party-chevron size-4 shrink-0 text-muted-foreground" aria-hidden="true" /></span>
        </span>
      </button>
      <Transition name="atlas-party-fold" :css="display.effectiveMotion">
        <div v-if="open===i" :id="id+'-panel-'+i" :data-testid="'county-party-panel-'+i" role="region" :aria-labelledby="id+'-trigger-'+i" class="atlas-party-panel">
          <div class="min-h-0 min-w-0 overflow-hidden">
            <div v-live-cue="{scope:index+'|'+i,value:members[i].map(({district,p})=>district+'|'+p.number).join(','),revision:store.dataRevision,kind:'roster'}" class="atlas-party-names mx-2 mb-3 grid min-w-0 gap-1 pl-3 pr-1 pt-2 pb-1">
              <div class="flex flex-wrap items-center justify-between gap-1 text-xs text-muted-foreground">
                <strong class="font-medium text-foreground"><template v-if="i===4">{{ t('partyDisclosure.pending') }}</template><I18nT v-else keypath="partyDisclosure.winners" tag="span"><template #n><CountUp :value="members[i].length" :entrance="false" /></template></I18nT></strong>
                <span><I18nT keypath="inspector.coverage" tag="span"><template #received><CountUp :value="results.length" :entrance="false" /></template><template #total>{{ districts.length }}</template></I18nT></span>
              </div>
              <p v-if="i===4" class="py-2 text-xs leading-relaxed text-muted-foreground">{{ t('partyDisclosure.pendingNote') }}</p>
              <template v-else>
                <CouncilCandidateRow v-for="({district,p},rank) in members[i]" v-live-rank="rank" :key="district+'-'+p.number" :candidate="p" :district="district" :live-only="preview" />
                <div v-if="pending" v-data-reveal class="atlas-loading-group" :aria-busy="true"><p role="status" class="text-xs text-muted-foreground">{{ t('people.officialLoading') }}</p><CouncilCandidateRow v-for="n in 2" :key="n" compact /></div>
                <p v-else-if="!members[i].length" role="status" class="py-3 text-xs leading-relaxed text-muted-foreground">{{ t(results.length?'partyDisclosure.empty':'inspector.noData') }}</p>
                <p v-if="results.length<districts.length" class="pb-2 text-xs leading-relaxed text-muted-foreground">{{ t('partyDisclosure.partial') }}</p>
              </template>
            </div>
          </div>
        </div>
      </Transition>
    </li>
  </ul>
  </div>
</template>
