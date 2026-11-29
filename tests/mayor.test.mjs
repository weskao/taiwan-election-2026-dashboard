import test from 'node:test'
import assert from 'node:assert/strict'
import {mayorSeatCounts} from '../src/domain/model.ts'
const races=[['A',0,100,60,'B',1,80,40,1],['C',1,100,51,'D',0,99,49,0],['E',2,120,60,'F',1,80,40,1]]
test('mayoral distribution counts undecided races separately from confirmed winners',()=>{
 assert.deepEqual(mayorSeatCounts(races,2),[1,0,1,0,1])
})
test('projected mayoral distribution includes leading candidates and preserves total',()=>{
 assert.deepEqual(mayorSeatCounts(races,3),[1,1,1,0,0])
})

import {readFileSync} from 'node:fs'
test('mayor comparisons do not expose an ordinal label or obsolete translation',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const locale=JSON.parse(read('src/i18n/zh-TW.json'))
 assert.equal(Object.hasOwn(locale.col,'second'),false)
 assert.equal(Object.hasOwn(locale.mayor,'noRunnerUp'),false)
 assert.ok(!JSON.stringify(locale).includes('第二名'))
 for(const file of ['src/components/charts/CandidateVoteRow.vue','src/components/mayor/CountyMayorCard.vue','src/views/MayorView.vue']){
  assert.doesNotMatch(read(file),/col\.second\b|mayor\.noRunnerUp\b|第二名/)
 }
})
