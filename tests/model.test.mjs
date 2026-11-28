import test from 'node:test'
import assert from 'node:assert/strict'
import {isLens,majorityParty,seatCounts,totals,validInterval} from '../src/domain/model.ts'
const row=['Example',10,[2,3,0,1],[3,4,1,2],'',0,'example',0,0]
test('unconfirmed seats stay separate',()=>assert.deepEqual(seatCounts(row,2),[2,3,0,1,4]))
test('projected seats remain independent',()=>assert.deepEqual(seatCounts(row,3),[3,4,1,2,0]))
test('reject impossible counts',()=>assert.throws(()=>seatCounts(['Example',2,[3,0,0,0],[3,0,0,0],'',0,'x',0,0],2)))
test('aggregate without reweighting',()=>assert.deepEqual(totals([row,row],2),[4,6,0,2,8]))
test('valid refresh intervals',()=>{for(const n of [0,30,60,3600])assert.equal(validInterval(n),true);for(const n of [-1,1,29,30.5,3601,NaN])assert.equal(validInterval(n),false)})

test('confirmed count cannot exceed projected count for a party',()=>assert.throws(()=>seatCounts(['Example',10,[4,1,0,0],[3,4,0,0],'',0,'example',0,0],2)))

test('majority party picks the largest category and treats ties as pending',()=>{
 assert.equal(majorityParty([2,5,1,0,2]),1)
 assert.equal(majorityParty([1,1,0,0,8]),4)
 assert.equal(majorityParty([4,4,1,0,0]),4)
})
test('lens guard accepts only known lenses',()=>{for(const v of ['all','council','mayor'])assert.equal(isLens(v),true);for(const v of ['',undefined,'Mayor',['mayor']])assert.equal(isLens(v),false)})
