<script setup lang="ts">
import {provideRosterEntrance} from '@/lib/rosterEntrance'
import RefreshButton from '@/components/common/RefreshButton.vue'
import RefreshFeedback from '@/components/common/RefreshFeedback.vue'
import {finishRosterLeave} from '@/lib/motion'
import {I18nT} from 'vue-i18n'
import CountUp from '@/components/common/CountUp.vue'
import {computed,ref,watch,useId,nextTick,onBeforeUnmount} from 'vue'
import {scheduleRenderBatch,renderBatches} from '@/lib/performance'
import {reveal} from '@/lib/reveal'
import {ArrowUpRight,ChevronDown} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import CouncilCandidateRow from '@/components/council/CouncilCandidateRow.vue'
import {PARTY_COLORS,partyName,partyShort} from '@/domain/parties'
import {isElected} from '@/domain/councilResults'
import {councilDistricts,councilKey} from '../../../relay/upstreams'
import {useElectionStore} from '@/stores/election'
import {useDisplayStore} from '@/stores/display'
import {t} from '@/i18n'
import {loadingState} from '@/lib/loadingPolicy'
const props=defineProps<{index:number;seats:number[];preview?:boolean;loadOnMount?:boolean}>()
const store=useElectionStore(),display=useDisplayStore()
const id=useId()
const panel=ref<HTMLElement|null>(null)
const heading=()=>panel.value?.querySelector<HTMLElement>('[data-testid="council-preview-heading"]')??null
const candidate=(i:number)=>panel.value?.querySelectorAll<HTMLElement>('[data-testid="council-candidate-row"]')[i]??null
const selected=ref<number|null>(null),hover=ref<number|null>(null),focused=ref<number|null>(null),expanded=ref(false)
// A mouse press blurs the previously focused tile before click; it must not clear the new hover preview.
const active=computed(()=>hover.value??focused.value??selected.value)
const county=computed(()=>store.counties[props.index])
const districts=computed(()=>councilDistricts.filter(d=>d.county===props.index))
const results=computed(()=>districts.value.flatMap(d=>{
 const result=store.councilResults[councilKey(d)]
 return result?[{district:d.district,result}]:[]
}))
const candidates=computed(()=>results.value.flatMap(({district,result})=>result.people.map(p=>({district,p}))).sort((a,b)=>Number(isElected(b.p))-Number(isElected(a.p))||a.district-b.district||b.p.votes-a.p.votes||a.p.number-b.p.number))
const matches=computed(()=>candidates.value.filter(({p})=>active.value===null?true:active.value===4?p.status==='pending'||p.status==='tie':p.party===active.value))
const visibleLimit=ref(4)
let cancelExpansion:(()=>void)|undefined
const visible=computed(()=>matches.value.slice(0,visibleLimit.value))
const initialRows=computed(()=>visible.value.slice(0,4)),extraRows=computed(()=>visible.value.slice(4))
function collapse(){cancelExpansion?.();expanded.value=false;visibleLimit.value=4}
onBeforeUnmount(()=>cancelExpansion?.())
const title=computed(()=>active.value===null?t('inspector.all'):active.value===4?t('inspector.pending'):partyName(active.value))
const loading=computed(()=>!!store.councilLoading[props.index]||store.busy&&results.value.length<districts.value.length)
const pending=computed(()=>loadingState({hasData:results.value.length>0,pending:loading.value,failed:!!store.councilErrors[props.index]})==='loading')
const errors=computed(()=>store.councilErrors[props.index]??0)
const request=()=>{void store.ensureCouncilCounty(props.index)}
watch(()=>props.index,()=>{selected.value=null;hover.value=null;focused.value=null;collapse()})
watch(active,collapse)
watch([()=>props.index,()=>props.preview],([index,preview],old,onCleanup)=>{
 if(!preview&&!props.loadOnMount&&old?.[0]===undefined)return
 // A brief hover does not trigger network requests; cancelling the timer never cancels shared fetches.
 const timer=setTimeout(()=>{void store.ensureCouncilCounty(index)},preview?250:0)
 onCleanup(()=>clearTimeout(timer))
},{immediate:true})
function inspect(e:PointerEvent,i:number){
 // WebKit can synthesize mouse boundary events when a touch-triggered scroll moves the tiles.
 if(e.pointerType!=='mouse'||!matchMedia('(any-hover: hover) and (any-pointer: fine)').matches)return
 hover.value=i;request()
}
function inspectFocus(i:number){focused.value=i;request()}
function clearFocus(i:number){if(focused.value===i)focused.value=null}
async function select(i:number|null){
 selected.value=i;hover.value=null;focused.value=null;request()
 await nextTick();reveal(candidate(0)??heading(),false)
}
async function toggleExpanded(){
 const previous=visible.value.length
 if(expanded.value)collapse()
 else{
  expanded.value=true
  const remaining=matches.value.slice(previous)
  if(!remaining.length)visibleLimit.value=Infinity
  else{
   let rendered=previous
   cancelExpansion=renderBatches(remaining,12,scheduleRenderBatch,batch=>{
    rendered+=batch.length
    visibleLimit.value=rendered>=previous+remaining.length?Infinity:rendered
   })
  }
 }
 await nextTick()
 // Animated expansion must finish before measuring the new row's final geometry.
 if(!expanded.value||!display.effectiveMotion)reveal(expanded.value?candidate(previous)??heading():heading(),false)
}
provideRosterEntrance()
</script>

