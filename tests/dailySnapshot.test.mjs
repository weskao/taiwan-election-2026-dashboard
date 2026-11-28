import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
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
