<script setup lang="ts">
import {PARTY_COLORS} from '@/domain/parties'
import {fmt,pct} from '@/domain/format'
import {t} from '@/i18n'
withDefaults(defineProps<{values:number[];labels:string[];total:number;active:number|null;selected:number|null;prefix?:string;showShare?:boolean}>(),{prefix:'series-control',showShare:true})
const emit=defineEmits<{preview:[number|null];select:[number]}>()
</script>

<template>
  <div class="series-legend" :aria-label="t('national.breakdown')" role="group">
    <button v-for="i in [1,0,2,3,4]" :key="i" type="button" :data-testid="prefix+'-'+i" :aria-pressed="selected===i"
      class="series-row" :class="{'series-highlight':active===i}"
      @mouseenter="emit('preview',i)" @mouseleave="emit('preview',null)" @focus="emit('preview',i)" @blur="emit('preview',null)" @click="emit('select',i)">
      <span class="flex min-w-0 items-center gap-2"><i class="size-2.5 shrink-0 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" /><span class="min-w-0 break-words">{{ labels[i] }}</span></span>
      <b class="whitespace-nowrap tabular-nums"><span class="count">{{ fmt(values[i]) }}</span><small class="ml-1 font-normal text-muted-foreground">{{ t('unit.seat') }}</small><small v-if="showShare" class="ml-2 font-normal text-muted-foreground"><span class="count">{{ pct(values[i],total) }}</span></small></b>
    </button>
  </div>
</template>
