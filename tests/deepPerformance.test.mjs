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
test('large expansion yields between bounded batches and cancels remaining work',()=>{
 assert.equal(typeof perf.renderBatches,'function')
 const items=Array.from({length:11},(_,i)=>i),queue=new Set(),rendered=[]
 const cancel=perf.renderBatches(items,4,fn=>{queue.add(fn);return ()=>queue.delete(fn)},batch=>rendered.push(...batch))
 assert.deepEqual(rendered,[0,1,2,3]);assert.equal(queue.size,1)
 const frame=[...queue][0];queue.delete(frame);frame()
 assert.deepEqual(rendered,[0,1,2,3,4,5,6,7]);assert.equal(queue.size,1)
 cancel();assert.equal(queue.size,0)
})
test('idle prefetch skips hidden, data-saver, slow connections and already-loaded routes',()=>{
 assert.equal(typeof perf.prefetchTarget,'function')
 const candidates=['/council','/mayor'],loaded=new Set(['/council'])
 assert.equal(perf.prefetchTarget(candidates,loaded,false),'/mayor')
 assert.equal(perf.prefetchTarget(candidates,loaded,true),undefined)
 assert.equal(perf.prefetchTarget(candidates,loaded,false,{saveData:true}),undefined)
 assert.equal(perf.prefetchTarget(candidates,loaded,false,{effectiveType:'2g'}),undefined)
 assert.equal(perf.prefetchTarget(candidates,new Set(candidates),false),undefined)
})

test('pending cache writes can flush on page exit without replaying stale idle callbacks',()=>{
 const queue=[],writes=[]
 const enqueue=perf.latestTask(fn=>queue.push(fn),value=>writes.push(value))
 enqueue(1);enqueue(2)
 assert.equal(typeof enqueue.flush,'function')
 enqueue.flush();assert.deepEqual(writes,[2])
 enqueue(3);queue.shift()();assert.deepEqual(writes,[2])
 queue.shift()();assert.deepEqual(writes,[2,3])
 enqueue.flush();assert.deepEqual(writes,[2,3])
})
test('an obsolete observer callback cannot consume a new registration',()=>{
 const callbacks=[],calls=[]
 const subscribe=perf.createFirstEntryObserver(fn=>{callbacks.push(fn);return {observe(){},unobserve(){},disconnect(){}}})
 const target={};const stop=subscribe(target,()=>calls.push('old'));stop()
 subscribe(target,()=>calls.push('new'))
 callbacks[0]([{target,isIntersecting:true}]);assert.deepEqual(calls,[])
 callbacks[1]([{target,isIntersecting:true}]);assert.deepEqual(calls,['new'])
})

test('stale observer cleanup cannot remove a replacement registration',()=>{
 let callback;const target={},other={},calls=[]
 const subscribe=perf.createFirstEntryObserver(fn=>{callback=fn;return {observe(){},unobserve(){},disconnect(){}}})
 subscribe(other,()=>{})
 const old=subscribe(target,()=>calls.push('old'))
 const current=subscribe(target,()=>calls.push('new'))
 old()
 callback([{target,isIntersecting:true}])
 assert.deepEqual(calls,['new'])
 current()
})

test('user-requested batches finish without animation frames and cancel pending work',async()=>{
 assert.equal(typeof perf.scheduleRenderBatch,'function')
 const rows=Array.from({length:101},(_,i)=>i),rendered=[]
 await new Promise(resolve=>{
  perf.renderBatches(rows,12,perf.scheduleRenderBatch,batch=>{
   rendered.push(...batch)
   if(rendered.length===rows.length)resolve()
  })
 })
 assert.deepEqual(rendered,rows)
 let called=false
 const stop=perf.scheduleRenderBatch(()=>{called=true});stop()
 await new Promise(resolve=>setTimeout(resolve,30))
 assert.equal(called,false)
})

