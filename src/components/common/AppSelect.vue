<script setup lang="ts" generic="T extends string | number">
import {computed} from 'vue'
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '@/components/ui/select'
const props=defineProps<{options:readonly (readonly [T,string])[];label:string;id?:string;caption?:string}>()
const model=defineModel<T>({required:true})
const current=computed(()=>props.options.find(([v])=>v===model.value)?.[1])
</script>

<template>
  <div class="grid min-w-0 gap-1">
    <span v-if="caption" class="text-xs text-muted-foreground">{{ caption }}</span>
    <Select v-model="model">
      <SelectTrigger :id="id" :aria-label="label" :data-value="String(model)" class="h-11 w-full min-w-0 bg-background/40 sm:w-auto sm:min-w-40">
        <SelectValue>{{ current }}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem v-for="[value,name] in options" :key="value" :value="value" class="min-h-11">{{ name }}</SelectItem>
      </SelectContent>
    </Select>
  </div>
</template>
