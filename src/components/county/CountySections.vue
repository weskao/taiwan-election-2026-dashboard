<script setup lang="ts">
import CountUp from '@/components/common/CountUp.vue'
import {computed,useId} from 'vue'
import {Badge} from '@/components/ui/badge'
import CandidateVoteRow from '@/components/charts/CandidateVoteRow.vue'
import {majorityParty,seatCounts,mayorCandidateResult,type Lens} from '@/domain/model'
import {PARTY_COLORS,partyName,partyShort} from '@/domain/parties'
import {t} from '@/i18n'
import {I18nT} from 'vue-i18n'
import {fmt,mayorStatus,pct} from '@/domain/format'
import {useElectionStore} from '@/stores/election'
// One county's 議員 and 縣市長 summaries filtered by the lens. mini = hover preview rows;
// full = pinned card, bottom sheet and detail card (a single-category lens expands its section).
const props=defineProps<{index:number;lens:Lens;mini?:boolean}>()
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
    <div v-if="showMayor" class="grid min-w-0 gap-2">
      <div class="flex flex-wrap items-center justify-between gap-1"><small class="text-xs text-muted-foreground">{{ t('section.mayor') }}</small><small class="text-xs text-muted-foreground">{{ mayorStatus(m[8]) }}</small></div>
      <CandidateVoteRow v-for="(c,j) in candidates" :key="j" v-bind="c" :secondary="j===1" compact />
    </div>
    <div v-if="showCouncil" class="grid gap-1" :class="{'border-t pt-2':showMayor}">
      <div class="flex items-center justify-between gap-2">
        <small class="text-xs text-muted-foreground">{{ t('section.miniCouncil',{n:row[1]}) }}</small>
        <span class="flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs"><i class="size-2 rounded-full" :style="{background:PARTY_COLORS[top]}" aria-hidden="true" />{{ top===4?t('section.noLeader'):t('section.topSeats',{party:partyShort(top),n:current[top]}) }}</span>
      </div>
      <div class="flex h-1.5 overflow-hidden rounded-full bg-track" aria-hidden="true"><i v-for="(n,i) in current" :key="i" :style="{flexGrow:n,background:PARTY_COLORS[i]}" /></div>
      <ul data-testid="mini-shares" class="flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
        <li v-for="i in [0,1,2]" :key="i" class="flex items-center gap-1"><i class="size-2 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" />{{ partyShort(i) }} <b class="tabular-nums">{{ pct(current[i],row[1]) }}</b></li>
      </ul>
    </div>
  </div>

  <div v-else class="grid min-w-0 gap-4">
    <section v-if="showMayor" :aria-labelledby="id+'-m'" data-testid="section-mayor" class="grid gap-2">
      <div class="flex items-center justify-between gap-2">
        <h4 :id="id+'-m'" class="text-sm font-semibold">{{ t('section.mayor') }}</h4>
        <Badge :variant="m[8]?'default':'outline'">{{ mayorStatus(m[8]) }}</Badge>
      </div>
      <CandidateVoteRow v-for="(c,j) in candidates" :key="j" v-bind="c" :secondary="j===1" />
      <dl v-if="expanded" class="grid gap-1 text-sm">
        <div class="flex justify-between border-t pt-2"><dt class="text-muted-foreground">{{ t('col.margin') }}</dt><dd class="font-semibold">{{ t('count.votes',{n:fmt(m[2]-m[6])}) }}</dd></div>
        <div class="flex justify-between border-t pt-2"><dt class="text-muted-foreground">{{ t('section.rateGap') }}</dt><dd class="font-semibold">{{ t('section.points',{n:(m[3]-m[7]).toFixed(2)}) }}</dd></div>
      </dl>
    </section>

    <section v-if="showCouncil" :aria-labelledby="id+'-c'" data-testid="section-council" class="grid gap-2" :class="{'border-t pt-4':showMayor}">
      <div class="flex items-baseline justify-between gap-2">
        <h4 :id="id+'-c'" class="text-sm font-semibold">{{ t('section.council') }}</h4>
        <I18nT keypath="section.seatsLine" tag="small" class="text-xs text-muted-foreground"><template #n><b class="text-foreground"><CountUp :value="row[1]" /></b></template><template #majority><CountUp :value="majority" /></template></I18nT>
      </div>
      <!-- Solid = 官方當選註記；未取得或未註記席次保留在待確認。 -->
      <div v-data-reveal class="relative flex h-3 overflow-hidden rounded-full bg-track" role="img" :aria-label="t('section.aria',{list:projected.slice(0,4).map((n,i)=>t('section.ariaItem',{party:partyName(i),confirmed:confirmed[i],projected:n})).join(t('section.ariaSeparator'))})">
        <template v-for="i in [0,1,2,3]" :key="i">
          <span class="atlas-bar-fill" :style="{width:pct(confirmed[i],row[1]),background:PARTY_COLORS[i]}" />
          <span :style="{width:pct(projected[i]-confirmed[i],row[1]),background:PARTY_COLORS[i]}" class="atlas-bar-fill opacity-45" />
        </template>
        <span v-if="expanded" class="absolute inset-y-0 w-0.5 bg-foreground" :style="{left:pct(majority,row[1])}" :title="t('county.majorityTitle')" />
      </div>
      <ul class="grid gap-x-4 gap-y-1 text-sm" :class="expanded?'':'grid-cols-2'">
        <li v-for="i in [0,1,2,3]" :key="i" class="flex items-center justify-between gap-2">
          <span class="flex min-w-0 items-center gap-1.5"><i class="size-2.5 shrink-0 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" /><span class="min-w-0 break-words">{{ expanded?partyName(i):partyShort(i) }}</span></span>
          <span class="shrink-0 tabular-nums"><b><CountUp :value="confirmed[i]" /></b><small class="text-muted-foreground"> / <CountUp :value="projected[i]" /></small><small v-if="expanded" class="ml-2 text-muted-foreground"><CountUp :value="projected[i]/row[1]*100" :decimals="1" suffix="%" /></small></span>
        </li>
      </ul>
      <small class="text-xs text-muted-foreground">{{ t('section.footer',{n:projected[4],extra:confirmed[4]!==projected[4]?t('section.confirmedOnly',{n:confirmed[4]}):''}) }}</small>
    </section>
  </div>
</template>
