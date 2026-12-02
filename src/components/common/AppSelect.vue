<script setup lang="ts" generic="T extends string | number">
import {computed,ref,watch} from 'vue'
import {Check,ChevronDown,Search,X} from '@lucide/vue'
import {ComboboxRoot,ComboboxAnchor,ComboboxTrigger,ComboboxPortal,ComboboxContent,ComboboxInput,ComboboxViewport,ComboboxItem,ComboboxItemIndicator,ComboboxEmpty} from 'reka-ui'
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '@/components/ui/select'
import {t} from '@/i18n'
import {loadingState} from '@/lib/loadingPolicy'
const props=defineProps<{options:readonly (readonly [T,string])[];label:string;id?:string;caption?:string;shortLabel?:string;loading?:boolean}>()
const model=defineModel<T>({required:true})
const pending=computed(()=>loadingState({hasData:props.options.length>0,pending:!!props.loading})==='loading')
const current=computed(()=>props.options.find(([v])=>v===model.value)?.[1])
const displayLabel=computed(()=>props.shortLabel ?? current.value)
// Long option lists (county/district) need search; short toggles remain ordinary selects.
const searchable=computed(()=>props.options.length>=8)
const open=ref(false),query=ref('')
const normalize=(s:string)=>s.trim().replaceAll('台','臺').toLocaleLowerCase()
const filtered=computed(()=>props.options.filter(([,name])=>normalize(name).includes(normalize(query.value))))
watch(open,()=>{query.value=''})
function choose(value:unknown){
  const match=props.options.find(([v])=>v===value)
  if(match){open.value=false;model.value=match[0]}
}
</script>

<template>
  <div v-loading-reveal="pending" :class="{'atlas-loading-group':pending}" :aria-busy="pending||undefined" class="grid min-w-0 max-w-full gap-1">
    <span v-if="caption" class="text-xs text-muted-foreground">{{ caption }}</span>
    <ComboboxRoot v-if="searchable" :disabled="pending" v-model:open="open" :model-value="model" :ignore-filter="true" @update:model-value="choose">
      <ComboboxAnchor as-child>
        <ComboboxTrigger as-child>
          <button :id="id" type="button" role="combobox"  :aria-label="label" :aria-description="current" :title="current" :aria-expanded="open" :data-value="String(model)" data-slot="select-trigger" class="flex h-11 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-input bg-background/40 px-3 text-sm shadow-xs max-w-full sm:w-auto sm:min-w-40">
            <span class="min-w-0 break-words text-left">{{ displayLabel }}</span><ChevronDown class="size-4 shrink-0 opacity-50" aria-hidden="true" />
          </button>
        </ComboboxTrigger>
      </ComboboxAnchor>
      <ComboboxPortal>
        <ComboboxContent position="popper" align="start" :side-offset="4" :collision-padding="12" class="atlas-search-select z-50 flex flex-col overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-xl">
          <div class="flex shrink-0 items-center gap-2 border-b px-3">
            <Search class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <!-- Empty display value: Reka otherwise writes the selected value into the search box and filters the list by it. -->
            <ComboboxInput v-model="query" :display-value="()=>''" :aria-label="t('common.searchOptions')" :placeholder="t('common.searchOptions')" class="h-11 min-w-0 flex-1 bg-transparent text-base outline-none md:text-sm" />
            <button v-if="query" type="button" :aria-label="t('common.clearSearch')" class="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-foreground" @pointerdown.prevent @click="query='';($event.currentTarget as HTMLElement).parentElement?.querySelector('input')?.focus()"><X class="size-4" aria-hidden="true" /></button>
          </div>
          <ComboboxViewport class="min-h-0 overflow-y-auto overscroll-contain p-1">
            <ComboboxEmpty class="px-3 py-4 text-sm text-muted-foreground">{{ t('common.noOptions') }}</ComboboxEmpty>
            <ComboboxItem data-slot="select-item" v-for="[value,name] in filtered" :key="value" :value="value" class="relative flex min-h-11 w-full select-none items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm outline-hidden data-[disabled]:opacity-50">
              <span class="min-w-0 break-words">{{ name }}</span><span class="absolute right-2 flex size-3.5 items-center justify-center"><ComboboxItemIndicator><Check class="size-4 shrink-0" aria-hidden="true" /></ComboboxItemIndicator></span>
            </ComboboxItem>
          </ComboboxViewport>
        </ComboboxContent>
      </ComboboxPortal>
    </ComboboxRoot>
    <Select v-else v-model="model" :disabled="pending">
      <SelectTrigger :id="id" :aria-label="label" :aria-description="current" :title="current" :data-value="String(model)" class="h-11 w-full min-w-0 bg-background/40 max-w-full sm:w-auto sm:min-w-40">
        <SelectValue><template v-if="pending"><span class="atlas-loading-shape">——————</span><span class="atlas-loading-no-shapes">{{ t('map.status.loading') }}</span></template><template v-else>{{ displayLabel }}</template></SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem v-for="[value,name] in options" :key="value" :value="value" class="min-h-11">{{ name }}</SelectItem>
      </SelectContent>
    </Select>
  </div>
</template>
