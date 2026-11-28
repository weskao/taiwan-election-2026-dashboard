import test from 'node:test'
import assert from 'node:assert/strict'
import {mayorSeatCounts} from '../src/domain/model.ts'
const races=[['A',0,100,60,'B',1,80,40,1],['C',1,100,51,'D',0,99,49,0],['E',2,120,60,'F',1,80,40,1]]
test('mayoral distribution counts undecided races separately from confirmed winners',()=>{
 assert.deepEqual(mayorSeatCounts(races,2),[1,0,1,0,1])
})
test('projected mayoral distribution includes leading candidates and preserves total',()=>{
 assert.deepEqual(mayorSeatCounts(races,3),[1,1,1,0,0])
})
