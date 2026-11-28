import test from 'node:test'
import assert from 'node:assert/strict'
import {parseCecMayor,partyIndex} from '../src/services/cecMayor.ts'
import {cecFragment} from './fixtures/cecFragment.mjs'

const candidates=[
 ['測試甲',2547,'0.18','某某小黨'],
 ['測試乙',664586,'45.69','民主進步黨'],
 ['測試丙',781312,'53.72','中國國民黨'],
 ['測試丁',1035,'0.07','無黨籍及未經政黨推薦'],
]

test('parses the fragment and keeps the top two by votes, with thousands separators',()=>{
 assert.deepEqual(parseCecMayor(cecFragment({county:'測試市',sent:10,total:20,candidates}),'測試市'),
  ['測試丙',1,781312,53.72,'測試乙',0,664586,45.69,0])
})

test('party names map to indexes, including 台→臺 for 臺灣民眾黨',()=>{
 assert.equal(partyIndex('台灣民眾黨'),2)
 assert.equal(partyIndex('臺灣民眾黨'),2)
 assert.equal(partyIndex(' 民主進步黨 '),0)
 assert.equal(partyIndex('中國國民黨'),1)
 assert.equal(partyIndex('台灣某某黨'),3)
 assert.equal(partyIndex('無黨籍及未經政黨推薦'),3)
 const m=parseCecMayor(cecFragment({county:'測試縣',candidates:[['測試戊',500,'60.00','台灣民眾黨'],['測試己',300,'40.00','民主進步黨']]}),'測試縣')
 assert.equal(m[1],2)
})

test('confirmed only when every polling station has reported',()=>{
 const at=(sent,total)=>parseCecMayor(cecFragment({county:'測試市',sent,total,candidates}),'測試市')[8]
 assert.equal(at(1790,1790),1)
 assert.equal(at(1789,1790),0)
 assert.equal(at(0,0),0)
 assert.throws(()=>at(5,4))
})

test('a tied top vote is never marked complete',()=>{
 const m=parseCecMayor(cecFragment({county:'測試市',candidates:[['測試甲',100,'50.00','民主進步黨'],['測試乙',100,'50.00','中國國民黨']]}),'測試市')
 assert.equal(m[8],0)
})

test('a fragment for a different county is rejected',()=>{
 assert.throws(()=>parseCecMayor(cecFragment({county:'別的縣',candidates}),'測試市'),/error\.cec\.county/)
})

test('a single candidate fills the second slot with a placeholder',()=>{
 assert.deepEqual(parseCecMayor(cecFragment({county:'測試縣',candidates:[['測試甲',1234,'100.00','中國國民黨']]}),'測試縣'),
  ['測試甲',1,1234,100,'—',3,0,0,1])
})

test('unsafe values are stripped or rejected at the trust boundary',()=>{
 const one=(c)=>parseCecMayor(cecFragment({county:'測試市',candidates:[c]}),'測試市')
 assert.equal(one(['測試&quot;甲',1,'1.00','民主進步黨'])[0],'測試quot;甲')
 assert.throws(()=>one(['測試甲',1,'101.00','民主進步黨']),/error\.cec\.rate/)
 assert.throws(()=>one(['測'.repeat(31),1,'1.00','民主進步黨']),/error\.cec\.name/)
 assert.throws(()=>parseCecMayor('<b>測試市</b> 已送投票所數/總投票所數: 1/1 <table><tbody><tr><td>1</td><td>測試甲</td><td>男</td><td>1e9</td><td>1</td><td>x</td></tr></tbody></table>','測試市'),/error\.cec\.votes/)
 assert.throws(()=>parseCecMayor('<b>測試市</b> 已送投票所數/總投票所數: 1/1','測試市'),/error\.cec\.table/)
})

test('parses the live layout with the leading 註記 column, elected mark included',()=>{
 const marked=candidates.map(c=>c[0]==='測試丙'?[...c,'◎']:c)
 assert.deepEqual(parseCecMayor(cecFragment({county:'測試市',sent:20,total:20,candidates:marked}),'測試市'),
  ['測試丙',1,781312,53.72,'測試乙',0,664586,45.69,1,1])
})

test('still parses the older layout without the 註記 column',()=>{
 assert.deepEqual(parseCecMayor(cecFragment({county:'測試市',sent:10,total:20,candidates,mark:false}),'測試市'),
  ['測試丙',1,781312,53.72,'測試乙',0,664586,45.69,0])
})

// Opt-in contract check against the real CEC page, so upstream layout changes fail here, not in production.
test('live CEC page still parses (CEC_LIVE=1)',{skip:!process.env.CEC_LIVE},async()=>{
 const {upstream}=await import('../relay/upstreams.ts')
 const html=await (await fetch(upstream('mayor-0'),{signal:AbortSignal.timeout(20000)})).text()
 assert.ok([9,10].includes(parseCecMayor(html,'臺北市').length))
})

test('only an unambiguous CEC elected mark on the completed highest-vote candidate enables the winner badge',()=>{
 const parse=(c,sent=20)=>parseCecMayor(cecFragment({county:'測試市',sent,total:20,candidates:c}),'測試市')
 assert.equal(parse(candidates)[9],undefined)
 const marked=candidates.map(c=>c[0]==='測試丙'?[...c,'◎']:c)
 assert.equal(parse(marked)[9],1)
 assert.equal(parse(marked,19)[9],undefined)
 assert.equal(parse(candidates.map(c=>c[0]==='測試乙'?[...c,'◎']:c))[9],undefined)
 assert.equal(parse(candidates.map(c=>[...c,'◎']))[9],undefined)
})
