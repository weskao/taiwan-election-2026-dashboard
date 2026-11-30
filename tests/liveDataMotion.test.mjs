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

test('manual refresh feedback distinguishes actual changes, unchanged checks, partial and unavailable data',async()=>{
 const {refreshFeedback}=await import('../src/domain/refreshFeedback.ts')
 const changes={mayors:2,districts:3,counties:2,history:true}
 assert.deepEqual(refreshFeedback(changes,true,false),{state:'changed',...changes})
 assert.deepEqual(refreshFeedback(changes,true,true),{state:'partial',...changes})
 const empty={mayors:0,districts:0,counties:0,history:false}
 assert.deepEqual(refreshFeedback(empty,true,false),{state:'unchanged',...empty})
 assert.deepEqual(refreshFeedback(empty,false,false),{state:'failed',...empty})
 assert.deepEqual(refreshFeedback(empty,true,true),{state:'failed',...empty})
 assert.equal(refreshFeedback({...empty,history:true},true,false).state,'changed')
})

test('vote gap requires two distinct valid candidates in the same race and keeps pair identity through a rank swap',async()=>{
 const {voteGap}=await import('../src/domain/voteGap.ts')
 const a={id:'甲|0',name:'甲',votes:120000,rate:60},b={id:'乙|1',name:'乙',votes:80000,rate:40}
 assert.deepEqual(voteGap('3',[a,b]),{votes:40000,points:20,identity:JSON.stringify(['3',...[a.id,b.id].sort()])})
 assert.deepEqual(voteGap('3',[b,a]),voteGap('3',[a,b]))
 assert.equal(voteGap('3',[a,{...b,votes:120000}]).votes,0)
 assert.notEqual(voteGap('3',[a,b]).identity,voteGap('8',[a,b]).identity)
 assert.notEqual(voteGap('3',[a,b]).identity,voteGap('3',[a,{...b,id:'丙|2'}]).identity)
 for(const candidates of [[a],[a,{...b,name:'—'}],[a,{...b,votes:null}],[a,{...b,votes:-1}],[a,{...b,id:a.id}],[a,b,{...b,id:'c'}]])assert.equal(voteGap('3',candidates),null)
 assert.equal(voteGap('3',[{...a,votes:0,rate:0},{...b,votes:0,rate:0}]).votes,0)
})
