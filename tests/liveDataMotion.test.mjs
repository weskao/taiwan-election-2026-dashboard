import test from 'node:test'
import assert from 'node:assert/strict'
import {canAnimateUpdate, interpolateNumber, rankOffset} from '../src/lib/liveNumber.ts'

test('only changed finite values in a visible enabled view animate',()=>{
 assert.equal(canAnimateUpdate(120,150,true,true),true)
 assert.equal(canAnimateUpdate(150,120,true,true),true)
 for(const args of [[120,120,true,true],[120,150,false,true],[120,150,true,false],[NaN,150,true,true],[120,Infinity,true,true]])assert.equal(canAnimateUpdate(...args),false)
})
test('live updates start at the current value and settle exactly without overshoot',()=>{
 assert.equal(interpolateNumber(120,150,0),120)
 assert.ok(interpolateNumber(120,150,.5)>120&&interpolateNumber(120,150,.5)<150)
 assert.ok(interpolateNumber(150,120,.5)>120&&interpolateNumber(150,120,.5)<150)
 assert.equal(interpolateNumber(120,150,1),150)
 assert.equal(interpolateNumber(120,150,2),150)
})

test('rank motion is small, visible-only and disabled for unchanged order',()=>{
 assert.equal(rankOffset(2,1,true,true),8)
 assert.equal(rankOffset(1,2,true,true),-8)
 assert.equal(rankOffset(2,2,true,true),0)
 assert.equal(rankOffset(2,1,false,true),0)
 assert.equal(rankOffset(2,1,true,false),0)
})
