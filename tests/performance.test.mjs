import test from 'node:test'
import assert from 'node:assert/strict'
import {totals} from '../src/domain/model.ts'
import * as council from '../src/domain/councilResults.ts'

test('national totals validate and read each county only once per calculation',()=>{
 let reads=0
 const row=new Proxy(['Example',10,[2,3,0,1],[3,4,1,2],'',0,'example',0,0],{get(target,key){if(key==='1')reads++;return Reflect.get(target,key)}})
 assert.deepEqual(totals([row],2),[2,3,0,1,4])
 assert.ok(reads<=3, 'seat total was read '+reads+' times')
})
const sample={seats:1,sent:1,total:1,marked:true,people:[{number:1,name:'A',party:0,partyLabel:'A',votes:10,rate:100,status:'elected'}]}
test('unchanged district data keeps its identity across daily snapshots',()=>{
 assert.equal(council.reconcileCouncilResult(sample,structuredClone(sample)),sample)
})
test('a changed vote, marker or progress must not reuse stale district data',()=>{
 for(const change of [r=>r.people[0].votes++,r=>r.people[0].status='pending',r=>r.sent=0]){
  const next=structuredClone(sample);change(next)
  assert.equal(council.reconcileCouncilResult(sample,next),next)
 }
})

test('candidate pagination caps rendered rows and clamps after filtering',async()=>{
 const {pageWindow}=await import('../src/domain/model.ts')
 const rows=Array.from({length:1493},(_,i)=>i)
 assert.deepEqual(pageWindow(rows,1,100),{page:1,pages:15,items:rows.slice(0,100)})
 assert.deepEqual(pageWindow(rows,99,100),{page:15,pages:15,items:rows.slice(1400)})
 assert.deepEqual(pageWindow([],15,100),{page:1,pages:1,items:[]})
})
test('automatic refresh runs only when visible, due, enabled and idle',async()=>{
 const {shouldAutoRefresh}=await import('../src/domain/model.ts')
 assert.equal(shouldAutoRefresh(60,1000,1000,false,false),true)
 assert.equal(shouldAutoRefresh(60,1000,1000,false,true),false)
 assert.equal(shouldAutoRefresh(60,1000,1000,true,false),false)
 assert.equal(shouldAutoRefresh(0,1000,1000,false,false),false)
 assert.equal(shouldAutoRefresh(60,1001,1000,false,false),false)
})

test('unchanged directory rows survive progress-only snapshots and reuse unaffected identities',()=>{
 const a=['臺中市','第1選舉區','甲',0,120,60,'待確認'],b=['臺中市','第1選舉區','乙',1,80,40,'待確認']
 const previous=[a,b]
 assert.equal(council.reconcilePeopleRows(previous,structuredClone(previous)),previous)
 const next=[structuredClone(a),[...b.slice(0,4),95,40,'待確認']]
 const rows=council.reconcilePeopleRows(previous,next)
 assert.notEqual(rows,previous)
 assert.equal(rows[0],a);assert.equal(rows[1],next[1])
 assert.deepEqual(council.reconcilePeopleRows(previous,[b,a]),[b,a])
 assert.deepEqual(council.reconcilePeopleRows(previous,[]),[])
})
