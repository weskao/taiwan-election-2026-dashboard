import test from 'node:test'
import assert from 'node:assert/strict'
import {parseCecCouncil} from '../src/services/cecMayor.ts'
import {upstream,councilDistricts} from '../relay/upstreams.ts'

const fragment=(mark='◎',county='臺中市',district=2)=>`<b>${county} 直轄市議員選舉 第${district}選舉區 候選人得票數</b>應選人數: 2 已送投票所數/總投票所數: 20/20 <table><tbody><tr><td class="electmark">${mark}</td><td>1</td><td>測試甲</td><td>男</td><td>1,200</td><td>60.00</td><td>中國國民黨</td></tr><tr><td class="electmark"></td><td>2</td><td>測試乙</td><td>女</td><td>800</td><td>40.00</td><td>民主進步黨</td></tr></tbody></table>`
test('council relay permits only verified CEC district URLs',()=>{
 assert.equal(upstream('council-3-2'),'https://vote.cec.gov.tw/2026-local/zh-TW/T1/66000020000000000.html')
 assert.equal(upstream('council-17-1'),'https://vote.cec.gov.tw/2026-local/zh-TW/T1/10017010000000000.html')
 assert.equal(upstream('council-0-7'),'https://vote.cec.gov.tw/2026-local/zh-TW/T2/63000070000000000.html')
 assert.equal(upstream('council-1-13'),'https://vote.cec.gov.tw/2026-local/zh-TW/T3/65000130000000000.html')
 assert.equal(upstream('council-3-99'),null)
 assert.ok(councilDistricts.length>0)
})
test('only official candidate marks count as elected; completed polling alone does not',()=>{
 const a=parseCecCouncil(fragment(),'臺中市',2)
 assert.equal(a.seats,2)
 assert.equal(a.people[0].votes,1200)
 assert.equal(a.people[0].rate,60)
 assert.equal(a.people[0].status,'elected')
 assert.equal(a.people[1].status,'pending')
 assert.equal(parseCecCouncil(fragment('●'),'臺中市',2).people[0].status,'reserved')
 assert.equal(parseCecCouncil(fragment(''),'臺中市',2).people[0].status,'pending')
 assert.throws(()=>parseCecCouncil(fragment('◎','臺北市'),'臺中市',2))
 assert.throws(()=>parseCecCouncil(fragment('◎','臺中市',3),'臺中市',2))
 assert.throws(()=>parseCecCouncil(fragment().replace('1,200','bad'),'臺中市',2))
})

import {aggregateCouncil} from '../src/domain/councilResults.ts'
test('CEC announcement covers all districts and official seat totals',()=>{
 assert.equal(councilDistricts.length,221)
 assert.equal(new Set(councilDistricts.map(d=>d.county)).size,22)
 assert.equal(councilDistricts.reduce((n,d)=>n+d.seats,0),919)
 assert.equal(upstream('council-3-17'),'https://vote.cec.gov.tw/2026-local/zh-TW/T3/66000170000000000.html')
 assert.equal(upstream('council-12-7'),'https://vote.cec.gov.tw/2026-local/zh-TW/T3/10010070000000000.html')
})
test('aggregate counts only CEC marks and never extrapolates missing districts',()=>{
 const result=parseCecCouncil(fragment(),'臺中市',2)
 const counts=aggregateCouncil([result],65)
 assert.deepEqual(counts,[0,1,0,0])
 assert.deepEqual(aggregateCouncil([],65),[0,0,0,0])
 assert.throws(()=>aggregateCouncil([result],1))
})
