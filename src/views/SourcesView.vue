<script setup lang="ts">
import {I18nT} from 'vue-i18n'
import {Card} from '@/components/ui/card'
import {t} from '@/i18n'
const link='text-primary underline underline-offset-4 inline-flex min-h-11 items-center'
const body='text-sm leading-relaxed text-muted-foreground'
</script>

<template>
  <Card class="max-w-3xl gap-4 p-4 md:p-6">
    <h1 class="font-serif text-3xl">{{ t('sources.title') }}</h1>
    <section class="grid gap-1">
      <h2 class="font-semibold">{{ t('sources.mayor.title') }}</h2>
      <I18nT keypath="sources.mayor.body" tag="p" :class="body">
        <template #link><a :class="link" href="https://vote.cec.gov.tw/2026-local/zh-TW/index.html" target="_blank" rel="noopener">{{ t('sources.mayor.link') }}</a></template>
      </I18nT>
    </section>
    <section class="grid gap-1">
      <h2 class="font-semibold">{{ t('sources.council.title') }}</h2>
      <I18nT keypath="sources.council.body" tag="p" :class="body">
        <template #note>{{ t('council.pausedNote') }}</template>
        <template #link><a :class="link" href="https://www.poliwave.com/tw/live/local-2026-councils?lang=zh-Hant" target="_blank" rel="noopener">{{ t('sources.council.link') }}</a></template>
      </I18nT>
    </section>
    <section class="grid gap-1">
      <h2 class="font-semibold">{{ t('sources.method.title') }}</h2>
      <I18nT keypath="sources.method.body" tag="p" :class="body">
        <template #link><a :class="link" href="https://geo.maderaojen.me/" target="_blank" rel="noopener">{{ t('sources.method.link') }}</a></template>
        <template #legacy><a :class="link" href="./legacy.html">{{ t('sources.method.legacy') }}</a></template>
      </I18nT>
    </section>
  </Card>
</template>
