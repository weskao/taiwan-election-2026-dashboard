import test from 'node:test'
import assert from 'node:assert/strict'
import * as traffic from '../src/domain/traffic.ts'

const site='https://weskao.github.io/taiwan-election-2026-dashboard/#/overview'
const currentBuild={production:true,href:site,configured:true}
const reviewAndChoice={releaseApproved:true,optedIn:true}

test('a production deployment with complete Firebase settings ships with traffic collection disabled',()=>{
 assert.equal(traffic.shouldCollectTraffic(currentBuild,traffic.trafficReleasePolicy),false)
})

test('optional traffic requires independent approval and an affirmative choice',()=>{
 assert.equal(traffic.shouldCollectTraffic(currentBuild,{releaseApproved:false,optedIn:true}),false)
 assert.equal(traffic.shouldCollectTraffic(currentBuild,{releaseApproved:true,optedIn:false}),false)
 assert.equal(traffic.shouldCollectTraffic(currentBuild,reviewAndChoice),true)
})

test('approval and user choice cannot enable traffic outside a configured production deployment',()=>{
 assert.equal(traffic.shouldCollectTraffic({...currentBuild,configured:false},reviewAndChoice),false)
 assert.equal(traffic.shouldCollectTraffic({...currentBuild,production:false},reviewAndChoice),false)
 assert.equal(traffic.shouldCollectTraffic({...currentBuild,href:'http://localhost:4173/'},reviewAndChoice),false)
 assert.equal(traffic.shouldCollectTraffic({...currentBuild,href:'invalid'},reviewAndChoice),false)
})

test('the dormant server callable refuses collection before authentication or writes',async()=>{
 const {trafficWritesEnabled}=await import('../functions/traffic-policy.mjs')
 const {readFileSync}=await import('node:fs')
 const callable=readFileSync(new URL('../functions/index.mjs',import.meta.url),'utf8')
 assert.equal(trafficWritesEnabled,false)
 assert.ok(callable.indexOf('if(!trafficWritesEnabled)')>0)
 assert.ok(callable.indexOf('if(!trafficWritesEnabled)')<callable.indexOf('db.runTransaction'))
})
