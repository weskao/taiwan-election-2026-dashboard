import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'
import {sep} from 'node:path'
import test from 'node:test'
import {mediaNotice, mediaStrip, mediaStripHeight, shareCard} from '../scripts/media-provenance.mjs'

test('recordings identify the dataset type and the capture timestamp in Taiwan time',()=>{
 const timestamp='2026-11-28T18:30:00Z'
 const english=mediaNotice('en','official',timestamp)
 assert.match(english,/Recorded demo/i)
 assert.match(english,/CEC snapshot/i)
 assert.match(english,/2026.11.29.*02:30.*UTC\+8/)
 const chinese=mediaNotice('zh-TW','official',timestamp)
 assert.match(chinese,/操作示範.*中選會快照/)
 assert.match(chinese,/2026.11.29.*02:30.*UTC\+8/)
 assert.match(mediaNotice('en','synthetic'),/demonstration data.*not election results/i)
 assert.match(mediaNotice('zh-TW','synthetic'),/模擬資料.*非實際選舉結果/)
 assert.throws(()=>mediaNotice('en','official',null),/timestamp/)
 assert.throws(()=>mediaNotice('en','unknown',timestamp),/dataset/)
})
test('asset provenance strip fits an independent frame without overlaying dashboard controls',()=>{
 const strip=mediaStrip('en','Demo <test> & audit')
 assert.ok(mediaStripHeight>=44)
 assert.match(strip,/<html lang="en">/)
 assert.match(strip,/<aside>Demo &lt;test&gt; &amp; audit<\/aside>/)
 assert.doesNotMatch(strip,/position:fixed|<script|<iframe/)
})
test('share graphics contain bilingual independent-site branding and no election snapshot',()=>{
 const card=shareCard('data:image/webp;base64,UklGRg==')
 assert.match(card,/選舉觀測站/)
 assert.match(card,/Election Watch/)
 assert.match(card,/非官方/)
 assert.match(card,/Unofficial/)
 assert.doesNotMatch(card.replace(/<style>[\s\S]*?<\/style>/,''),/<canvas|<svg|<script|<iframe|data\/cec\.json|% of |leader|2026/)
 assert.throws(()=>shareCard('https://example.invalid/logo'),/image/)
})
test('the Vite public tree does not contain test fixtures or synthetic result exports',()=>{
 const files=readdirSync(new URL('../public',import.meta.url),{recursive:true}).map(path=>path.split(sep).join('/'))
 assert.equal(files.some(path=>/fixture|mock|synthetic/i.test(path)),false)
 assert.deepEqual(files.filter(path=>path.startsWith('data/')).sort(),['data/cec.json'])
 const snapshot=JSON.parse(readFileSync(new URL('../public/data/cec.json',import.meta.url),'utf8'))
 assert.equal(snapshot.schemaVersion,1)
 assert.ok(Number.isFinite(Date.parse(snapshot.collectedAt)))
})
