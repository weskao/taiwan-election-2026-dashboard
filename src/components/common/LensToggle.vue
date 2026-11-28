<script setup lang="ts">
import {ToggleGroup,ToggleGroupItem} from '@/components/ui/toggle-group'
import {isLens,type Lens} from '@/domain/model'
const lens=defineModel<Lens>({required:true})
const options:[Lens,string][]=[['all','全部'],['council','議員'],['mayor','縣市長']]
// Single-select must never become empty: Reka emits '' when the pressed item is pressed again.
const set=(v:unknown)=>{if(isLens(v)&&v!==lens.value)lens.value=v}
</script>

<template>
  <ToggleGroup type="single" :model-value="lens" aria-label="資料視角" data-testid="lens" class="w-full" @update:model-value="set">
    <ToggleGroupItem v-for="[v,label] in options" :key="v" :value="v">{{ label }}</ToggleGroupItem>
  </ToggleGroup>
</template>
