<script setup lang="ts">
import {Card} from '@/components/ui/card'
import {COUNCIL_PAUSED_NOTE} from '@/stores/election'
const link='text-primary underline underline-offset-4 inline-flex min-h-11 items-center'
</script>

<template>
  <Card class="max-w-3xl gap-4 p-4 md:p-6">
    <h1 class="font-serif text-3xl">資料來源與方法</h1>
    <section class="grid gap-1">
      <h2 class="font-semibold">縣市長即時開票</h2>
      <p class="text-sm leading-relaxed text-muted-foreground">
        縣市長資料取自<a :class="link" href="https://vote.cec.gov.tw/2026-local/zh-TW/index.html" target="_blank" rel="noopener">中央選舉委員會開票網站</a>，依「政府資料開放授權條款第 1 版」使用。
        經靜態資料中繼抓取各縣市開票片段並逐項檢核（縣市名稱、票數、得票率）；失敗的縣市保留上一份資料。「開票完成・最高票」僅表示所有投票所已回報，正式當選以中選會公告為準。
      </p>
    </section>
    <section class="grid gap-1">
      <h2 class="font-semibold">議員席次與名錄</h2>
      <p class="text-sm leading-relaxed text-muted-foreground">
        {{ COUNCIL_PAUSED_NOTE }}。內建快照為 2026-11-28 非正式資料，歷史上整理自 <a :class="link" href="https://www.poliwave.com/tw/live/local-2026-councils?lang=zh-Hant" target="_blank" rel="noopener">Poliwave 議員開票頁</a>，未獨立核對；候選人名錄可能不完整。
      </p>
    </section>
    <section class="grid gap-1">
      <h2 class="font-semibold">圖資與計算方式</h2>
      <p class="text-sm leading-relaxed text-muted-foreground">
        行政區界線為政府開放圖資簡化版（<a :class="link" href="https://geo.maderaojen.me/" target="_blank" rel="noopener">GeoJSON 圖資</a>）。議員席次分母為各縣市應選席次，首長以 22 縣市為分母。
        <a :class="link" href="./legacy.html">原始單頁版本</a>
      </p>
    </section>
  </Card>
</template>
