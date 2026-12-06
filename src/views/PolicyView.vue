<script setup lang="ts">
import {computed} from 'vue'
import {useRoute} from 'vue-router'
import {currentLocale,t} from '@/i18n'
import {fullDateTimeOf} from '@/domain/format'
import rawCorrections from '../../config/material-corrections.json'
import {policyPages,type PolicyPage} from '@/domain/transparency'

type Correction={id:string;correctedAt:string;election:string;dataset:string;source:string;summary:Record<'zh-TW'|'en',string>}
const corrections:Correction[]=[...(rawCorrections as Correction[])].sort((a,b)=>Date.parse(b.correctedAt)-Date.parse(a.correctedAt))
const route=useRoute()
const page=computed(()=>route.meta.policyPage as PolicyPage)
const copy=computed(()=>`transparency.pages.${page.value}`)
</script>

<template>
  <article data-testid="policy-article" aria-labelledby="policy-title" class="mx-auto grid w-full min-w-0 max-w-3xl gap-5 px-1 py-3 sm:px-4 md:gap-7 md:py-7">
    <header class="grid min-w-0 gap-3">
      <p class="text-xs font-semibold text-primary">{{ t('transparency.title') }}</p>
      <h1 id="policy-title" class="break-words font-serif text-2xl leading-tight md:text-4xl">{{ t(copy+'.title') }}</h1>
      <p class="atlas-reading-text text-sm text-muted-foreground md:text-base">{{ t(copy+'.summary') }}</p>
    </header>
    <section v-for="section in policyPages[page]" :key="section" :aria-labelledby="'policy-'+section" class="grid min-w-0 gap-2.5 border-t pt-4 md:pt-5">
      <h2 :id="'policy-'+section" class="break-words text-lg font-semibold leading-snug">{{ t(copy+'.sections.'+section+'.title') }}</h2>
      <p class="atlas-reading-text text-sm text-muted-foreground md:text-base">{{ t(copy+'.sections.'+section+'.body') }}</p>
      <template v-if="page==='corrections'&&section==='history'">
        <p v-if="!corrections.length" class="text-sm text-muted-foreground">{{ t('transparency.emptyLog') }}</p>
        <ul v-else class="grid gap-3">
          <li v-for="entry in corrections" :key="entry.id" class="grid min-w-0 gap-2 border-t pt-3 text-sm">
            <p class="break-words font-semibold">{{ entry.election }} · {{ entry.dataset }}</p>
            <time :datetime="entry.correctedAt" class="text-muted-foreground">{{ t('transparency.correctionTime',{time:fullDateTimeOf(Date.parse(entry.correctedAt))}) }}</time>
            <p class="atlas-reading-text">{{ entry.summary[currentLocale()==='en'?'en':'zh-TW'] }}</p>
            <a :href="entry.source" rel="noreferrer" class="flex min-h-11 w-fit items-center text-primary underline-offset-4 hover:underline">{{ t('transparency.correctionSource') }}</a>
          </li>
        </ul>
      </template>
    </section>
    <nav :aria-label="t('transparency.related')" class="flex min-w-0 flex-wrap gap-x-6 gap-y-1 border-t pt-2">
      <RouterLink to="/sources" class="inline-flex min-h-11 items-center break-words text-sm font-medium text-primary underline-offset-4 hover:underline">{{ t('transparency.sources') }}</RouterLink>
      <RouterLink v-if="page!=='corrections'" to="/corrections" class="inline-flex min-h-11 items-center break-words text-sm font-medium text-primary underline-offset-4 hover:underline">{{ t('transparency.pages.corrections.title') }}</RouterLink>
      <RouterLink v-else to="/privacy" class="inline-flex min-h-11 items-center break-words text-sm font-medium text-primary underline-offset-4 hover:underline">{{ t('transparency.pages.privacy.title') }}</RouterLink>
    </nav>
  </article>
</template>
