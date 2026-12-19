<script setup lang="ts">
import VoteGap from '@/components/common/VoteGap.vue'
import {finishRosterLeave} from '@/lib/motion'
import {computed,ref,watch} from 'vue'
import {useElectionStore} from '@/stores/election'
import {councilDistricts,councilKey} from '../../../relay/upstreams'
import {districtVoteLeaders} from '@/domain/councilResults'
import {t} from '@/i18n'
import {loadingState} from '@/lib/loadingPolicy'
import AppSelect from '@/components/common/AppSelect.vue'
import CouncilCandidateRow from './CouncilCandidateRow.vue'
const props=defineProps<{index:number;compact?:boolean}>()
const store=useElectionStore()
const districts=computed(()=>councilDistricts.filter(d=>d.county===props.index).flatMap(d=>{
 const result=store.councilResults[councilKey(d)]
 return result?[{district:d.district,result}]:[]
}))
const pending=computed(()=>loadingState({hasData:districts.value.length>0,pending:store.busy||!!store.councilLoading[props.index],failed:!!store.councilErrors[props.index]})==='loading')
const picked=ref<number|null>(null)
watch(()=>props.index,()=>{picked.value=null})
const district=computed(()=>districts.value.some(d=>d.district===picked.value)?picked.value!:districts.value[0]?.district??null)
watch(district,n=>{if(n!==null&&picked.value!==n)picked.value=n},{immediate:true})
const options=computed(()=>districts.value.map(d=>[d.district,t('people.officialDistrict',{n:d.district})] as const))
const leaders=computed(()=>district.value===null?[]:districtVoteLeaders(districts.value,district.value))
const roster=computed(()=>leaders.value.map(p=>p.number).join(','))
</script>
<template>
 <section v-if="leaders.length&&district!==null" data-testid="district-vote-leaders" class="grid min-w-0 gap-1.5 border-t pt-2">
  <div class="flex flex-wrap items-center justify-between gap-1 text-xs text-muted-foreground">
   <strong class="text-foreground">{{ t('section.districtLeaders') }}</strong>
   <span v-if="compact">{{ t('people.officialDistrict',{n:district}) }}</span>
  </div>
  <AppSelect v-if="!compact&&options.length>1" :model-value="district" :options="options" :label="t('section.districtSelect')" @update:model-value="picked=$event" />
  <span v-else-if="!compact" class="text-xs text-muted-foreground">{{ t('people.officialDistrict',{n:district}) }}</span>
  <div v-live-cue="{scope:index+'|'+district,value:roster,revision:store.dataRevision,kind:'roster'}" class="min-w-0 rounded-md">
   <TransitionGroup @leave="finishRosterLeave" name="atlas-live-roster" tag="div" v-live-geometry class="grid min-w-0 gap-2">
     <CouncilCandidateRow v-for="p in leaders" :key="index+'|'+district+'|'+p.number" :candidate="p" :compact="compact" :live-only="compact" />
   </TransitionGroup>
  </div>
  <VoteGap :scope="index+'|'+district" :candidates="leaders" :entrance="!compact" />
  <small class="text-xs text-muted-foreground">{{ t('section.districtLeadersHint') }}</small>
 </section>
 <section v-else-if="pending" v-data-reveal class="atlas-loading-group grid min-w-0 gap-1.5 border-t pt-2" :aria-busy="true">
  <strong class="text-xs">{{ t('section.districtLeaders') }}</strong>
  <AppSelect v-if="!compact" :model-value="0" :options="options" :label="t('section.districtSelect')" loading />
  <span role="status" class="text-xs text-muted-foreground">{{ t('people.officialLoading') }}</span>
  <CouncilCandidateRow v-for="n in 2" :key="n" :compact="compact" />
 </section>
</template>
