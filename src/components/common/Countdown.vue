<script setup lang="ts">
import {useElectionStore} from '@/stores/election'
const store=useElectionStore()
</script>
<!-- Own component so the 1 s clock tick re-renders just this text node, never its parent. min-w keeps digits from shifting layout. -->
<template><span class="inline-block min-w-[5ch] tabular-nums">{{ store.countdown }}</span></template>
