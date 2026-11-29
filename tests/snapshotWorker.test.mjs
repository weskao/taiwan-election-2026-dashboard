import test from 'node:test'
import assert from 'node:assert/strict'
import {parseSnapshotInBackground} from '../src/services/snapshotParser.ts'
const raw=JSON.stringify({schemaVersion:1,collectedAt:null,mayors:{},council:{},failedKeys:[],history:[]})

test('aborting snapshot parsing terminates the worker and rejects promptly',async t=>{
 let worker
 class FakeWorker{constructor(){worker=this}postMessage(){}terminate(){this.terminated=true}}
 const prior=globalThis.Worker;globalThis.Worker=FakeWorker
 t.after(()=>{if(prior===undefined)delete globalThis.Worker;else globalThis.Worker=prior})
 const controller=new AbortController()
 const pending=parseSnapshotInBackground(raw,controller.signal)
 controller.abort()
 assert.equal(worker.terminated,true)
 await assert.rejects(pending,{name:'AbortError'})
})
