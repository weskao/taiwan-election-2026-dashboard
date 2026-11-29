import test from 'node:test'
import assert from 'node:assert/strict'

test('numbers reuse locale and precision formatters without changing display',async()=>{
 const {numberFormatter}=await import('../src/domain/numberFormat.ts')
 const integer=numberFormatter('zh-TW'),decimal=numberFormatter('zh-TW',1)
 assert.equal(numberFormatter('zh-TW'),integer)
 assert.equal(numberFormatter('zh-TW',1),decimal)
 assert.notEqual(numberFormatter('de-DE',1),decimal)
 for(const locale of ['zh-TW','en-US','de-DE'])for(const digits of [undefined,0,1,4])for(const n of [0,1234.56789,-1234.5]){
  const options=digits===undefined?undefined:{minimumFractionDigits:digits,maximumFractionDigits:digits}
  assert.equal(numberFormatter(locale,digits).format(n),n.toLocaleString(locale,options))
 }
})
