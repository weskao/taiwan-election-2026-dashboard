<script setup lang="ts">
import {computed} from 'vue'
import {BookOpenText,Landmark,LayoutDashboard,RefreshCw,Users,Vote} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {Badge} from '@/components/ui/badge'
import {useElectionStore} from '@/stores/election'
const store=useElectionStore()
// Short labels so five equal-width phone tabs never clip at the screen edges.
const links=[{to:'/overview',label:'總覽',icon:LayoutDashboard},{to:'/council',label:'議員',icon:Landmark},{to:'/mayor',label:'縣市長',icon:Vote},{to:'/people',label:'名錄',icon:Users},{to:'/sources',label:'來源',icon:BookOpenText}]
const tone=computed(()=>store.busy?'bg-primary animate-pulse':store.liveState.includes('失敗')?'bg-destructive':store.liveState==='已更新'?'bg-[#8fce9b]':'bg-muted-foreground')
</script>

<template>
  <header class="sticky top-0 z-30 border-b bg-background/95">
    <div class="mx-auto flex h-16 w-full max-w-[1440px] items-center gap-4 px-4 md:px-6">
      <RouterLink to="/overview" class="flex min-w-0 items-center gap-2.5 text-foreground no-underline" aria-label="Election Atlas 首頁">
        <svg class="size-8 shrink-0 text-primary" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M16 3v26M3 16h26M7 7l18 18M25 7L7 25" fill="none" stroke="currentColor" stroke-width=".75" opacity=".45"/><path d="m19 6 3 5-3 5-2 5-5 5-1-5 3-7z" fill="currentColor"/></svg>
        <span class="hidden leading-tight sm:grid"><b class="text-sm tracking-[.18em]">ELECTION ATLAS</b><small class="text-xs text-muted-foreground">2026 · 台灣地方選舉</small></span>
      </RouterLink>
      <nav aria-label="分析分類" data-testid="tab-bar" class="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] md:static md:mx-auto md:flex md:gap-1 md:rounded-full md:border md:bg-card md:p-1">
        <RouterLink v-for="l in links" :key="l.to" :to="l.to" class="flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-xs text-muted-foreground no-underline transition-colors hover:text-foreground aria-[current=page]:text-primary md:min-h-11 md:flex-row md:gap-2 md:px-4 md:text-sm md:aria-[current=page]:bg-accent md:aria-[current=page]:text-accent-foreground">
          <component :is="l.icon" class="size-5 shrink-0 md:size-4" aria-hidden="true" /><span class="max-w-full truncate">{{ l.label }}</span>
        </RouterLink>
      </nav>
      <div class="ml-auto flex items-center gap-2">
        <Badge variant="outline" data-testid="live-status" class="h-8 max-w-48 gap-2 px-3 text-xs" aria-live="polite"><i class="size-2 rounded-full" :class="tone" aria-hidden="true" />{{ store.liveState }}</Badge>
        <Button variant="outline" size="icon" class="size-11 rounded-full" :disabled="store.busy" aria-label="立即重新抓取" :title="'下次更新：'+store.countdown" @click="store.refresh">
          <RefreshCw :class="{'animate-spin':store.busy}" aria-hidden="true" />
        </Button>
      </div>
    </div>
  </header>
</template>
