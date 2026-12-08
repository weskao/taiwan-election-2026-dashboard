import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {policyPages} from '../src/domain/transparency.ts'

test('each stable policy has all paragraphs, headings and cross-links in both locales',()=>{
 const byLocale=['zh-TW','en'].map(locale=>JSON.parse(readFileSync(new URL('../src/i18n/'+locale+'.json',import.meta.url),'utf8')).transparency)
 assert.deepEqual(Object.keys(policyPages),['disclaimer','privacy','terms','editorial','corrections'])
 for(const [route,sections] of Object.entries(policyPages)){
  assert.ok(sections.length>=3)
  for(const messages of byLocale){
   const copy=messages.pages[route]
   assert.ok(copy.title&&copy.summary)
   assert.deepEqual(Object.keys(copy.sections),sections)
   for(const section of sections)assert.ok(copy.sections[section].title&&copy.sections[section].body)
  }
 }
})

test('sources view exposes the actual map attribution and official CEC reuse terms',()=>{
 const view=readFileSync(new URL('../src/views/SourcesView.vue',import.meta.url),'utf8')
 assert.match(view,/data\.gov\.tw\/dataset\/7442/)
 assert.match(view,/web\.cec\.gov\.tw\/central\/article\/21322/)
 assert.doesNotMatch(view,/href:sourceLinks\.geometry/)
})

test('numeric typeface is local and ships with its redistribution notice',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
 const css=readFileSync(new URL('../src/styles/main.css',import.meta.url),'utf8')
 assert.doesNotMatch(html,/fonts\.(?:googleapis|gstatic)\.com/)
 const faces=[...css.matchAll(/\/fonts\/(JetBrainsMono-[a-zA-Z]+\.woff2)/g)].map(m=>m[1])
 assert.equal(new Set(faces).size,3)
 for(const name of faces)assert.equal(readFileSync(new URL('../public/fonts/'+name,import.meta.url)).subarray(0,4).toString(),'wOF2')
 assert.match(readFileSync(new URL('../public/fonts/OFL.txt',import.meta.url),'utf8'),/SIL OPEN FONT LICENSE/)
})

test('published material corrections are explicitly sourced, dated, and localized',()=>{
 const corrections=JSON.parse(readFileSync(new URL('../config/material-corrections.json',import.meta.url),'utf8'))
 const ids=new Set()
 for(const item of corrections){
  assert.match(item.id,/^[a-z0-9-]+$/)
  assert.ok(!ids.has(item.id))
  ids.add(item.id)
  assert.match(item.correctedAt,/\+08:00$/)
  assert.ok(Number.isFinite(Date.parse(item.correctedAt)))
  assert.ok(item.election&&item.dataset)
  assert.match(new URL(item.source).hostname,/(^|\.)cec\.gov\.tw$/)
  for(const locale of ['en','zh-TW'])assert.ok(item.summary[locale]?.trim())
 }
 const view=readFileSync(new URL('../src/views/PolicyView.vue',import.meta.url),'utf8')
 assert.match(view,/material-corrections\.json/)
 assert.match(view,/<time/)
})

test('both locales disclose personal, noncommercial operation without claiming funding or contact is resolved',()=>{
 const expected={
  'zh-TW':[/個人營運/,/不以營利為目的/,/資金來源.*贊助.*利益衝突/,/非公開.*尚待確認/],
  en:[/operated by an individual/i,/noncommercial/i,/funding sources.*sponsorship.*conflicts of interest/i,/private request channel.*not yet verified/i],
 }
 for(const [locale,[operator,noncommercial,funding,rights]] of Object.entries(expected)){
  const {disclaimer,editorial,privacy}=JSON.parse(readFileSync(new URL('../src/i18n/'+locale+'.json',import.meta.url),'utf8')).transparency.pages
  for(const copy of [disclaimer.summary,editorial.sections.funding.body]){
   assert.match(copy,operator)
   assert.match(copy,noncommercial)
  }
  assert.match(editorial.sections.funding.body,funding)
  assert.match(privacy.sections.rights.body,rights)
 }
})

test('the approved handle is a public editorial byline, not a substitute for privacy contact',()=>{
 for(const locale of ['zh-TW','en']){
  const {editorial,privacy}=JSON.parse(readFileSync(new URL('../src/i18n/'+locale+'.json',import.meta.url),'utf8')).transparency.pages
  assert.match(editorial.sections.funding.body,/weskao/)
  assert.doesNotMatch(JSON.stringify(privacy),/weskao|mailto:/i)
 }
})

test('the official certified results link and hourly collection copy match their primary sources',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 assert.match(read('src/views/SourcesView.vue'),/sources\.publication\.certified[^\n]+https:\/\/web\.cec\.gov\.tw\/central\/article\/66572/)
 assert.match(read('.github/workflows/cec-daily.yml'),/cron: '23 \* \* \* \*'/)
 assert.match(read('README.md'),/每小時第 23 分/)
 for(const [locale,certified,frequency] of [
  ['zh-TW',/2026-12-04.*正式當選人名單/,/每小時第 23 分/],
  ['en',/certified elected candidates.*2026-12-04/i,/every hour at minute 23/i],
 ]){
  const copy=JSON.parse(read('src/i18n/'+locale+'.json'))
  assert.match(copy.sources.publication.certified,certified)
  assert.match(copy.monitor.default,frequency)
 }
})
