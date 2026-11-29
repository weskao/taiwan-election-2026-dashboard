import test from 'node:test'
import assert from 'node:assert/strict'
import * as comparison from '../scripts/profile-summary.mjs'
const sample=(project,ms,long)=>({project,fixtureBytes:417121,coldDirectoryMs:ms,snapshots:1,maps:1,samples:[{cycle:2,route:'people',ms,domNodes:100,workers:0}],diagnostics:{maxLongTaskMs:long,longTaskCount:long===null?null:2,heapBytes:null}})
test('profile summary compares medians of repeated samples and preserves unsupported metrics',()=>{
 assert.equal(typeof comparison.compareProfiles,'function')
 const baseline=[sample('desktop',100,90),sample('desktop',300,70),sample('desktop',200,80),sample('iPhone WebKit',400,null)]
 const candidate=[sample('desktop',50,40),sample('desktop',150,50),sample('desktop',100,60),sample('iPhone WebKit',300,null)]
 const result=comparison.compareProfiles(baseline,candidate)
 assert.deepEqual(result.desktop.coldDirectoryMs,{baseline:200,candidate:100,deltaPercent:-50})
 assert.deepEqual(result.desktop.maxLongTaskMs,{baseline:80,candidate:50,deltaPercent:-37.5})
 assert.deepEqual(result['iPhone WebKit'].maxLongTaskMs,{baseline:null,candidate:null,deltaPercent:null})
 assert.equal(result.desktop.warmRoutes.people.candidate,100)
})
test('profile summary refuses different fixtures or missing matching samples',()=>{
 const base=sample('desktop',100,90)
 assert.throws(()=>comparison.compareProfiles([base],[{...base,fixtureBytes:2}]),/fixture/i)
 assert.throws(()=>comparison.compareProfiles([base],[sample('Android',100,90)]),/project/i)
})
