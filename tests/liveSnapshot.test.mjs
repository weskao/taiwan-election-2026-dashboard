import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as policy from '../src/domain/updatePolicy.ts'
import * as worker from '../relay/worker.ts'
const day=Date.parse('2026-11-28T18:00:00+08:00')
const config=JSON.parse(readFileSync(new URL('../config/sources.json',import.meta.url)))
const snapshot=JSON.parse(readFileSync(new URL('../public/data/cec.json',import.meta.url)))
test('live mode is exclusive to the configured Taiwan election day',()=>{
 assert.equal(policy.isElectionDay(day),true)
 assert.equal(policy.isElectionDay(day-86400000),false)
 assert.equal(policy.isElectionDay(day+86400000),false)
 assert.equal(policy.defaultRefreshSeconds(day-86400000),3600)
 assert.equal(policy.defaultRefreshSeconds(day),60)
 assert.equal(policy.defaultRefreshSeconds(day+86400000),3600)
})
test('a round prioritizes mayors and rotates council districts within the subrequest budget',()=>{
 const seen=new Set()
 let cursor=0
 for(let i=0;i<12;i++){
  const batch=worker.liveBatch(cursor)
  assert.equal(batch.keys.filter(k=>k.startsWith('mayor-')).length,22)
  assert.ok(batch.keys.length<=48)
  batch.keys.filter(k=>k.startsWith('council-')).forEach(k=>seen.add(k))
  cursor=batch.cursor
 }
 assert.equal(seen.size,221)
})
test('bounded collection never exceeds configured concurrent requests',async()=>{
 let active=0,max=0
 await worker.mapBounded(Array.from({length:23},(_,i)=>i),4,async()=>{
  active++;max=Math.max(max,active)
  await new Promise(r=>setTimeout(r,1));active--
 })
 assert.equal(max,4)
})
test('snapshot reads never trigger collection and concurrent ticks share one round',async()=>{
 let calls=0
 const data=new Map([['live-state',{snapshot,cursor:0,lastAttempt:0,failures:0,blockedUntil:0}]])
 const storage={get:async k=>data.get(k),put:async(k,v)=>{data.set(k,structuredClone(v))}}
 const collector=async()=>{calls++;await new Promise(r=>setTimeout(r,5));return {snapshot:{...snapshot,collectedAt:new Date(day).toISOString()},successes:1,failed:0,cursor:24}}
 const object=new worker.LiveSnapshot({storage},{},collector,()=>day)
 const read=()=>object.fetch(new Request('https://internal/snapshot'))
 assert.equal((await read()).status,200)
 assert.equal(calls,0)
 await Promise.all([object.tick(),object.tick(),object.tick()])
 await object.tick()
 assert.equal(calls,1)
})
test('repeated collection failure opens a persisted circuit and retains the last snapshot',async()=>{
 let now=day,calls=0
 const data=new Map([['live-state',{snapshot,cursor:0,lastAttempt:0,failures:0,blockedUntil:0}]])
 const storage={get:async k=>data.get(k),put:async(k,v)=>{data.set(k,structuredClone(v))}}
 const collector=async()=>{calls++;throw Error('upstream unavailable')}
 let object=new worker.LiveSnapshot({storage},{},collector,()=>now)
 for(let i=0;i<3;i++){await object.tick();now+=60000}
 object=new worker.LiveSnapshot({storage},{},collector,()=>now)
 await object.tick()
 assert.equal(calls,3)
 const response=await object.fetch(new Request('https://internal/snapshot'))
 assert.equal(response.status,200)
 assert.equal(response.headers.get('X-Snapshot-Stale'),'1')
 assert.deepEqual(await response.json(),snapshot)
})
test('worker denies live reads outside election day and rate-limited callers',async()=>{
 const request=new Request('https://worker.test/api/snapshot')
 let forwarded=0
 const env={RATE_LIMIT:{limit:async()=>({success:false})},LIVE:{idFromName:()=>1,get:()=>({fetch:async()=>{forwarded++;return new Response('{}')}})}}
 assert.equal((await worker.serveLive(request,env,day+86400000)).status,403)
 assert.equal((await worker.serveLive(request,env,day)).status,429)
 assert.equal(forwarded,0)
})
test('live failure cooldown prevents repeated browser worker requests',()=>{
 const gate=worker.createLiveGate(60000,300000)
 assert.equal(gate.allow(day),true)
 gate.failed(day)
 assert.equal(gate.allow(day+60000),false)
 assert.equal(gate.allow(day+300000),true)
})

