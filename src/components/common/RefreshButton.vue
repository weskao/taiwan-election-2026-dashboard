<script setup lang="ts">
import {RefreshCw} from '@lucide/vue'
import {Button,type ButtonVariants} from '@/components/ui/button'
import {useElectionStore} from '@/stores/election'
import {t} from '@/i18n'
const props=defineProps<{county?:number;label?:string;variant?:ButtonVariants['variant']}>()
const store=useElectionStore()
</script>
<template>
 <Button type="button" data-testid="manual-refresh-button" :variant="variant" class="atlas-manual-refresh min-h-11 h-auto whitespace-normal" :disabled="store.busy" :aria-busy="store.busy" :aria-label="label??t('monitor.refreshNow')" @click="store.refreshManually(props.county)">
  <RefreshCw class="size-4 shrink-0" :class="{'atlas-refresh-spin':store.busy}" aria-hidden="true" />
  <span>{{ store.busy?t('status.updating'):label??t('monitor.refreshNow') }}</span>
 </Button>
</template>
