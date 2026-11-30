import test from 'node:test'
import assert from 'node:assert/strict'
import {createMotionPolicy,createMotionScope} from '../src/lib/motionPolicy.ts'
import {createFrameQueue,createVisibleTicker,observeCounterVisibility,restrictMotionTo} from '../src/lib/performance.ts'

test('motion subscriptions own independent registrations even with the same callback',()=>{
 const policy=createMotionPolicy(true),calls=[]
 const listener=on=>calls.push(on)
 const first=policy.subscribe(listener),second=policy.subscribe(listener)
 first();first();policy.setEnabled(false)
 assert.deepEqual(calls,[true,true,false])
 second();const third=policy.subscribe(listener);second();policy.setEnabled(true)
 assert.deepEqual(calls,[true,true,false,false,true]);third()
})
test('subscriptions added during dispatch receive the current state only once',()=>{
 const policy=createMotionPolicy(true),calls=[];let stopNew
 const stop=policy.subscribe(on=>{if(!on)stopNew=policy.subscribe(value=>calls.push(value))})
 policy.setEnabled(false);assert.deepEqual(calls,[false]);stop();stopNew()
})
test('a disposed motion scope rejects late observer callbacks and cleanup is idempotent',()=>{
 const policy=createMotionPolicy(true),calls=[];let notify,cleanups=0
 const scope=createMotionScope(policy,fn=>{notify=fn;return ()=>{cleanups++}},s=>calls.push(s.allowed))
 notify(true);scope.dispose();scope.dispose();notify(false);notify(true);policy.setEnabled(false)
 assert.deepEqual(calls,[false,true]);assert.equal(cleanups,1);assert.equal(scope.allowed,false)
})
test('cancelled frame cannot consume newer queued work or remove its registration',()=>{
 let id=0;const frames=new Map(),calls=[]
 const queue=createFrameQueue(fn=>{frames.set(++id,fn);return id},()=>{})
 const cb=t=>calls.push(t),first=queue.request(cb);first()
 const second=queue.request(cb);first();frames.get(1)(10)
 assert.deepEqual(calls,[]);frames.get(2)(20);assert.deepEqual(calls,[20]);second()
 const third=queue.request(cb),fourth=queue.request(cb);third();frames.get(3)(30)
 assert.deepEqual(calls,[20,30]);fourth()
})
test('a queued tick from an old visibility generation cannot run after stop or resume',()=>{
 const callbacks=[];let calls=0
 const ticker=createVisibleTicker(()=>calls++,fn=>{callbacks.push(fn);return callbacks.length},()=>{})
 ticker.setVisible(true);ticker.setVisible(false);callbacks[0]();assert.equal(calls,1)
 ticker.setVisible(true);callbacks[0]();callbacks[1]();assert.equal(calls,3);ticker.setVisible(false)
})
function withViewport(run){
 const originalDocument=globalThis.document,originalObserver=globalThis.IntersectionObserver
 const attributes=new Set(),observers=[];let listeners=0
 const doc=new EventTarget();doc.hidden=false;doc.documentElement={setAttribute:name=>attributes.add(name),removeAttribute:name=>attributes.delete(name)}
 const add=doc.addEventListener.bind(doc),remove=doc.removeEventListener.bind(doc)
 doc.addEventListener=(...args)=>{listeners++;add(...args)};doc.removeEventListener=(...args)=>{listeners--;remove(...args)}
 globalThis.document=doc
 globalThis.IntersectionObserver=class{
  constructor(callback){this.callback=callback;this.targets=new Set();this.disconnected=false;observers.push(this)}
  observe(target){this.targets.add(target)}
  unobserve(target){this.targets.delete(target)}
  disconnect(){this.targets.clear();this.disconnected=true}
  emit(target,isIntersecting=true){this.callback([{target,isIntersecting}])}
 }
 try{run({doc,observers,attributes,listenerCount:()=>listeners})}
 finally{globalThis.document=originalDocument;globalThis.IntersectionObserver=originalObserver}
}
test('viewport subscriptions survive duplicate callback registrations, stale cleanup and observer replacement',()=>withViewport(({observers,listenerCount})=>{
 const target={},calls=[],cb=v=>calls.push(v)
 const first=observeCounterVisibility(target,cb),second=observeCounterVisibility(target,cb)
 let third
 try{
  assert.equal(observers.length,1);assert.equal(listenerCount(),1)
  first();first();observers[0].emit(target);assert.deepEqual(calls,[true])
  second();assert.equal(listenerCount(),0);assert.equal(observers[0].disconnected,true)
  third=observeCounterVisibility(target,cb);second();observers[0].emit(target)
  assert.deepEqual(calls,[true]);observers[1].emit(target);assert.deepEqual(calls,[true,true])
 }finally{first();second();third?.()}
 assert.equal(listenerCount(),0)
}))
test('stale cleanup for the same modal surface cannot release the current owner',()=>withViewport(({attributes})=>{
 const surface={contains:()=>true}
 const first=restrictMotionTo(surface),second=restrictMotionTo(surface)
 try{first();assert.equal(attributes.has('data-motion-covered'),true)}
 finally{second();first()}
 assert.equal(attributes.has('data-motion-covered'),false)
}))
