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

test('unchanged disk cache reuses the in-memory baseline and preserves newer observations',async()=>{
 const {createSnapshotBaseline}=await import('../src/domain/snapshotValidation.ts')
 assert.equal(typeof createSnapshotBaseline,'function')
 const bundled=snapshot(),cached=snapshot()
 const result=['A',0,10,100,'B',1,0,0,1]
 bundled.mayors.a={collectedAt:timestamp,result}
 cached.mayors.b={collectedAt:timestamp,result}
 const cache=createSnapshotBaseline(bundled),raw=JSON.stringify(cached)
 const first=cache.read(raw)
 assert.equal(cache.read(raw),first)
 assert.deepEqual(Object.keys(first.mayors).sort(),['a','b'])
 const newer={...first,collectedAt:'2026-11-29T06:00:00Z',mayors:{...first.mayors,a:{collectedAt:'2026-11-29T06:00:00Z',result:['New',0,10,100,'B',1,0,0,1]}}}
 cache.remember(newer)
 assert.equal(cache.read(raw),newer)
 assert.equal(cache.read('{invalid').mayors.a.result[0],'New')
 assert.equal(cache.read(null).mayors.a.result[0],'New')
})

test('changed storage does not revalidate the already trusted in-memory baseline',async()=>{
 const {createSnapshotBaseline}=await import('../src/domain/snapshotValidation.ts')
 let reads=0
 const initial=snapshot()
 initial.council.a={collectedAt:timestamp,result:{seats:1,sent:1,total:1,marked:true,people:[{number:1,name:'A',party:0,partyLabel:'A',get votes(){reads++;return 10},rate:100,status:'elected'}]}}
 const cache=createSnapshotBaseline(initial)
 cache.read(null);assert.equal(reads,1)
 const saved=snapshot();saved.collectedAt='2026-11-29T07:00:00Z'
 const merged=cache.read(JSON.stringify(saved))
 assert.equal(merged.council.a,initial.council.a)
 assert.equal(reads,1)
})

test('trusted merge preserves the winning snapshot identity when no records or history change',async()=>{
 const {mergeParsedSnapshots}=await import('../src/domain/snapshotValidation.ts')
 const fresh=snapshot(),old=snapshot()
 fresh.collectedAt='2026-11-29T05:00:00Z'
 fresh.mayors.a={collectedAt:fresh.collectedAt,result:['A',0,10,100,'B',1,0,0,1]}
 old.mayors.a={collectedAt:timestamp,result:['B',1,10,100,'A',0,0,1]}
 fresh.history=[{t:1,v:[1,0,0,0,0]}]
 old.history=[{t:1,v:[0,1,0,0,0]}]
 assert.equal(mergeParsedSnapshots([fresh,old,fresh]),fresh)
 old.history.push({t:2,v:[0,1,0,0,0]})
 assert.notEqual(mergeParsedSnapshots([fresh,old]),fresh)
})
test('history equality checks actual points without allocating serialized strings',async()=>{
 const {sameHistory}=await import('../src/domain/snapshotValidation.ts')
 const a=[{t:1,v:[1,0,0,0,0]}],b=structuredClone(a)
 assert.equal(typeof sameHistory,'function')
 assert.equal(sameHistory(a,b),true)
 b[0].v[0]=2;assert.equal(sameHistory(a,b),false)
 b[0].v[0]=1;b[0].t=2;assert.equal(sameHistory(a,b),false)
 assert.equal(sameHistory(a,[]),false)
})
