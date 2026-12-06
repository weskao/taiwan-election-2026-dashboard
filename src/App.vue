<script setup lang="ts">
import {onMounted,onScopeDispose,watch,watchEffect} from 'vue'
import {useEventListener,useMediaQuery} from '@vueuse/core'
import {useRoute} from 'vue-router'
// Named import: only the version string is bundled, not the rest of package.json.
import {version} from '../package.json'
import AppHeader from '@/components/layout/AppHeader.vue'
import MonitorBar from '@/components/layout/MonitorBar.vue'
import RefreshFeedback from '@/components/common/RefreshFeedback.vue'
import TrafficMetrics from '@/components/layout/TrafficMetrics.vue'
import {useElectionStore} from '@/stores/election'
import {t} from '@/i18n'
import {useDisplayStore} from '@/stores/display'
import {transparencyRoutes} from '@/domain/transparency'
const store=useElectionStore(),display=useDisplayStore()
watchEffect(()=>{document.documentElement.dataset.dataMotion=display.effectiveMotion?'on':'off';document.documentElement.dataset.loadingMode=display.loadingPresentation.mode;document.documentElement.dataset.loadingShapes=display.loadingPresentation.placeholder?'on':'off';document.documentElement.dataset.loadingAnimation=display.loadingPresentation.animate?'on':'off'},{flush:'sync'})
// Native scroll events only; a single passive listener covers the page and county overlays.
const desktopScrollbars=useMediaQuery('(hover:hover) and (pointer:fine) and (min-width:768px)')
const scrollFeedback=new Map<HTMLElement,ReturnType<typeof setTimeout>>()
useEventListener(document,'scroll',(event)=>{
 if(!desktopScrollbars.value)return
 const el=event.target===document?document.documentElement:event.target
 if(!(el instanceof HTMLElement)||!(el===document.documentElement||el.matches('.atlas-county-scroll')))return
 const pending=scrollFeedback.get(el)
 if(pending!==undefined)clearTimeout(pending)
 el.setAttribute('data-scroll-active','')
 scrollFeedback.set(el,setTimeout(()=>{el.removeAttribute('data-scroll-active');scrollFeedback.delete(el)},600))
},{capture:true,passive:true})
function clearScrollFeedback(){
 for(const [el,timer] of scrollFeedback){clearTimeout(timer);el.removeAttribute('data-scroll-active')}
 scrollFeedback.clear()
}
watch(desktopScrollbars,on=>{if(!on)clearScrollFeedback()})
onScopeDispose(clearScrollFeedback)
const route=useRoute()
watchEffect(()=>{
 const name=t('app.name'),key=route.meta.titleKey
 document.title=typeof key==='string'?t('app.pageTitle',{page:t(key),name}):t('app.defaultTitle',{name})
})
onMounted(()=>{
 store.start()
 watch(()=>route.path,path=>{if(['/overview','/mayor','/council'].includes(path))store.ensureMap()},{immediate:true})
})
</script>

<template>
  <AppHeader />
  <RefreshFeedback announcement />
  <!-- Phone bottom padding reserves the fixed tab bar (3.5rem + safe area) plus a gap, so nothing ends up under it. -->
  <main class="atlas-main mx-auto w-full max-w-[1600px] px-4 pb-[calc(5rem+env(safe-area-inset-bottom))] pt-4 md:px-6 md:pb-10">
    <!-- No route transition; only data presentation has an optional entrance animation. -->
    <RouterView />

    <MonitorBar v-if="!route.meta.policyPage" class="mt-6" />
    <footer class="mt-6 grid gap-2 border-t pt-3 text-center text-xs text-muted-foreground">
      <nav data-testid="transparency-footer" :aria-label="t('transparency.title')" class="grid grid-cols-2 gap-x-2 sm:flex sm:flex-wrap sm:justify-center">
        <RouterLink v-for="link in transparencyRoutes" :key="link" :to="'/'+link"
          class="flex min-h-11 min-w-0 items-center justify-center break-words rounded px-1 py-2 text-center leading-snug underline-offset-4 hover:text-primary hover:underline sm:px-3"
          exact-active-class="font-semibold text-primary underline">{{ t(link==='sources'?'transparency.sources':'transparency.pages.'+link+'.title') }}</RouterLink>
      </nav>
      <TrafficMetrics v-if="!route.meta.policyPage" />
      <div class="flex flex-wrap items-baseline justify-center gap-x-2 gap-y-1">
        <span>{{ t('app.footer',{name:t('app.name')}) }}</span>
        <span data-testid="app-version" class="shrink-0 whitespace-nowrap tabular-nums" :aria-label="t('app.versionLabel',{version})">{{ t('app.version',{version}) }}</span>
      </div>
    </footer>
  </main>
</template>
