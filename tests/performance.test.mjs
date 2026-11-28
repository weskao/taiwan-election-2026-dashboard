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