test('a partial live snapshot cannot replace newer or missing saved observations',async()=>{
 const {mergeValidSnapshots}=await import('../src/domain/snapshotValidation.ts')
 const code=Object.keys(snapshot.mayors)[0],district=Object.keys(snapshot.council)[0]
 const old=structuredClone(snapshot),fresh={schemaVersion:1,collectedAt:new Date(Date.parse(snapshot.collectedAt)+3600000).toISOString(),mayors:{},council:{},failedKeys:[],history:[]}
 old.mayors[code].collectedAt='2026-11-29T04:00:00Z'
 fresh.mayors[code]={...old.mayors[code],collectedAt:'2026-11-29T03:00:00Z'}
 const merged=mergeValidSnapshots([fresh,old])
 assert.deepEqual(merged.mayors[code],old.mayors[code])
 assert.deepEqual(merged.council[district],old.council[district])
 assert.equal(merged.collectedAt,fresh.collectedAt)
})
test('live loader falls back after quota or stale response, and skips live outside election day',async()=>{
 const {loadWithLiveFallback}=await import('../src/domain/liveFallback.ts')
 let live=0,daily=0
 const fail=async()=>{live++;throw Error('HTTP 429')}
 const fallback=async()=>{daily++;return {snapshot}}
 const a=await loadWithLiveFallback(true,fail,fallback)
 assert.equal(a.snapshot,snapshot)
 assert.match(String(a.fallbackError),/429/)
 const b=await loadWithLiveFallback(false,fail,fallback)
 assert.equal(b.snapshot,snapshot)
 assert.equal(b.fallbackError,undefined)
 assert.equal(live,1);assert.equal(daily,2)
})
test('public traffic metrics are validated and visits only increment once per inactivity window',async()=>{
 const {nextVisit}=await import('../functions/traffic-policy.mjs')
 const {validMetrics}=await import('../src/domain/traffic.ts')
 const time=Date.parse('2026-11-29T06:00:00+08:00')
 assert.deepEqual(nextVisit(undefined,time),{write:true,increment:true})
 assert.deepEqual(nextVisit(time-30000,time),{write:false,increment:false})
 assert.deepEqual(nextVisit(time-120000,time),{write:true,increment:false})
 assert.deepEqual(nextVisit(time-1800000,time),{write:true,increment:true})
 assert.deepEqual(validMetrics({online:3,totalVisits:123,updatedAt:time}),{online:3,totalVisits:123,updatedAt:time})
 assert.equal(validMetrics({online:-1,totalVisits:123,updatedAt:time}),undefined)
 assert.equal(validMetrics({online:4,totalVisits:3,updatedAt:time}),undefined)
})
test('traffic is counted only on the production build of the published site',async()=>{
 const {countsTraffic}=await import('../src/domain/traffic.ts')
 const site='https://weskao.github.io/taiwan-election-2026-dashboard/'
 assert.equal(countsTraffic(true,site+'#/overview?lens=all'),true)
 assert.equal(countsTraffic(true,site+'index.html#/people'),true)
 assert.equal(countsTraffic(false,site+'#/overview'),false)
 assert.equal(countsTraffic(true,'http://localhost:4173/#/overview'),false)
 assert.equal(countsTraffic(true,'http://weskao.github.io/taiwan-election-2026-dashboard/'),false)
 assert.equal(countsTraffic(true,'https://weskao.github.io/other-project/'),false)
 assert.equal(countsTraffic(true,'https://weskao.github.io/taiwan-election-2026-dashboard-staging/'),false)
})

test('edited live settings cannot exceed platform safety caps',()=>{
 assert.equal(worker.liveBatch(0,999).keys.length,48)
 assert.equal(worker.liveBatch(0,0).keys.length,22)
 assert.equal(worker.collectionLimits({batchSize:999,concurrency:99,roundTimeoutSeconds:999}).concurrency,4)
 assert.equal(worker.collectionLimits({batchSize:999,concurrency:99,roundTimeoutSeconds:999}).roundTimeoutSeconds,45)
})

test('the CEC results window opens only at the verified Taipei voting cutoff',()=>{
 const close=Date.parse('2026-11-28T16:00:00+08:00')
 assert.equal(policy.isLiveResultWindow(close-1),false)
 assert.equal(policy.isLiveResultWindow(close),true)
 assert.equal(policy.isLiveResultWindow(Date.parse('2026-11-29T00:00:00+08:00')),false)
 assert.equal(policy.defaultRefreshSeconds(close-1),3600)
 assert.equal(policy.defaultRefreshSeconds(close),60)
 assert.equal(policy.shouldCollectScheduled(close-1,null),false)
 assert.equal(policy.shouldCollectScheduled(close,null),true)
 assert.equal(policy.mayCollectElectionResults(Date.parse('2026-11-27T19:00:00+08:00')),false)
 for(const invalid of [
  {...config.election,votingCutoff:undefined},{...config.election,votingCutoff:'24:00'},{...config.election,utcOffsetMinutes:0},
  {...config.election,date:'2026-02-30'},{...config.election,votingCutoff:'16:0'},
 ])assert.equal(policy.mayCollectElectionResults(close+1,invalid),false)
 assert.equal(policy.mayCollectElectionResults(NaN),false)
 assert.equal(policy.mayCollectElectionResults(close+86400000),true)
 assert.equal(policy.mayCollectElectionResults(close,{...config.election,votingCutoff:'17:00'}),false)
})

test('pre-cutoff relay paths do not fetch or modify state',async()=>{
 const before=Date.parse('2026-11-28T15:59:59+08:00')
 const real=globalThis.fetch
 let fetched=0,touched=0
 try{
  globalThis.fetch=async()=>{fetched++;return new Response(null,{status:503})}
  const result=await worker.collect(snapshot,4,before)
  assert.deepEqual(result,{snapshot,successes:0,failed:0,cursor:4})
 }finally{globalThis.fetch=real}
 const storage={get:async()=>{touched++;return {snapshot}},put:async()=>{touched++}}
 const object=new worker.LiveSnapshot({storage},{},async()=>{fetched++;throw Error('unexpected collection')},()=>before)
 await object.tick()
 const direct=await object.fetch(new Request('https://internal/snapshot'))
 assert.equal(direct.status,403)
 assert.equal(direct.headers.get('Cache-Control'),'no-store')
 const env={RATE_LIMIT:{limit:async()=>{touched++;return {success:true}}}}
 const publicResponse=await worker.serveLive(new Request('https://worker.test/api/snapshot'),env,before)
 assert.equal(publicResponse.status,403)
 assert.equal(publicResponse.headers.get('Cache-Control'),'no-store')
 assert.equal(fetched,0)
 assert.equal(touched,0)
})
