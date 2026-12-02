<script setup lang="ts">
import CountUp from '@/components/common/CountUp.vue'
import {PARTY_COLORS} from '@/domain/parties'
import {t} from '@/i18n'
withDefaults(defineProps<{values:number[];labels:string[];total:number;active:number|null;selected:number|null;prefix?:string;showShare?:boolean;loading?:boolean}>(),{prefix:'series-control',showShare:true})
const emit=defineEmits<{preview:[number|null];select:[number]}>()
</script>

<template>
  <div v-loading-reveal="!!loading" :class="{'atlas-loading-group':loading}" :aria-busy="loading||undefined" class="series-legend" :aria-label="t('national.breakdown')" role="group">
    <button v-for="i in [1,0,2,3,4]" :key="i" type="button" :data-testid="prefix+'-'+i" :aria-pressed="selected===i" :disabled="loading&&i!==4"
      class="series-row" :class="{'series-highlight':active===i}"
      @pointerenter="$event.pointerType==='mouse'&&emit('preview',i)" @pointerleave="$event.pointerType==='mouse'&&emit('preview',null)" @focus="($event.currentTarget as Element).matches(':focus-visible')&&emit('preview',i)" @blur="emit('preview',null)" @click="emit('select',i)">
      <span class="flex min-w-0 items-center gap-2"><i class="size-2.5 shrink-0 rounded-full" :style="{background:PARTY_COLORS[i]}" aria-hidden="true" /><span class="min-w-0 break-words">{{ labels[i] }}</span></span>
      <b class="whitespace-nowrap tabular-nums"><CountUp :loading="loading&&i!==4" :value="values[i]" /><small class="ml-1 font-normal text-muted-foreground">{{ t('unit.seat') }}</small><small v-if="showShare" class="ml-2 font-normal text-muted-foreground"><CountUp v-if="total" :loading="loading&&i!==4" :value="values[i]/total*100" :decimals="1" suffix="%" /><span v-else class="count">—</span></small></b>
    </button>
  </div>
</template>
