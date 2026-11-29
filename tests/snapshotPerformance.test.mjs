import test from 'node:test'
import assert from 'node:assert/strict'
import {mergeValidSnapshots} from '../src/domain/snapshotValidation.ts'

const timestamp='2026-11-29T04:00:00Z'
const snapshot=()=>({schemaVersion:1,collectedAt:timestamp,mayors:{},council:{},failedKeys:[],history:[]})
test('merging snapshots validates each candidate record only once',()=>{
 let reads=0
 const result={seats:1,sent:1,total:1,marked:true,people:[{number:1,name:'A',party:0,partyLabel:'A',get votes(){reads++;return 10},rate:100,status:'elected'}]}
 const data=snapshot()
 data.council.a={collectedAt:timestamp,result}
 assert.equal(mergeValidSnapshots([data]).council.a.result,result)
 assert.equal(reads,1)
})
test('single-pass merge preserves per-record timestamps, ties and invalid fallback rejection',()=>{
 const old=snapshot(),fresh=snapshot(),invalid=snapshot()
 const result=["A",0,10,100,"B",1,0,0,1]
 old.mayors.a={collectedAt:timestamp,result}
 fresh.collectedAt='2026-11-29T05:00:00Z'
 fresh.mayors.a={collectedAt:'2026-11-29T03:00:00Z',result:[...result]}
 fresh.mayors.b={collectedAt:timestamp,result:[...result]}
 invalid.collectedAt='2026-11-29T06:00:00Z';invalid.mayors.c={collectedAt:timestamp,result:[]}
 const merged=mergeValidSnapshots([fresh,invalid,old])
 assert.equal(merged.collectedAt,fresh.collectedAt)
 assert.equal(merged.mayors.a,old.mayors.a)
 assert.equal(merged.mayors.b,fresh.mayors.b)
 assert.equal(merged.mayors.c,undefined)
 assert.equal(mergeValidSnapshots([invalid]),undefined)
 assert.equal(mergeValidSnapshots([old,fresh]).mayors.a,old.mayors.a)
})
