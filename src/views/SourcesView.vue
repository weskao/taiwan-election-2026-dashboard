<script setup lang="ts">
import {ExternalLink} from '@lucide/vue'
import {t} from '@/i18n'
import {sourceLinks,councilAnnouncement} from '../../relay/upstreams'
const sections=[
 {id:'mayor',paragraphs:['source','validation','result'],links:[{label:'sources.mayor.link',href:sourceLinks.mayor}]},
 {id:'council',paragraphs:['snapshot','coverage'],links:[{label:'sources.council.officialLink',href:sourceLinks.council},{label:'sources.council.announcement',href:councilAnnouncement}]},
 {id:'method',paragraphs:['geometry','denominator'],links:[{label:'sources.method.link',href:sourceLinks.geometry},{label:'sources.method.legacy',href:'./#/overview'}]}
] as const
</script>

<template>
  <article data-testid="sources-article" class="atlas-sources mx-auto w-full min-w-0 max-w-3xl px-1 py-2 sm:px-4 md:py-6">
    <h1 class="font-serif text-2xl leading-tight md:text-3xl">{{ t('sources.title') }}</h1>
    <section v-for="section in sections" :key="section.id" :aria-labelledby="'source-'+section.id" class="atlas-source-section mt-6 grid min-w-0 gap-3 border-t pt-5 md:mt-8 md:pt-6">
      <h2 :id="'source-'+section.id" class="text-lg font-semibold leading-snug md:text-xl">{{ t('sources.'+section.id+'.title') }}</h2>
      <p v-for="key in section.paragraphs" :key="key" class="atlas-reading-text text-sm text-muted-foreground md:text-base">{{ t('sources.'+section.id+'.'+key) }}</p>
      <div class="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-1">
        <a v-for="link in section.links" :key="link.href" :href="link.href" :target="link.href.startsWith('https:')?'_blank':undefined" :rel="link.href.startsWith('https:')?'noopener':undefined" class="inline-flex min-h-11 max-w-full items-center gap-1.5 break-words text-sm font-medium text-primary underline-offset-4 hover:underline"><span class="min-w-0">{{ t(link.label) }}</span><ExternalLink v-if="link.href.startsWith('https:')" class="size-3.5 shrink-0" aria-hidden="true" /></a>
      </div>
    </section>
  </article>
</template>
