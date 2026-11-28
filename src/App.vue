<script setup lang="ts">
import {onMounted,watchEffect} from 'vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import MonitorBar from '@/components/layout/MonitorBar.vue'
import {useElectionStore} from '@/stores/election'
import {t} from '@/i18n'
import {useDisplayStore} from '@/stores/display'
const store=useElectionStore(),display=useDisplayStore()
watchEffect(()=>{document.documentElement.dataset.dataMotion=display.effectiveMotion?'on':'off'})
onMounted(store.start)
</script>

<template>
  <AppHeader />
  <!-- Phone bottom padding reserves the fixed tab bar (3.5rem + safe area) plus a gap, so nothing ends up under it. -->
  <main class="atlas-main mx-auto w-full max-w-[1600px] px-4 pb-[calc(5rem+env(safe-area-inset-bottom))] pt-4 md:px-6 md:pb-10">
    <!-- No route transition; only data presentation has an optional entrance animation. -->
    <RouterView />

    <MonitorBar class="mt-6" />
    <footer class="mt-6 text-center text-xs text-muted-foreground">{{ t('app.footer') }}</footer>
  </main>
</template>
