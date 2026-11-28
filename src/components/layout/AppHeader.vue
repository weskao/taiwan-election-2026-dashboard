<script setup lang="ts">
import {t} from '@/i18n'
import {BookOpenText,Landmark,LayoutDashboard,Users,Vote} from '@lucide/vue'
import StatusPopover from './StatusPopover.vue'
import DisplaySettings from './DisplaySettings.vue'
// Short labels so five equal-width phone tabs never clip at the screen edges.
const links=[{to:'/overview',label:'tab.overview',icon:LayoutDashboard},{to:'/council',label:'tab.council',icon:Landmark},{to:'/mayor',label:'tab.mayor',icon:Vote},{to:'/people',label:'tab.people',icon:Users},{to:'/sources',label:'tab.sources',icon:BookOpenText}]
</script>

<template>
  <header class="atlas-header sticky top-0 z-30 border-b bg-background/95">
    <div class="atlas-header-inner mx-auto flex h-16 w-full max-w-[1600px] items-center gap-3 px-4 md:px-6 lg:gap-4">
      <RouterLink to="/overview" class="flex min-w-0 items-center gap-2.5 text-foreground no-underline" :aria-label="t('header.home')">
        <svg class="size-8 shrink-0 text-primary" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M16 3v26M3 16h26M7 7l18 18M25 7L7 25" fill="none" stroke="currentColor" stroke-width=".75" opacity=".45"/><path d="m19 6 3 5-3 5-2 5-5 5-1-5 3-7z" fill="currentColor"/></svg>
        <span class="hidden leading-tight lg:grid"><b class="text-sm tracking-[.18em]">{{ t('header.brand') }}</b><small class="text-xs text-muted-foreground">{{ t('header.tagline') }}</small></span>
      </RouterLink>
      <nav :aria-label="t('nav.label')" data-testid="tab-bar" class="atlas-nav fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] md:static md:mx-auto md:flex md:gap-1 md:bg-transparent">
        <RouterLink v-for="l in links" :key="l.to" :to="l.to" class="atlas-nav-link flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-xs text-muted-foreground no-underline transition-colors hover:text-foreground aria-[current=page]:text-primary md:min-h-11 md:flex-row md:gap-2 md:px-3 md:text-sm md:rounded-none lg:px-4">
          <component :is="l.icon" class="size-5 shrink-0 md:size-4" aria-hidden="true" /><span class="max-w-full truncate">{{ t(l.label) }}</span>
        </RouterLink>
      </nav>
      <div class="ml-auto flex shrink-0 items-center gap-2"><StatusPopover /><DisplaySettings /></div>
    </div>
  </header>
</template>
