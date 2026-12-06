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
