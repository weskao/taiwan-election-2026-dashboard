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

test('long tasks are attributed once by their start time and unsupported results stay null',()=>{
 assert.equal(typeof comparison.attributeLongTasks,'function')
 const phases=[{name:'cold',start:0,end:100},{name:'council',start:110,end:250}]
 const tasks=[{startTime:20,duration:80},{startTime:105,duration:60},{startTime:110,duration:100},{startTime:249,duration:70}]
 assert.deepEqual(comparison.attributeLongTasks(tasks,phases),{cold:{count:1,totalMs:80,maxMs:80},council:{count:2,totalMs:170,maxMs:100},unassigned:{count:1,totalMs:60,maxMs:60}})
 assert.equal(comparison.attributeLongTasks(null,phases),null)
})
test('comparison includes last-route DOM counts and worker lifecycle diagnostics',()=>{
 const a=sample('desktop',100,80),b=sample('desktop',50,40)
 a.samples[0].domNodes=200;b.samples[0].domNodes=100
 a.samples[0].workers=1;b.samples[0].workers=0
 const result=comparison.compareProfiles([a],[b]).desktop
 assert.deepEqual(result.warmRouteDomNodes.people,{baseline:200,candidate:100,deltaPercent:-50})
 assert.deepEqual(result.peakCheckpointWorkers,{baseline:1,candidate:0,deltaPercent:-100})
})

test('profile comparison includes layout-shift observations without inventing unsupported values',()=>{
 const a=sample('desktop',100,80),b=sample('desktop',90,70)
 a.diagnostics.layoutShiftScore=.2;b.diagnostics.layoutShiftScore=.1
 assert.deepEqual(comparison.compareProfiles([a],[b]).desktop.layoutShiftScore,{baseline:.2,candidate:.1,deltaPercent:-50})
 assert.deepEqual(comparison.compareProfiles([sample('iPhone WebKit',100,null)],[sample('iPhone WebKit',100,null)])['iPhone WebKit'].layoutShiftScore,{baseline:null,candidate:null,deltaPercent:null})
})
