<script setup lang="ts">
import {ToggleGroup,ToggleGroupItem} from '@/components/ui/toggle-group'
import {isLens,type Lens} from '@/domain/model'
import {t} from '@/i18n'
import {computed} from 'vue'
import {Check} from '@lucide/vue'
const lens=defineModel<Lens>({required:true})
const options=computed<[Lens,string][]>(()=>[['all',t('common.all')],['mayor',t('section.mayor')],['council',t('section.council')]])
// Single-select must never become empty: Reka emits '' when the pressed item is pressed again.
const set=(v:unknown)=>{if(isLens(v)&&v!==lens.value)lens.value=v}
</script>

<template>
  <ToggleGroup type="single" :model-value="lens" :aria-label="t('lens.label')" data-testid="lens" class="atlas-lens-toggle w-full" @update:model-value="set">
    <ToggleGroupItem v-for="[v,label] in options" :key="v" :value="v">
      <Check class="atlas-lens-check size-3.5 shrink-0" aria-hidden="true" />
      <span class="min-w-0 [overflow-wrap:anywhere]">{{ label }}</span>
    </ToggleGroupItem>
  </ToggleGroup>
</template>
