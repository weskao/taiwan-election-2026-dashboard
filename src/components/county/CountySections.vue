<script setup lang="ts">
import {finishRosterLeave} from '@/lib/motion'
import DistrictVoteLeaders from '@/components/council/DistrictVoteLeaders.vue'
import CountUp from '@/components/common/CountUp.vue'
import {computed,useId} from 'vue'
import MayorCountStatus from '@/components/mayor/MayorCountStatus.vue'
import CandidateVoteRow from '@/components/charts/CandidateVoteRow.vue'
import CountyPartySeats from '@/components/council/CountyPartySeats.vue'
import {majorityParty,seatCounts,mayorCandidateResult,type Lens} from '@/domain/model'
import {PARTY_COLORS,partyShort} from '@/domain/parties'
import {t} from '@/i18n'
import {I18nT} from 'vue-i18n'
import {useElectionStore} from '@/stores/election'
// One county's 議員 and 縣市長 summaries filtered by the lens. mini = hover preview rows;
// full = pinned card, bottom sheet and detail card (a single-category lens expands its section).
const props=defineProps<{index:number;lens:Lens;mini?:boolean;preview?:boolean}>()
const store=useElectionStore()
const id=useId()
const row=computed(()=>store.data.rows[props.index])
const confirmed=computed(()=>seatCounts(row.value,2))
const projected=computed(()=>seatCounts(row.value,3))
const current=computed(()=>store.mode===2?confirmed.value:projected.value)
const top=computed(()=>majorityParty(current.value))
const majority=computed(()=>Math.floor(row.value[1]/2)+1)
const m=computed(()=>store.data.mayors[props.index])
const candidates=computed(()=>[{name:m.value[0],party:m.value[1],votes:m.value[2],rate:m.value[3],result:mayorCandidateResult(m.value)},{name:m.value[4],party:m.value[5],votes:m.value[6],rate:m.value[7]}])
const showCouncil=computed(()=>props.lens!=='mayor'),showMayor=computed(()=>props.lens!=='council')
const expanded=computed(()=>!props.mini&&props.lens!=='all')
</script>

<template>
  <div v-if="mini" class="grid gap-2 text-sm">
    <div v-if="showMayor" v-live-cue="{scope:index,value:JSON.stringify(candidates.map(c=>[c.name,c.party])),kind:'roster'}" class="grid min-w-0 gap-2 rounded-md">
      <div class="flex flex-wrap items-center justify-between gap-1"><small class="text-xs text-muted-foreground">{{ t('section.mayor') }}</small><MayorCountStatus :complete="m[8]" :scope="index" /></div>
      <TransitionGroup @leave="finishRosterLeave" name="atlas-live-roster" tag="div" v-live-geometry class="grid min-w-0 gap-2">
        <CandidateVoteRow v-for="(c,j) in candidates" :key="index+'|'+(c.name&&c.name!=='—'?c.name+'|'+c.party:'empty-'+j)" v-bind="c" :secondary="j===1" :live-only="preview" compact />
      </TransitionGroup>
    </div>
    <div v-if="showCouncil" class="grid gap-1" :class="{'border-t pt-2':showMayor}">
      <div class="flex items-center justify-between gap-2">
        <small class="text-xs text-muted-foreground">{{ t('section.miniCouncil',{n:row[1]}) }}</small>
        <span class="flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs"><i class="size-2 rounded-full" :style="{background:PARTY_COLORS[top]}" aria-hidden="true" /><template v-if="top===4">{{ t('section.noLeader') }}</template><I18nT v-else keypath="section.topSeats" tag="span"><template #party>{{ partyShort(top) }}</template><template #n><CountUp :value="current[top]" :identity-key="index+'|'+top" :entrance="false" /></template></I18nT></span>
      </div>
      <div v-live-geometry class="atlas-mini-stack flex h-1.5 overflow-hidden rounded-full bg-track" aria-hidden="true"><i v-for="(n,i) in current" :key="i" :style="{flexGrow:n,background:PARTY_COLORS[i]}" /></div>
      <ul data-testid="mini-shares" class="flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
        <li v-for="i in [0,1,2]" :key="i" class="flex items-center gap-1"><i class="size-2 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" />{{ partyShort(i) }} <b class="tabular-nums"><CountUp v-if="row[1]" :value="current[i]/row[1]*100" :decimals="1" suffix="%" :entrance="false" :identity-key="index" /><span v-else>—</span></b></li>
      </ul>
      <DistrictVoteLeaders :index="index" compact />
    </div>
  </div>

  <div v-else class="grid min-w-0 gap-4">
    <section v-if="showMayor" v-live-cue="{scope:index,value:JSON.stringify(candidates.map(c=>[c.name,c.party])),kind:'roster'}" :aria-labelledby="id+'-m'" data-testid="section-mayor" class="grid gap-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h4 :id="id+'-m'" class="text-sm font-semibold">{{ t('section.mayor') }}</h4>
        <MayorCountStatus :complete="m[8]" :scope="index" />
      </div>
      <TransitionGroup @leave="finishRosterLeave" name="atlas-live-roster" tag="div" v-live-geometry class="grid min-w-0 gap-2">
        <CandidateVoteRow v-for="(c,j) in candidates" :key="index+'|'+(c.name&&c.name!=='—'?c.name+'|'+c.party:'empty-'+j)" v-bind="c" :secondary="j===1" :live-only="preview" />
      </TransitionGroup>
      <dl v-if="expanded" class="grid gap-1 text-sm">
        <div class="flex justify-between border-t pt-2"><dt class="text-muted-foreground">{{ t('col.margin') }}</dt><dd class="font-semibold"><I18nT keypath="count.votes" tag="span"><template #n><CountUp :value="m[2]-m[6]" :identity-key="index" /></template></I18nT></dd></div>
        <div class="flex justify-between border-t pt-2"><dt class="text-muted-foreground">{{ t('section.rateGap') }}</dt><dd class="font-semibold"><I18nT keypath="section.points" tag="span"><template #n><CountUp :value="m[3]-m[7]" :decimals="2" :identity-key="index" /></template></I18nT></dd></div>
      </dl>
    </section>

    <section v-if="showCouncil" :aria-labelledby="id+'-c'" data-testid="section-council" class="grid gap-2" :class="{'border-t pt-4':showMayor}">
      <div class="flex items-baseline justify-between gap-2">
        <h4 :id="id+'-c'" class="text-sm font-semibold">{{ t('section.council') }}</h4>
        <I18nT keypath="section.seatsLine" tag="small" class="text-xs text-muted-foreground"><template #n><b class="text-foreground"><CountUp :value="row[1]" /></b></template><template #majority><CountUp :value="majority" /></template></I18nT>
      </div>
      <DistrictVoteLeaders :index="index" />
      <CountyPartySeats :key="index" :index="index" :seats="projected" :confirmed="confirmed" :show-majority="expanded" :preview="preview" />
      <small class="text-xs text-muted-foreground"><I18nT keypath="section.footer" tag="span"><template #n><CountUp :value="projected[4]" :identity-key="index" :entrance="false" /></template><template #extra><I18nT v-if="confirmed[4]!==projected[4]" keypath="section.confirmedOnly" tag="span"><template #n><CountUp :value="confirmed[4]" :identity-key="index" :entrance="false" /></template></I18nT></template></I18nT></small>
    </section>
  </div>
</template>