test('visible ticker stops background timers and runs only one catch-up on return',()=>{
 let id=0,calls=0
 const timers=new Map()
 const ticker=perf.createVisibleTicker(()=>calls++,fn=>{timers.set(++id,fn);return id},n=>timers.delete(n))
 ticker.setVisible(false);assert.equal(timers.size,0);assert.equal(calls,0)
 ticker.setVisible(true);assert.equal(timers.size,1);assert.equal(calls,1)
 ticker.setVisible(true);assert.equal(calls,1)
 ticker.setVisible(false);assert.equal(timers.size,0)
 ticker.setVisible(true);assert.equal(timers.size,1);assert.equal(calls,2)
 ticker.setVisible(false);assert.equal(timers.size,0)
})
test('a paced shared animation queue caps high-refresh mobile work without losing callbacks',()=>{
 let id=0
 const frames=new Map(),calls=[]
 const q=perf.createFrameQueue(fn=>{frames.set(++id,fn);return id},n=>frames.delete(n),()=>32)
 const tick=t=>{const [n,fn]=frames.entries().next().value;frames.delete(n);fn(t)}
 const animate=t=>{calls.push(t);if(t<64)q.request(animate)}
 q.request(animate)
 for(const t of [0,8,16,24,32,40,48,56,64])tick(t)
 assert.deepEqual(calls,[0,32,64]);assert.equal(frames.size,0)
 q.request(animate);tick(65);assert.equal(calls.at(-1),65)
})

test('one motion policy notifies scopes only when preference changes and removes disposed subscribers',async()=>{
 const {createMotionPolicy}=await import('../src/lib/motionPolicy.ts')
 const policy=createMotionPolicy(true),a=[],b=[]
 const stop=policy.subscribe(on=>a.push(on));policy.subscribe(on=>b.push(on))
 assert.equal(policy.enabled,true)
 policy.setEnabled(true);policy.setEnabled(false);policy.setEnabled(false)
 assert.deepEqual(a,[true,false]);assert.deepEqual(b,[true,false])
 stop();policy.setEnabled(true)
 assert.deepEqual(a,[true,false]);assert.deepEqual(b,[true,false,true])
})
test('scoped motion settles when hidden or disabled, without replaying on return',async()=>{
 const {createMotionPolicy,createMotionScope}=await import('../src/lib/motionPolicy.ts')
 const policy=createMotionPolicy(true),changes=[]
 let visibility
 const scope=createMotionScope(policy,fn=>{visibility=fn;return ()=>{visibility=undefined}},s=>changes.push([s.enabled,s.visible,s.allowed]))
 assert.equal(scope.allowed,false)
 visibility(true);assert.equal(scope.allowed,true)
 policy.setEnabled(false);assert.equal(scope.allowed,false)
 visibility(false);policy.setEnabled(true);assert.equal(scope.allowed,false)
 visibility(true);assert.equal(scope.allowed,true)
 scope.dispose();assert.equal(visibility,undefined)
 const before=changes.length;policy.setEnabled(false);assert.equal(changes.length,before)
 assert.deepEqual(changes,[[true,false,false],[true,true,true],[false,true,false],[false,false,false],[true,false,false],[true,true,true]])
})

test('candidate search normalizes once and retains translated aliases',async()=>{
 const {indexPeople,filterPeople}=await import('../src/domain/peopleSearch.ts')
 const rows=[['台中市','第1選舉區','Alice',0,10,60,''],['臺北市','第2選舉區','Bob',1,8,40,'']]
 const entries=indexPeople(rows,'vote','en',p=>[p[0]==='台中市'?'Taichung':'Taipei'])
 assert.equal(entries[0].search,'臺中市 第1選舉區 alice taichung')
 assert.deepEqual(filterPeople(entries,'  TAICHUNG ','all','all'),[rows[0]])
 assert.deepEqual(filterPeople(entries,'台中市','all','all'),[rows[0]])
})
