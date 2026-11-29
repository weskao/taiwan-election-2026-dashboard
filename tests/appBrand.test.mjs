import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('app branding uses localized names without a fixed election year',()=>{
 const zh=JSON.parse(read('src/i18n/zh-TW.json'))
 assert.equal(zh.app.name,'選舉觀測站')
 assert.equal(zh.app.shortName,'選舉觀測站')
 const en=JSON.parse(read('config/app-brand.en.json'))
 assert.equal(en.name,'Election Watch')
 assert.equal(en.shortName,'VoteWatch')
})
test('Chinese locale variants and other languages resolve to the correct brand',async()=>{
 const {resolveBrandLocale}=await import('../src/i18n/brand-locale.ts')
 for(const l of ['zh','zh-TW','zh-Hant','zh-Hans-CN','zh-CN','zh-HK','zh-MO','zh-SG','zh-MY','zh_Hant_HK','yue-Hant-HK','cmn-Hans-CN'])assert.equal(resolveBrandLocale(l),'zh-TW',l)
 for(const l of ['en-US','ja-JP','ko-KR','vi-VN','en-HK','ms-MY','','not-a-locale'])assert.equal(resolveBrandLocale(l),'en',l)
})
test('localized install manifests preserve app identity and icon assets',()=>{
 const en=JSON.parse(read('public/manifest.webmanifest')),zh=JSON.parse(read('public/manifest.zh-TW.webmanifest'))
 assert.equal(en.name,'Election Watch')
 assert.equal(en.short_name,'VoteWatch')
 assert.equal(zh.name,'選舉觀測站')
 assert.equal(zh.short_name,'選舉觀測站')
 assert.equal(en.id,zh.id)
 assert.equal(en.start_url,zh.start_url)
 assert.deepEqual(en.icons,zh.icons)
})
