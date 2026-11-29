import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>JSON.parse(readFileSync(new URL('../src/i18n/'+p+'.json',import.meta.url),'utf8'))
const flat=(o,p='')=>Object.fromEntries(Object.entries(o).flatMap(([k,v])=>typeof v==='string'?[[p+k,v]]:Object.entries(flat(v,p+k+'.'))))
const params=s=>[...new Set(s.match(/\{[\w]+\}/g)??[])].sort()
test('English UI covers every Traditional Chinese key and interpolation',()=>{
 const zh=flat(read('zh-TW')),en=flat(read('en'))
 assert.deepEqual(Object.keys(en).sort(),Object.keys(zh).sort())
 for(const [k,v] of Object.entries(zh)){
  assert.ok(en[k]?.trim(),k)
  assert.deepEqual(params(en[k]),params(v),k)
  assert.doesNotMatch(en[k],/[\u3400-\u9fff]/,k)
 }
})
test('UI language follows system by default and permits explicit overrides',async()=>{
 const {resolveUiLocale}=await import('../src/i18n/brand-locale.ts')
 assert.equal(resolveUiLocale('system','zh-Hans-CN'),'zh-TW')
 assert.equal(resolveUiLocale('system','ja-JP'),'en')
 assert.equal(resolveUiLocale('en','zh-TW'),'en')
 assert.equal(resolveUiLocale('zh-TW','en-US'),'zh-TW')
})
