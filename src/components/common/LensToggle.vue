<script setup lang="ts">
import {ToggleGroup,ToggleGroupItem} from '@/components/ui/toggle-group'
import {isLens,type Lens} from '@/domain/model'
import {t} from '@/i18n'
import {computed} from 'vue'
const lens=defineModel<Lens>({required:true})
const options=computed<[Lens,string][]>(()=>[['all',t('common.all')],['mayor',t('section.mayor')],['council',t('section.council')]])
// Single-select must never become empty: Reka emits '' when the pressed item is pressed again.
const set=(v:unknown)=>{if(isLens(v)&&v!==lens.value)lens.value=v}
</script>

<template>
  <ToggleGroup type="single" :model-value="lens" :aria-label="t('lens.label')" data-testid="lens" class="w-full" @update:model-value="set">
    <ToggleGroupItem v-for="[v,label] in options" :key="v" :value="v">{{ label }}</ToggleGroupItem>
  </ToggleGroup>
</template>
