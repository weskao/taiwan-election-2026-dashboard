import test from 'node:test'
import assert from 'node:assert/strict'
import * as perf from '../src/lib/performance.ts'
import * as snapshot from '../src/domain/snapshotValidation.ts'

test('snapshot worker parser rejects invalid payloads',()=>{
 assert.equal(typeof snapshot.parseSnapshot,'function')
 const data={schemaVersion:1,collectedAt:null,mayors:{},council:{},failedKeys:[],history:[]}
 assert.deepEqual(snapshot.parseSnapshot(JSON.stringify(data)),data)
 assert.throws(()=>snapshot.parseSnapshot('{}'),/error.snapshot/)
 assert.throws(()=>snapshot.parseSnapshot('invalid'))
})
test('coalesced background persistence writes only latest pending value',()=>{
 assert.equal(typeof perf.latestTask,'function')
 const queue=[],writes=[]
 const enqueue=perf.latestTask(fn=>queue.push(fn),value=>writes.push(value))
 enqueue(1);enqueue(2);enqueue(3)
 assert.equal(queue.length,1);assert.deepEqual(writes,[])
 queue.shift()();assert.deepEqual(writes,[3])
 enqueue(4);queue.shift()();assert.deepEqual(writes,[3,4])
})
test('animation scheduler shares frames and cancels unmounted callbacks',()=>{
 assert.equal(typeof perf.createFrameQueue,'function')
 let next=0;const frames=new Map(),calls=[]
 const scheduler=perf.createFrameQueue(fn=>{frames.set(++next,fn);return next},id=>frames.delete(id))
 const cancel=scheduler.request(t=>calls.push(['a',t]))
 scheduler.request(t=>{calls.push(['b',t]);scheduler.request(n=>calls.push(['c',n]))})
 cancel();assert.equal(frames.size,1)
 const tick=t=>{const [id,fn]=frames.entries().next().value;frames.delete(id);fn(t)}
 tick(10);assert.deepEqual(calls,[['b',10]])
 tick(20);assert.deepEqual(calls,[['b',10],['c',20]])
 const stop=scheduler.request(()=>assert.fail('cancelled frame'));stop();assert.equal(frames.size,0)
})
test('candidate index reuses search text and sorts without mutating original rows',async()=>{
 const {indexPeople,filterPeople}=await import('../src/domain/peopleSearch.ts')
 assert.equal(typeof indexPeople,'function')
 const rows=[['臺中市','第 1 區','甲',0,5,10,''],['臺北市','第 2 區','乙',1,20,30,''],['臺中市','第 2 區','丙',1,null,null,'']]
 const entries=indexPeople(rows,'vote','zh-TW')
 assert.deepEqual(entries.map(x=>x.person[2]),['乙','甲','丙'])
 assert.deepEqual(filterPeople(entries,'第 2 區','臺中市','all'),[rows[2]])
 assert.deepEqual(filterPeople(entries,'','all','1'),[rows[1],rows[2]])
 assert.deepEqual(rows.map(x=>x[2]),['甲','乙','丙'])
})
test('first-entry observer shares registration and disconnects when no targets remain',()=>{
 assert.equal(typeof perf.createFirstEntryObserver,'function')
 let callback,observed=new Set(),disconnects=0
 const subscribe=perf.createFirstEntryObserver(fn=>{callback=fn;return {observe:e=>observed.add(e),unobserve:e=>observed.delete(e),disconnect:()=>{disconnects++;observed.clear()}}})
 const a={},b={},calls=[]
 subscribe(a,()=>calls.push('a'));const stop=subscribe(b,()=>calls.push('b'))
 callback([{target:a,isIntersecting:false}]);assert.deepEqual(calls,[])
 callback([{target:a,isIntersecting:true}]);assert.deepEqual(calls,['a']);assert.equal(observed.has(a),false)
 stop();assert.equal(disconnects,1);assert.equal(observed.size,0)
 callback([{target:b,isIntersecting:true}]);assert.deepEqual(calls,['a'])
})
