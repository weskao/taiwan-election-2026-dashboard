import test from 'node:test'
import assert from 'node:assert/strict'
import * as geometry from '../src/services/geometry.ts'

test('map computation transfers input to a worker and releases it after a reply',async t=>{
 let worker
 class FakeWorker{
  constructor(){worker=this}
  postMessage(input){this.input=input}
  terminate(){this.terminated=true}
 }
 t.mock.method(globalThis,'fetch',()=>{throw Error('unexpected fetch')})
 const previous=globalThis.Worker;globalThis.Worker=FakeWorker
 t.after(()=>{if(previous===undefined)delete globalThis.Worker;else globalThis.Worker=previous})
 assert.equal(typeof geometry.buildMapPaths,'function')
 const promise=geometry.buildMapPaths('raw geography')
 assert.equal(worker.input,'raw geography')
 const paths=[{i:0,d:'M0,0 Z',lx:0,ly:0}]
 worker.onmessage({data:{paths}})
 assert.equal(await promise,paths)
 assert.equal(worker.terminated,true)
})
test('superseded map work terminates without publishing a result',async t=>{
 let worker
 class FakeWorker{constructor(){worker=this}postMessage(){}terminate(){this.terminated=true}}
 const previous=globalThis.Worker;globalThis.Worker=FakeWorker
 t.after(()=>{if(previous===undefined)delete globalThis.Worker;else globalThis.Worker=previous})
 assert.equal(typeof geometry.buildMapPaths,'function')
 const controller=new AbortController()
 const pending=geometry.buildMapPaths('raw',controller.signal)
 controller.abort()
 await assert.rejects(pending,{name:'AbortError'})
 assert.equal(worker.terminated,true)
})
test('worker geometry errors retain the original message and parameters',async t=>{
 let worker
 class FakeWorker{constructor(){worker=this}postMessage(){}terminate(){this.terminated=true}}
 const previous=globalThis.Worker;globalThis.Worker=FakeWorker
 t.after(()=>{if(previous===undefined)delete globalThis.Worker;else globalThis.Worker=previous})
 assert.equal(typeof geometry.buildMapPaths,'function')
 const pending=geometry.buildMapPaths('raw')
 worker.onmessage({data:{message:'error.geo.partial',cause:{n:21}}})
 await assert.rejects(pending,e=>e.message==='error.geo.partial'&&e.cause.n===21)
 assert.equal(worker.terminated,true)
})
