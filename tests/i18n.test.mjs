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
  if(k!=='settings.languageNames.zh-TW')assert.doesNotMatch(en[k],/[\u3400-\u9fff]/,k)
 }
})
test('UI language follows system by default and permits explicit overrides',async()=>{
 const {resolveUiLocale}=await import('../src/i18n/brand-locale.ts')
 assert.equal(resolveUiLocale('system','zh-Hans-CN'),'zh-TW')
 assert.equal(resolveUiLocale('system','ja-JP'),'en')
 assert.equal(resolveUiLocale('en','zh-TW'),'en')
 assert.equal(resolveUiLocale('zh-TW','en-US'),'zh-TW')
})

test('all 22 counties have localized full and short labels',()=>{
 for(const locale of ['zh-TW','en']){
  const {county}=read(locale)
  assert.equal(Object.keys(county.name).length,22)
  assert.deepEqual(Object.keys(county.name),Object.keys(county.shortName))
 }
})
test('English search aliases find the same official candidate record',async()=>{
 const {indexPeople,filterPeople}=await import('../src/domain/peopleSearch.ts')
 const person=['臺中市','第1選舉區','王小明',0,10,50,'當選',undefined,'elected']
 const entries=indexPeople([person],'region','en',()=>['Taichung City','District 1'])
 assert.deepEqual(filterPeople(entries,'taichung','all','all'),[person])
 assert.deepEqual(filterPeople(entries,'台中','all','all'),[person])
})


test('compact overview map labels cover every display mode in both locales',()=>{
 for(const locale of ['zh-TW','en']){
  const {overview}=read(locale)
  assert.deepEqual(Object.keys(overview.colorShort).sort(),Object.keys(overview.color).sort())
  for(const value of Object.values(overview.colorShort))assert.ok(value.trim(),value)
 }
})
