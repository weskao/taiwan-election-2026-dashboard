<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {useRoute} from 'vue-router'
import {useResizeObserver} from '@vueuse/core'
import {t} from '@/i18n'
import {BookOpenText,Landmark,LayoutDashboard,Users,Vote} from '@lucide/vue'
import StatusPopover from './StatusPopover.vue'
import DisplaySettings from './DisplaySettings.vue'
const brandIcon=import.meta.env.BASE_URL+'icon-192.webp'
// Short labels so five equal-width phone tabs never clip at the screen edges.
const links=[{to:'/overview',label:'tab.overview',icon:LayoutDashboard},{to:'/mayor',label:'tab.mayor',icon:Vote},{to:'/council',label:'tab.council',icon:Landmark},{to:'/people',label:'tab.people',icon:Users},{to:'/sources',label:'tab.sources',icon:BookOpenText}]
const nav=ref<HTMLElement|null>(null)
const route=useRoute()
const targets=computed(()=>nav.value?[nav.value,...Array.from(nav.value.querySelectorAll<HTMLElement>(':scope > a'))]:[])
const geometry=ref<{x:number;y:number;width:number;animate:boolean}|null>(null)
function measure(animate=false){
  const selected=nav.value?.querySelector<HTMLElement>(':scope > a[aria-current="page"]')
  if(!selected||!selected.offsetWidth||!selected.offsetHeight){geometry.value=null;return}
  const inset=Math.min(6,selected.offsetWidth/4)
  const next={x:selected.offsetLeft+inset,y:selected.offsetTop+selected.offsetHeight-2,width:selected.offsetWidth-2*inset,animate}
  const old=geometry.value
  if(!old||old.x!==next.x||old.y!==next.y||old.width!==next.width)geometry.value={...next,animate:!!old&&animate}
}
watch([nav,()=>route.path],([,path],previous)=>measure(!!previous?.[0]&&previous[1]!==path),{flush:'post',immediate:true})
useResizeObserver(targets,()=>measure())
const indicatorStyle=computed(()=>geometry.value?{transform:`translate3d(${geometry.value.x}px,${geometry.value.y}px,0)`,width:`${geometry.value.width}px`}:undefined)
</script>

<template>
  <header class="atlas-header sticky top-0 z-30 border-b bg-background/95">
    <div class="atlas-header-inner mx-auto flex h-16 w-full max-w-[1600px] items-center gap-3 px-4 md:px-6 lg:gap-4">
      <RouterLink to="/overview" class="flex min-w-0 items-center gap-2.5 text-foreground no-underline" :aria-label="t('header.home',{name:t('app.name')})">
        <img :src="brandIcon" class="size-8 shrink-0" width="32" height="32" alt="" aria-hidden="true" />
        <span class="hidden min-w-0 leading-tight lg:grid"><b class="text-sm tracking-wide break-words">{{ t('app.name') }}</b><small class="text-xs text-muted-foreground break-words">{{ t('header.tagline') }}</small></span>
      </RouterLink>
      <nav ref="nav" :data-indicator-ready="geometry?'true':undefined" :aria-label="t('nav.label')" data-testid="tab-bar" class="atlas-nav fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] md:static md:mx-auto md:flex md:gap-1 md:bg-transparent">
        <RouterLink v-for="l in links" :key="l.to" :to="l.to" class="atlas-nav-link flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-xs text-muted-foreground no-underline aria-[current=page]:text-primary md:min-h-11 md:flex-row md:gap-2 md:px-3 md:text-sm md:rounded-none lg:px-4">
          <component :is="l.icon" class="size-5 shrink-0 md:size-4" aria-hidden="true" /><span class="atlas-control-label text-center leading-tight">{{ t(l.label) }}</span>
        </RouterLink>
        <span v-if="geometry" class="atlas-nav-indicator" data-testid="header-nav-indicator" aria-hidden="true" :data-sliding="geometry.animate?'true':undefined" :style="indicatorStyle" />
      </nav>
      <div class="ml-auto flex shrink-0 items-center gap-2"><StatusPopover v-if="!route.meta.policyPage" /><DisplaySettings /></div>
    </div>
  </header>
</template>
