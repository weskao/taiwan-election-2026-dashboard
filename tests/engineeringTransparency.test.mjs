import assert from 'node:assert/strict'
import test from 'node:test'
import {parseCorrections,observationCoverage} from '../src/domain/transparency.ts'
import {unreviewedBuildModule} from '../scripts/public-modules.mjs'

const correction={id:'example',correctedAt:'2026-12-04T18:12:00+08:00',election:'2026',dataset:'Mayors',source:'https://web.cec.gov.tw/central/article/66572',summary:{'zh-TW':'修訂說明',en:'Correction note'}}
test('correction records fail closed on invalid dates, sources or unexpected private fields',()=>{
 assert.deepEqual(parseCorrections([correction]),[correction])
 assert.throws(()=>parseCorrections([correction,correction]),/duplicate/i)
 for(const invalid of [
  {correctedAt:'2026-02-30T18:12:00+08:00'}, {correctedAt:'2026-12-04T10:12:00Z'},
  {source:'http://web.cec.gov.tw/'},{source:'https://web.cec.gov.tw.evil.invalid/'},
  {source:'https://name:web@web.cec.gov.tw/'},{source:'https://web.cec.gov.tw:8080/'},{source:'https://web.cec.gov.tw/?sender=private'},
  {summary:{en:'Only English'}},{reporterEmail:'not a public field'},
 ])assert.throws(()=>parseCorrections([{...correction,...invalid}]))
 assert.deepEqual(parseCorrections([correction,{...correction,id:'latest',correctedAt:'2026-12-05T18:12:00+08:00'}]).map(x=>x.id),['latest','example'])
})
test('observation coverage never turns missing time into an observation or repeats a stale check time',()=>{
 assert.deepEqual(observationCoverage([undefined,0,NaN],3),{received:0,total:3,latest:null})
 assert.deepEqual(observationCoverage([100,undefined,200],3),{received:2,total:3,latest:200})
})
test('production graph rejects test modules imported via core chunks or nested fixture paths',()=>{
 const root='/work/site'
 for(const id of ['/work/site/tests/fixture.ts','/work/site/e2e/helpers.ts','/work/site/src/fixtures/sample.json?raw','/work/site/src/scene.test.ts'])assert.ok(unreviewedBuildModule(id,root),id)
 for(const id of ['/work/site/src/domain/model.ts','/work/site/node_modules/some-package/test-adapter.js','/work/site/src/config.ts?raw','\0virtual'])assert.equal(unreviewedBuildModule(id,root),false,id)
})
