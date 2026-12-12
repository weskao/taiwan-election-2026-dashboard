import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { upstream, cecCodes, councilDistricts } from '../relay/upstreams.ts'

test('all configured result URLs share a replaceable source configuration', () => {
 const config = JSON.parse(readFileSync(new URL('../config/sources.json', import.meta.url)))
 assert.equal(upstream('mayor-0'), new URL(config.cec.mayorPath.replace('{county}', cecCodes[0]), config.cec.baseUrl).href)
 assert.ok(councilDistricts.length > 0)
})

test('the browser uses one static snapshot instead of upstream requests', () => {
 const store = readFileSync(new URL('../src/stores/election.ts', import.meta.url), 'utf8')
 assert.doesNotMatch(store, /fetchSource\(/)
 assert.match(store, /loadCecSnapshot/)
})

test('daily snapshot has an explicit schema and never invents a collection timestamp', () => {
 const snapshot = JSON.parse(readFileSync(new URL('../public/data/cec.json', import.meta.url)))
 assert.equal(snapshot.schemaVersion, 1)
 assert.ok(snapshot.collectedAt === null || Number.isFinite(Date.parse(snapshot.collectedAt)))
 assert.equal(typeof snapshot.mayors, 'object')
 assert.equal(typeof snapshot.council, 'object')
})

test('snapshot validation rejects malformed records before changing any reactive state',async()=>{
 const {validateSnapshot}=await import('../src/domain/snapshotValidation.ts')
 const valid=JSON.parse(readFileSync(new URL('../public/data/cec.json',import.meta.url)))
 assert.equal(validateSnapshot(valid),valid)
 const broken=structuredClone(valid)
 const district=Object.values(broken.council)[0]
 district.result.people[0].votes=-1
 assert.throws(()=>validateSnapshot(broken),/error.snapshot/)
 const stale=structuredClone(valid)
 Object.values(stale.mayors)[0].collectedAt='not a date'
 assert.throws(()=>validateSnapshot(stale),/error.snapshot/)
})

test('Taipei election day ends at midnight UTC+8, not UTC midnight',async()=>{
 const {defaultRefreshSeconds,isPostElection,shouldCollectScheduled}=await import('../src/domain/updatePolicy.ts')
 const last=Date.parse('2026-11-28T15:59:59Z'),first=last+1000
 assert.equal(isPostElection(last),false)
 assert.equal(isPostElection(first),true)
 assert.equal(defaultRefreshSeconds(last),60)
 assert.equal(defaultRefreshSeconds(first),3600)
 assert.equal(shouldCollectScheduled(Date.parse('2026-11-29T03:23:00+08:00'),'2026-11-28T21:00:00+08:00'),true)
 assert.equal(shouldCollectScheduled(Date.parse('2026-11-29T04:23:00+08:00'),'2026-11-29T03:23:00+08:00'),false)
 assert.equal(shouldCollectScheduled(Date.parse('2026-11-29T02:23:00+08:00'),null),false)
 assert.equal(shouldCollectScheduled(last,null),true)
})

test('a failed publication uses the newest validated saved snapshot without inventing data',async()=>{
 const {newestValidSnapshot}=await import('../src/domain/snapshotValidation.ts')
 const base=JSON.parse(readFileSync(new URL('../public/data/cec.json',import.meta.url)))
 const old={...base,collectedAt:'2026-11-28T16:00:00Z'}
 const recent={...base,collectedAt:'2026-11-29T00:00:00Z'}
 assert.equal(newestValidSnapshot([old,{schemaVersion:1},recent]),recent)
 assert.equal(newestValidSnapshot([null,{},old]),old)
 assert.equal(newestValidSnapshot([null,{}]),undefined)
})

test('collector rejects an observation that retreats from a completed or further count',async()=>{
 const {mayorRegressed,councilRegressed}=await import('../src/domain/snapshotValidation.ts')
 const done=['A',0,10,50,'B',1,8,40,1,1],counting=['A',0,10,50,'B',1,8,40,0]
 assert.equal(mayorRegressed(done,counting),true)
 assert.equal(mayorRegressed(done,done),false)
 assert.equal(mayorRegressed(counting,done),false)
 assert.equal(councilRegressed({sent:100,total:100},{sent:0,total:100}),true)
 assert.equal(councilRegressed({sent:60,total:100},{sent:60,total:100}),false)
 assert.equal(councilRegressed({sent:0,total:100},{sent:60,total:100}),false)
})

test('only a wholly older post-election collection can retain the snapshot without failing',async()=>{
 const {shouldRetainStaleCollection}=await import('../src/domain/updatePolicy.ts')
 const after=Date.parse('2026-11-29T00:00:00+08:00')
 assert.equal(shouldRetainStaleCollection(after,243,243),true)
 assert.equal(shouldRetainStaleCollection(after,242,243),false)
 assert.equal(shouldRetainStaleCollection(after,0,0),false)
 assert.equal(shouldRetainStaleCollection(after-1,243,243),false)
})

test('manual and scheduled collectors never fetch or replace the static snapshot before cutoff',()=>{
 const snapshotPath=new URL('../public/data/cec.json',import.meta.url)
 const before=readFileSync(snapshotPath)
 const script=new URL('../scripts/collect-cec.mjs',import.meta.url)
 for(const event of ['workflow_dispatch','schedule']){
  const code=`Date.now=()=>Date.parse('2026-11-28T15:59:59.999+08:00')
globalThis.fetch=()=>process.exit(42)
await import(${JSON.stringify(script.href)})`
  const result=spawnSync(process.execPath,['--experimental-strip-types','--input-type=module','--eval',code],{env:{...process.env,GITHUB_EVENT_NAME:event},encoding:'utf8',timeout:5000})
  assert.equal(result.status,0,result.stderr)
  assert.match(result.stdout,/last valid snapshot retained/)
 }
 assert.deepEqual(readFileSync(snapshotPath),before)
})
