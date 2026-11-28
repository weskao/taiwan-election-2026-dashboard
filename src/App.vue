<script setup lang="ts">
import {onMounted} from 'vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import MonitorBar from '@/components/layout/MonitorBar.vue'
import {useElectionStore} from '@/stores/election'
const store=useElectionStore()
onMounted(store.start)
</script>

<template>
  <AppHeader />
  <main class="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-4 md:px-6 md:pb-10">
    <RouterView v-slot="{Component}">
      <Transition name="page" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>
    <MonitorBar class="mt-6" />
    <footer class="mt-6 text-center text-xs text-muted-foreground">Election Atlas 2026 · 非官方分析工具 · 以中選會公告為準</footer>
  </main>
</template>
