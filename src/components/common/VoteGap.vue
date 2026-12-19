<script setup lang="ts">
import {computed} from 'vue'
import {I18nT} from 'vue-i18n'
import CountUp from './CountUp.vue'
import {voteGap} from '@/domain/voteGap'
import {t} from '@/i18n'
import {useRosterEntrance} from '@/lib/rosterEntrance'
const props=defineProps<{scope:string|number;candidates:readonly {name:string;party:number;number?:number;votes:number|null;rate:number|null}[];showPoints?:boolean;entrance?:boolean}>()
const allowEntrance=useRosterEntrance()
const gap=computed(()=>voteGap(props.scope,props.candidates.map(c=>({...c,id:c.number===undefined?c.name+'|'+c.party:String(c.number)}))))
</script>
<template>
 <div v-if="gap" data-testid="vote-gap" class="atlas-vote-gap text-xs">
  <span class="text-muted-foreground">{{ t('col.margin') }}</span>
  <strong class="text-sm"><I18nT keypath="count.votes" tag="span"><template #n><CountUp :value="gap.votes" :identity-key="gap.identity" :entrance="entrance && allowEntrance()" /></template></I18nT><span v-if="gap.votes===0" class="ml-1 text-xs font-normal">{{ t('section.voteTie') }}</span></strong>
  <small v-if="showPoints&&gap.points!==null" class="basis-full flex flex-wrap justify-between gap-x-2"><span>{{ t('section.rateGap') }}</span><I18nT keypath="section.points" tag="span"><template #n><CountUp :value="gap.points" :decimals="2" :identity-key="gap.identity" :entrance="entrance && allowEntrance()" /></template></I18nT></small>
 </div>
</template>
