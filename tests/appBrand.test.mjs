import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('app branding uses localized names without a fixed election year',()=>{
 const zh=JSON.parse(read('src/i18n/zh-TW.json'))
 assert.equal(zh.app.name,'選舉觀測站')
 assert.equal(zh.app.shortName,'選舉觀測站')
 const en=JSON.parse(read('src/i18n/en.json')).app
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

test('native name resources use Traditional Chinese across scripts and regions',()=>{
 for(const folder of ["values-zh","values-b+zh+Hans","values-b+zh+Hant","values-zh-rTW","values-zh-rCN","values-zh-rHK","values-zh-rMO","values-zh-rSG","values-zh-rMY","values-b+yue","values-b+cmn"])assert.match(read('generated/app-metadata/android/'+folder+'/strings.xml'),/<string name="app_name">選舉觀測站<\/string>/)
 assert.match(read('generated/app-metadata/android/values/strings.xml'),/<string name="app_name">VoteWatch<\/string>/)
 for(const locale of ['zh-Hant','zh-Hans','zh','yue','yue-Hant','cmn'])assert.match(read('generated/app-metadata/ios/'+locale+'.lproj/InfoPlist.strings'),/"CFBundleDisplayName" = "選舉觀測站";/)
 assert.match(read('generated/app-metadata/ios/en.lproj/InfoPlist.strings'),/"CFBundleDisplayName" = "VoteWatch";/)
})
test('static sharing metadata and legacy redirect use the current brand',()=>{
 for(const p of ['index.html','public/legacy.html','public/manifest.webmanifest','public/manifest.zh-TW.webmanifest','src/i18n/zh-TW.json','docs/banner.svg'])assert.doesNotMatch(read(p),/Election Atlas/i,p)
 assert.match(read('index.html'),/<title>選舉觀測站<\/title>/)
 assert.match(read('index.html'),/property="og:title" content="選舉觀測站｜台灣選舉資料與分析"/)
})

test('both locale manifests reference existing canonical icons',()=>{
 for(const path of ['public/manifest.webmanifest','public/manifest.zh-TW.webmanifest']){
  const m=JSON.parse(read(path));assert.deepEqual(m.icons.map(i=>i.src),JSON.parse(read('config/manifest-base.json')).icons.map(i=>i.src));
  for(const icon of m.icons)assert.ok(readFileSync(new URL('../public/'+icon.src,import.meta.url)).length>0)
 }
})
