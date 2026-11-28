<script setup lang="ts">
import {t} from '@/i18n'
import {computed} from 'vue'
import {BookOpenText,Landmark,RefreshCw,Users,Vote} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {Badge} from '@/components/ui/badge'
import {useElectionStore} from '@/stores/election'
const store=useElectionStore()
const links=[{to:'/council',label:'nav.council',icon:Landmark},{to:'/mayor',label:'nav.mayor',icon:Vote},{to:'/people',label:'nav.people',icon:Users},{to:'/sources',label:'nav.sources',icon:BookOpenText}]
const tone=computed(()=>store.busy?'bg-primary animate-pulse':store.liveState==='status.failed'?'bg-destructive':store.liveState==='status.updated'?'bg-[#8fce9b]':'bg-muted-foreground')
</script>

<template>
  <header class="sticky top-0 z-30 border-b bg-background/95">
    <div class="mx-auto flex h-16 w-full max-w-[1440px] items-center gap-4 px-4 md:px-6">
      <RouterLink to="/council" class="flex min-w-0 items-center gap-2.5 text-foreground no-underline" :aria-label="t('header.home')">
        <svg class="size-8 shrink-0 text-primary" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M16 3v26M3 16h26M7 7l18 18M25 7L7 25" fill="none" stroke="currentColor" stroke-width=".75" opacity=".45"/><path d="m19 6 3 5-3 5-2 5-5 5-1-5 3-7z" fill="currentColor"/></svg>
        <span class="hidden leading-tight sm:grid"><b class="text-sm tracking-[.18em]">ELECTION ATLAS</b><small class="text-xs text-muted-foreground">{{ t('header.tagline') }}</small></span>
      </RouterLink>
      <nav :aria-label="t('nav.label')" class="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t bg-background/95 px-1 pb-[env(safe-area-inset-bottom)] md:static md:mx-auto md:flex md:gap-1 md:rounded-full md:border md:bg-card md:p-1">
        <RouterLink v-for="l in links" :key="l.to" :to="l.to" class="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-full px-2 text-xs text-muted-foreground no-underline transition-colors hover:text-foreground aria-[current=page]:text-primary md:min-h-11 md:flex-row md:gap-2 md:px-4 md:text-sm md:aria-[current=page]:bg-accent md:aria-[current=page]:text-accent-foreground">
          <component :is="l.icon" class="size-5 md:size-4" aria-hidden="true" />{{ t(l.label) }}
        </RouterLink>
      </nav>
      <div class="ml-auto flex items-center gap-2">
        <Badge variant="outline" data-testid="live-status" class="h-8 max-w-48 gap-2 px-3 text-xs" aria-live="polite"><i class="size-2 rounded-full" :class="tone" aria-hidden="true" />{{ t(store.liveState) }}</Badge>
        <Button variant="outline" size="icon" class="size-11 rounded-full" :disabled="store.busy" :aria-label="t('header.refreshNow')" :title="t('header.nextRefresh',{countdown:store.countdown})" @click="store.refresh">
          <RefreshCw :class="{'animate-spin':store.busy}" aria-hidden="true" />
        </Button>
      </div>
    </div>
  </header>
</template>