<template>
  <section ref="panel" data-testid="council-candidate-preview" class="grid min-w-0 gap-3" :aria-labelledby="id">
    <div class="grid grid-cols-2 gap-2 sm:grid-cols-5" @pointerleave="$event.pointerType==='mouse'&&(hover=null)">
      <button v-for="(n,i) in seats" :key="i" type="button" :data-testid="'council-preview-party-'+i" :aria-pressed="selected===i" :class="{'atlas-inspector-active':active===i}" class="atlas-inspector-tile grid min-w-0 content-start gap-1 rounded-lg border border-transparent bg-secondary/60 p-2.5 text-left" @pointerenter="inspect($event,i)" @focus="($event.currentTarget as Element).matches(':focus-visible')&&inspectFocus(i)" @blur="clearFocus(i)" @click="select(i)">
        <small class="flex items-start gap-1.5 text-xs leading-snug text-muted-foreground"><i class="mt-1 size-2 shrink-0 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" /><span class="min-w-0 break-words">{{ partyShort(i) }}</span></small>
        <strong class="text-xl leading-tight tabular-nums"><CountUp :value="n" :identity-key="index" :entrance="false" /><small class="ml-1 text-xs font-normal text-muted-foreground">{{ t('unit.seat') }}</small></strong>
        <span class="text-xs text-muted-foreground"><CountUp v-if="store.data.rows[index][1]" :value="n/store.data.rows[index][1]*100" :decimals="1" suffix="%" :identity-key="index" :entrance="false" /><span v-else>—</span></span>
      </button>
    </div>
    <div class="min-w-0 rounded-xl border bg-background/60 p-3 sm:p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="min-w-0">
          <h3 v-live-cue="{scope:index+'|'+active,value:visible.map(({district,p})=>district+'|'+p.number).join(','),revision:store.dataRevision,kind:'roster'}" :id="id" data-testid="council-preview-heading" class="atlas-scroll-target font-serif text-lg font-semibold leading-snug">{{ title }}</h3>
          <p class="text-xs leading-relaxed text-muted-foreground"><I18nT keypath="inspector.coverage" tag="span"><template #received><CountUp :value="results.length" :identity-key="index" :entrance="false" /></template><template #total>{{ districts.length }}</template></I18nT></p>
        </div>
        <Button variant="ghost" class="h-11 shrink-0" :aria-pressed="selected===null" @click="select(null)">{{ t('inspector.all') }}</Button>
      </div>
      <p class="mt-2 text-xs leading-relaxed text-muted-foreground">{{ t(active===4?'inspector.pendingNote':'inspector.order') }}</p>
      <div role="status" class="mt-2 text-xs leading-relaxed text-muted-foreground">
        <span v-if="loading">{{ t('people.officialLoading') }}</span>
        <span v-else-if="errors"><I18nT keypath="people.officialFailed" tag="span"><template #n><CountUp :value="errors" :entrance="false" :identity-key="index" /></template></I18nT></span>
      </div>
      <div v-if="pending" v-data-reveal data-testid="candidate-preview-loading" class="atlas-loading-group grid min-w-0" aria-hidden="true">
        <CouncilCandidateRow v-for="n in 2" :key="n" />
      </div>
      <div v-else-if="visible.length" v-data-reveal :key="county+'-'+active" class="atlas-preview-enter min-w-0">
        <TransitionGroup @leave="finishRosterLeave" name="atlas-live-roster" tag="div" v-live-geometry class="grid min-w-0">
          <CouncilCandidateRow v-for="{district,p} in initialRows" :key="district+'-'+p.number" :candidate="p" :district="district" :live-only="preview" />
        </TransitionGroup>
        <div :id="id+'-expanded'" :inert="!expanded" :aria-hidden="!expanded">
          <Transition name="atlas-party-fold" :css="display.effectiveMotion" @after-enter="expanded&&reveal(candidate(4)??heading(),false)">
            <div v-if="extraRows.length" class="atlas-party-panel">
              <div class="min-h-0 min-w-0 overflow-hidden"><CouncilCandidateRow v-for="({district,p},rank) in extraRows" v-live-rank="rank+4" :key="district+'-'+p.number" :candidate="p" :district="district" :live-only="preview" /></div>
            </div>
          </Transition>
        </div>
      </div>
      <div v-else class="grid justify-items-start gap-2 py-4 text-sm text-muted-foreground">
        <p>{{ t(results.length?'inspector.noMatch':'inspector.noData') }}</p>
        <RefreshButton v-if="!results.length" variant="outline" :county="index" :label="t(errors?'inspector.retry':'people.officialLoad')" />
      </div>
      <div class="flex flex-wrap items-center justify-between gap-1 border-t pt-2">
        <Button v-if="matches.length>4" variant="ghost" class="h-11" :aria-expanded="expanded" :aria-controls="id+'-expanded'" @click="toggleExpanded">{{ t(expanded?'inspector.collapse':'inspector.expand') }}<ChevronDown class="size-4" :class="{'rotate-180':expanded}" aria-hidden="true" /></Button>
        <RouterLink :to="{path:'/people',query:{county}}" class="inline-flex min-h-11 items-center gap-1 text-sm text-primary hover:underline">{{ t('inspector.directory') }}<ArrowUpRight class="size-4" aria-hidden="true" /></RouterLink>
        <RefreshButton v-if="errors&&results.length" variant="ghost" :county="index" :label="t('inspector.retry')" />
      </div>
      <RefreshFeedback :county="index" />
    </div>
  </section>
</template>
