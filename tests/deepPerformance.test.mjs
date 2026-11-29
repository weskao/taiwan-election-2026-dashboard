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
