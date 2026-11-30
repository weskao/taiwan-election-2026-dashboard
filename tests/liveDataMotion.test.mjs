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

test('district preview ranks only candidates in the selected district and breaks ties by ballot number',async()=>{
 const {districtVoteLeaders}=await import('../src/domain/councilResults.ts')
 const a={number:3,votes:100},b={number:1,votes:100},c={number:2,votes:90}
 const districts=[{district:1,result:{people:[a,b,c]}},{district:2,result:{people:[{number:1,votes:9999}]}}]
 assert.deepEqual(districtVoteLeaders(districts,1),[b,a])
 assert.deepEqual(districtVoteLeaders(districts,2),districts[1].result.people)
 assert.deepEqual(districtVoteLeaders(districts,99),[])
 const next=[{district:1,result:{people:[a,b,{...c,votes:120}]}},districts[1]]
 assert.deepEqual(districtVoteLeaders(next,1).map(p=>p.number),[2,1])
})
test('refresh cues require changed content in the same visible scope with motion enabled',async()=>{
 const {shouldCue}=await import('../src/lib/liveNumber.ts')
 assert.equal(shouldCue('A','A','10','11',true,true),true)
 for(const args of [['A','B','10','11',true,true],['A','A','10','10',true,true],['A','A','10','11',false,true],['A','A','10','11',true,false]])assert.equal(shouldCue(...args),false)
})

test('a settled reveal is irreversible and never starts in a hidden document',async()=>{
 const {nextRevealState}=await import('../src/lib/liveNumber.ts')
 assert.equal(nextRevealState('waiting',true,false,true),'entered')
 assert.equal(nextRevealState('waiting',false,false,false),'settled')
 assert.equal(nextRevealState('waiting',true,true,false),'settled')
 assert.equal(nextRevealState('settled',true,false,true),'settled')
 assert.equal(nextRevealState('entered',false,false,false),'settled')
 assert.equal(nextRevealState('entered',true,false,true),'entered')
})

test('column scale retains headroom for small changes and adapts to larger changes',async()=>{
 const {nextColumnScale}=await import('../src/lib/liveNumber.ts')
 assert.equal(nextColumnScale([0,0]),4)
 assert.equal(nextColumnScale([91,12]),120)
 assert.equal(nextColumnScale([96,12],120),120)
 assert.equal(nextColumnScale([121,12],120),160)
 assert.equal(nextColumnScale([30,12],160),40)
 assert.equal(nextColumnScale([919,0]),1200)
})

test('large incoming rankings retain correct top two without mutating official rows',async()=>{
 const {districtVoteLeaders}=await import('../src/domain/councilResults.ts')
 const people=Array.from({length:2000},(_,i)=>({number:i+1,votes:i%30}))
 const before=people.map(p=>p.number)
 const expected=[...people].sort((a,b)=>b.votes-a.votes||a.number-b.number).slice(0,2)
 assert.deepEqual(districtVoteLeaders([{district:1,result:{people}}],1),expected)
 assert.deepEqual(people.map(p=>p.number),before)
})
