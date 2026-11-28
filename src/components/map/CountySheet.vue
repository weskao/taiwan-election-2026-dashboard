<script setup lang="ts">
import {ArrowRight} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {Sheet,SheetContent,SheetDescription,SheetTitle} from '@/components/ui/sheet'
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
</script>

<template>
  <Sheet v-model:open="open">
    <SheetContent v-if="index!==null" data-testid="county-sheet" :close-label="t('sheet.close')" @close-auto-focus="emit('closeFocus',$event)">
      <div class="grid gap-1 px-4 pb-3 pt-2 pr-14">
        <SheetTitle>{{ store.counties[index] }}</SheetTitle>
        <SheetDescription>{{ t('sheet.description') }}</SheetDescription>
      </div>
      <div v-if="lensControl" class="px-4 pb-3"><LensToggle v-model="lens" /></div>
      <div class="min-h-0 overflow-y-auto overscroll-contain border-t px-4 py-4">
        <CountySections :index="index" :lens="lens" />
      </div>
      <div class="border-t px-4 pt-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">
        <Button variant="outline" class="h-11 w-full" @click="emit('details')">{{ t('float.details') }}<ArrowRight aria-hidden="true" /></Button>
      </div>
    </SheetContent>
  </Sheet>
</template>
