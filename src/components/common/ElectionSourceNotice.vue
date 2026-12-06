<script setup lang="ts">
import {t} from '@/i18n'
</script>

<template>
  <aside data-testid="source-notice" :aria-label="t('transparency.sourceLabel')" class="grid min-w-0 items-baseline gap-x-3 border-t pt-2 text-xs leading-relaxed text-muted-foreground sm:flex sm:flex-wrap">
    <p>{{ t('transparency.resultNotice') }}</p>
    <RouterLink to="/sources" class="inline-flex min-h-11 w-fit items-center font-medium text-primary underline underline-offset-2">{{ t('transparency.sources') }}</RouterLink>
  </aside>
</template>
