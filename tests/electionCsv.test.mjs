import test from 'node:test'
import assert from 'node:assert/strict'
import {
 exportFreshness, mayorExportCells, observedTaipeiTime, toCsv, withCsvProvenance
} from '../src/domain/electionCsv.ts'

test('CSV quotes delimiters, preserves Unicode and blanks, and neutralizes formula-like text',()=>{
 const quoted=toCsv([['臺北市','comma, quote " and newline\n',null,0,-3]])
 assert.equal(quoted,'\uFEFF"臺北市","comma, quote "" and newline\n","","0","-3"')
 for(const symbol of ['=','+','-','@','＝','＋','－','＠']){
  const cell=' \uFEFF'+symbol+' text'
  assert.equal(toCsv([[cell]]),'\uFEFF"\''+cell+'"')
 }
 for(const whitespace of ['\t','\r','\n']){
  const cell=whitespace+'text'
  assert.equal(toCsv([[cell]]),'\uFEFF"\''+cell+'"')
 }
 assert.equal(toCsv([['臺北市'],['A']]),'\uFEFF"臺北市"\r\n"A"')
})

test('CSV observation time is unambiguous in Taiwan time and unknown time remains blank',()=>{
 assert.equal(observedTaipeiTime(Date.parse('2026-11-28T16:03:10.000Z')),'2026-11-29T00:03:10+08:00')
 assert.equal(observedTaipeiTime(0),null)
 assert.equal(observedTaipeiTime(NaN),null)
})

test('freshness does not describe cached or failed data as verified by a refresh',()=>{
 assert.equal(exportFreshness(0,'status.updated',true),'unavailable')
 assert.equal(exportFreshness(42,'status.updated',false),'offline')
 assert.equal(exportFreshness(42,'status.failed',true),'refreshFailed')
 assert.equal(exportFreshness(42,'status.cached',true),'cached')
 assert.equal(exportFreshness(42,'status.updated',true),'available')
})

test('mayor export keeps unavailable data blank, preserves actual zero, and never infers a winner',()=>{
 const race=['A',1,10,100,'B',0,0,0,1]
 const names=String
 assert.deepEqual(mayorExportCells(race,false,names),{values:Array(8).fill(null),status:'unavailable'})
 assert.deepEqual(mayorExportCells(race,true,names),{values:['A','1',10,100,'B','0',0,0],status:'counted'})
 assert.equal(mayorExportCells([...race,1],true,names).status,'elected')
 assert.equal(mayorExportCells([...race.slice(0,8),0],true,names).status,'counting')
 assert.deepEqual(mayorExportCells(['A',1,10,100,'—',0,0,0,0],true,names).values.slice(4),[null,null,null,null])
})

test('provenance remains structured and present even when the directory has no matches',()=>{
 const meta=['CEC','https://example.invalid',null,'Unavailable']
 const header=['Candidate']
 const provenance=['Source','URL','Collected','Freshness']
 assert.deepEqual(withCsvProvenance(header,provenance,[[['A'],meta]]),[[...header,...provenance],['A',...meta]])
 assert.deepEqual(withCsvProvenance(header,provenance,[],meta),[[...header,...provenance],[null,...meta]])
})

test('geography-only startup seed does not embed unverified mayor returns',async()=>{
 const {default:seed}=await import('../src/snapshot.json',{with:{type:'json'}})
 const {mayorSeatCounts,mayorCandidateResult}=await import('../src/domain/model.ts')
 const {metricValue}=await import('../src/domain/mapMetrics.ts')
 assert.equal(seed.mayors.length,seed.rows.length)
 assert.equal(seed.rows.every(row=>row[4]===''),true)
 assert.deepEqual(mayorSeatCounts(seed.mayors,2),[0,0,0,0,seed.rows.length])
 assert.deepEqual(mayorSeatCounts(seed.mayors,3),[0,0,0,0,seed.rows.length])
 assert.equal(mayorCandidateResult(seed.mayors[0]),undefined)
 assert.equal(metricValue('mayorComplete',seed.rows[0],seed.mayors[0],2),null)
 assert.equal(metricValue('mayorRate',seed.rows[0],seed.mayors[0],2),null)
})
