<script setup lang="ts">
import {ref,watch} from 'vue'
import {restrictMotionTo} from '@/lib/performance'
import {countyLabel} from '@/domain/localizedElection'
import {ArrowRight} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {Sheet,SheetContent,SheetDescription,SheetTitle} from '@/components/ui/sheet'
import ScrollRegion from '@/components/common/ScrollRegion.vue'
import LensToggle from '@/components/common/LensToggle.vue'
import CountySections from '@/components/county/CountySections.vue'
import type {Lens} from '@/domain/model'
import {t} from '@/i18n'
import {useElectionStore} from '@/stores/election'
// Coarse pointer / narrow screen replacement for the floating card. Reka Dialog gives the focus trap, Esc and backdrop close.
defineProps<{index:number|null;lensControl?:boolean}>()
const open=defineModel<boolean>('open',{required:true})
const lens=defineModel<Lens>('lens',{required:true})
const emit=defineEmits<{details:[];closeFocus:[Event]}>()
const store=useElectionStore()
const scrollBody=ref<InstanceType<typeof ScrollRegion>|null>(null)
function focusSheet(e:Event){
 e.preventDefault()
 scrollBody.value?.viewport?.closest<HTMLElement>('[data-slot="sheet-content"]')?.focus({preventScroll:true})
}
watch([open,scrollBody],([shown,body],_,cleanup)=>{
 const surface=body?.viewport?.closest('[data-slot="sheet-content"]')
 if(shown&&surface)cleanup(restrictMotionTo(surface))
},{flush:'post'})
</script>

<template>
  <Sheet v-model:open="open">
    <SheetContent v-if="index!==null" data-testid="county-sheet" class="atlas-county-sheet" :close-label="t('sheet.close')" @open-auto-focus="focusSheet" @close-auto-focus="emit('closeFocus',$event)">
      <div class="grid shrink-0 gap-1 px-4 pb-2 pt-2 pr-14">
        <SheetTitle>{{ countyLabel(store.counties[index]) }}</SheetTitle>
        <SheetDescription>{{ t('sheet.description') }}</SheetDescription>
      </div>
      <div v-if="lensControl" class="shrink-0 px-4 pb-2"><LensToggle v-model="lens" /></div>
      <ScrollRegion ref="scrollBody" class="atlas-county-scroll border-t px-4 py-3">
        <CountySections :key="lens" :index="index" :lens="lens" />
      </ScrollRegion>
      <div class="shrink-0 border-t px-4 pt-2 pb-[max(.5rem,env(safe-area-inset-bottom))]">
        <Button variant="outline" class="h-11 w-full" @click="emit('details')">{{ t('float.details') }}<ArrowRight aria-hidden="true" /></Button>
      </div>
    </SheetContent>
  </Sheet>
</template>
