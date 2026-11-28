<script setup lang="ts" generic="T extends string | number">
import { computed, nextTick, ref, useId } from 'vue'

const props = defineProps<{ modelValue: T; options: readonly (readonly [T, string])[]; label: string; id?: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: T] }>()
const listId = useId()
const open = ref(false)
const active = ref(0)
const above = ref(false)
const trigger = ref<HTMLButtonElement>()
const selected = computed(() => props.options.findIndex(([value]) => value === props.modelValue))

function reveal() {
  trigger.value!.focus({ preventScroll: true })
  const rect = trigger.value!.getBoundingClientRect()
  above.value = window.innerHeight - rect.bottom < 300 && rect.top > window.innerHeight - rect.bottom
  active.value = Math.max(0, selected.value)
  open.value = true
  scrollActive()
}
function scrollActive() {
  nextTick(() => document.getElementById(listId + '-' + active.value)?.scrollIntoView({ block: 'nearest' }))
}
function choose(index: number) {
  emit('update:modelValue', props.options[index][0])
  open.value = false
  trigger.value?.focus({ preventScroll: true })
}
function navigate(event: KeyboardEvent) {
  if (event.key === 'Escape') { open.value = false; return }
  if (!['ArrowDown','ArrowUp','Home','End','Enter',' '].includes(event.key)) return
  event.preventDefault()
  if (!open.value) { reveal(); return }
  if (event.key === 'Enter' || event.key === ' ') { choose(active.value); return }
  const last = props.options.length - 1
  active.value = event.key === 'Home' ? 0 : event.key === 'End' ? last :
    Math.min(last, Math.max(0, active.value + (event.key === 'ArrowDown' ? 1 : -1)))
  scrollActive()
}
</script>
<template>
  <div class="atlas-select" @focusout="open = false">
    <button ref="trigger" :id="id" type="button" role="combobox" :value="modelValue"
      :aria-label="label" :aria-expanded="open" :aria-controls="listId"
      :aria-activedescendant="open ? listId + '-' + active : undefined"
      @click="open ? open = false : reveal()" @keydown="navigate">
      {{ options[selected]?.[1] }} <span aria-hidden="true">⌄</span>
    </button>
    <ul v-show="open" :id="listId" role="listbox" :aria-label="label" :class="{ above }">
      <li v-for="([value, name], i) in options" :key="value" :id="listId + '-' + i"
        role="option" :aria-selected="value === modelValue" :class="{ highlighted: active === i }"
        @mousedown.prevent @click="choose(i)">{{ name }} <b v-if="value === modelValue" aria-hidden="true">✓</b></li>
    </ul>
  </div>
</template>
