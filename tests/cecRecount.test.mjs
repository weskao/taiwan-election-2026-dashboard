import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createSnapshotBaseline,parseSnapshot} from '../src/domain/snapshotValidation.ts'
import {mayorExportCells,toCsv} from '../src/domain/electionCsv.ts'

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8')
const snapshot=parseSnapshot(read('../public/data/cec.json'))

// Final counts by candidate number, from the CEC's 2026-12-18 reassessment:
// https://web.cec.gov.tw/central/article/66717
const races=[
 ['10009',[3110,178188,178338,2814],'劉建國','張嘉郡',150],
 ['10015',[41006,62548,62786,621],'游淑貞','張峻',238],
]
const rate=(votes,total)=>Number((votes*100/total).toFixed(2))

for(const [code,counts,winner,runnerUp,margin] of races){
 test(`CEC recount ${code} updates the official totals, rates and mayor export`,()=>{
  const {result}=snapshot.mayors[code]
  const total=counts.reduce((a,b)=>a+b)
  const [,second,first]=counts
  assert.deepEqual([result[0],...result.slice(2,5),...result.slice(6)],[
   winner,first,rate(first,total),runnerUp,second,rate(second,total),1,1,
  ])
  assert.equal(result[2]-result[6],margin)
  const row=mayorExportCells(result,true,String)
  assert.equal(row.status,'elected')
  assert.match(toCsv([row.values]),new RegExp(`"${first}".*"${second}"`))
 })
}

test('CEC recount Taichung District 4 updates all nine totals without changing elected candidates',()=>{
 const {people,seats,sent,total,marked}=snapshot.council['66000-4'].result
 const counts=[5139,9791,22816,18428,216,13348,24644,11068,11383]
 assert.deepEqual([seats,sent,total,marked],[5,160,160,true])
 assert.deepEqual([...people].sort((a,b)=>a.number-b.number).map(p=>[p.votes,p.rate]),
  counts.map(votes=>[votes,rate(votes,116833)]))
 assert.deepEqual(people.filter(p=>p.status==='elected').map(p=>p.number).sort((a,b)=>a-b),[3,4,6,7,9])
})

test('bundled recount observations replace a browser cache from before the CEC reassessment',()=>{
 const saved=structuredClone(snapshot)
 const records=[['mayors','10009'],['mayors','10015'],['council','66000-4']]
 for(const [group,key] of records)saved[group][key].collectedAt='2026-12-01T06:59:48.473Z'
 saved.mayors['10009'].result[2]=178357
 saved.mayors['10015'].result[2]=63013
 saved.council['66000-4'].result.people[0].votes=24643
 const merged=createSnapshotBaseline(snapshot).read(JSON.stringify(saved))
 assert.equal(merged.mayors['10009'].result[2],178338)
 assert.equal(merged.mayors['10015'].result[2],62786)
 assert.equal(merged.council['66000-4'].result.people[0].votes,24644)
 for(const [group,key] of records)assert.deepEqual(merged[group][key],snapshot[group][key])
 assert.deepEqual(merged.history,saved.history)
})
