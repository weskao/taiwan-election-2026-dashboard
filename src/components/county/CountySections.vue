<script setup lang="ts">
import {computed,useId} from 'vue'
import {Badge} from '@/components/ui/badge'
import {majorityParty,seatCounts,type Lens} from '@/domain/model'
import {PARTY_COLORS,PARTY_NAMES,SHORT_LABELS} from '@/domain/parties'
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
const candidates=computed(()=>[{name:m.value[0],party:m.value[1],votes:m.value[2],rate:m.value[3]},{name:m.value[4],party:m.value[5],votes:m.value[6],rate:m.value[7]}])
const showCouncil=computed(()=>props.lens!=='mayor'),showMayor=computed(()=>props.lens!=='council')
const expanded=computed(()=>!props.mini&&props.lens!=='all')
</script>

<template>
  <div v-if="mini" class="grid gap-2 text-sm">
    <div v-if="showCouncil" class="grid gap-1">
      <div class="flex items-center justify-between gap-2">
        <small class="text-xs text-muted-foreground">議員 · {{ row[1] }} 席</small>
        <span class="flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs"><i class="size-2 rounded-full" :style="{background:PARTY_COLORS[top]}" aria-hidden="true" />{{ top===4?'無單一最大黨':SHORT_LABELS[top]+' '+current[top]+' 席' }}</span>
      </div>
      <div class="flex h-1.5 overflow-hidden rounded-full bg-track" aria-hidden="true"><i v-for="(n,i) in current" :key="i" :style="{flexGrow:n,background:PARTY_COLORS[i]}" /></div>
    </div>
    <div v-if="showMayor" class="flex items-baseline justify-between gap-2" :class="{'border-t pt-2':showCouncil}">
      <small class="shrink-0 text-xs text-muted-foreground">縣市長</small>
      <span class="min-w-0 truncate"><b :style="{color:PARTY_COLORS[m[1]]}">{{ m[0] }}</b> <small class="text-xs text-muted-foreground">{{ SHORT_LABELS[m[1]] }}</small></span>
      <b class="shrink-0 tabular-nums">{{ m[3] }}%</b>
    </div>
  </div>

  <div v-else class="grid gap-4 tabular-nums">
    <section v-if="showCouncil" :aria-labelledby="id+'-c'" data-testid="section-council" class="grid gap-2">
      <div class="flex items-baseline justify-between gap-2">
        <h4 :id="id+'-c'" class="text-sm font-semibold">議員</h4>
        <small class="text-xs text-muted-foreground">應選 <b class="text-foreground">{{ row[1] }}</b> 席 · 過半 {{ majority }}</small>
      </div>
      <!-- Solid = 來源標記當選, faded = 暫居當選／領先, track = 待確認. -->
      <div class="relative flex h-3 overflow-hidden rounded-full bg-track" role="img" :aria-label="'議員席次：'+projected.slice(0,4).map((n,i)=>PARTY_NAMES[i]+' 確認 '+confirmed[i]+' 含領先 '+n).join('、')">
        <template v-for="i in [0,1,2,3]" :key="i">
          <span :style="{width:pct(confirmed[i],row[1]),background:PARTY_COLORS[i]}" />
          <span :style="{width:pct(projected[i]-confirmed[i],row[1]),background:PARTY_COLORS[i]}" class="opacity-45" />
        </template>
        <span v-if="expanded" class="absolute inset-y-0 w-0.5 bg-foreground" :style="{left:pct(majority,row[1])}" title="過半門檻" />
      </div>
      <ul class="grid gap-x-4 gap-y-1 text-sm" :class="expanded?'':'grid-cols-2'">
        <li v-for="i in [0,1,2,3]" :key="i" class="flex items-center justify-between gap-2">
          <span class="flex min-w-0 items-center gap-1.5"><i class="size-2.5 shrink-0 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" /><span class="truncate">{{ expanded?PARTY_NAMES[i]:SHORT_LABELS[i] }}</span></span>
          <span class="shrink-0"><b>{{ confirmed[i] }}</b><small class="text-muted-foreground"> / {{ projected[i] }}</small><small v-if="expanded" class="ml-2 text-muted-foreground">{{ pct(projected[i],row[1]) }}</small></span>
        </li>
      </ul>
      <small class="text-xs text-muted-foreground">確認 / 含領先 · 待確認 {{ projected[4] }} 席<template v-if="confirmed[4]!==projected[4]">（僅確認口徑 {{ confirmed[4] }} 席）</template> · 快照</small>
    </section>

    <section v-if="showMayor" :aria-labelledby="id+'-m'" data-testid="section-mayor" class="grid gap-2" :class="{'border-t pt-4':showCouncil}">
      <div class="flex items-center justify-between gap-2">
        <h4 :id="id+'-m'" class="text-sm font-semibold">縣市長</h4>
        <Badge :variant="m[8]?'default':'outline'">{{ mayorStatus(m[8]) }}</Badge>
      </div>
      <div v-for="(c,j) in candidates" :key="j" class="grid gap-1">
        <div class="flex justify-between gap-2 text-sm"><b class="truncate">{{ c.name }} <small class="font-normal text-muted-foreground">{{ PARTY_NAMES[c.party] }}</small></b><b>{{ c.rate }}%</b></div>
        <div class="h-1.5 overflow-hidden rounded-full bg-track"><span class="block h-full rounded-full" :style="{width:Math.min(100,c.rate)+'%',background:PARTY_COLORS[c.party]}" /></div>
        <small class="text-xs text-muted-foreground">{{ fmt(c.votes) }} 票</small>
      </div>
      <dl v-if="expanded" class="grid gap-1 text-sm">
        <div class="flex justify-between border-t pt-2"><dt class="text-muted-foreground">票差</dt><dd class="font-semibold">{{ fmt(m[2]-m[6]) }} 票</dd></div>
        <div class="flex justify-between border-t pt-2"><dt class="text-muted-foreground">得票率差</dt><dd class="font-semibold">{{ (m[3]-m[7]).toFixed(2) }} 個百分點</dd></div>
      </dl>
    </section>
  </div>
</template>
