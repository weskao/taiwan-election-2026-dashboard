import {readFile,writeFile,rename} from 'node:fs/promises'
import {setTimeout as delay} from 'node:timers/promises'
import {parseCecMayor,parseCecCouncil} from '../src/services/cecMayor.ts'
import {mayCollectElectionResults,shouldCollectScheduled,shouldRetainStaleCollection} from '../src/domain/updatePolicy.ts'
import {mayorSeatCounts} from '../src/domain/model.ts'
import {mayorRegressed,councilRegressed,validateSnapshot} from '../src/domain/snapshotValidation.ts'
import {cecCodes,councilDistricts,councilKey,mayorKeys,councilKeys,upstream} from '../relay/upstreams.ts'
const target=new URL('../public/data/cec.json',import.meta.url)
const initial=JSON.parse(await readFile(new URL('../src/snapshot.json',import.meta.url),'utf8'))
const previous=JSON.parse(await readFile(target,'utf8'))
if(previous.schemaVersion!==1)throw Error('Unsupported snapshot schema')
const now=Date.now()
if(!mayCollectElectionResults(now)||(process.env.GITHUB_EVENT_NAME==='schedule'&&!shouldCollectScheduled(now,previous.collectedAt))){
 console.log('Collection skipped by election-date policy; last valid snapshot retained.')
 process.exit(0)
}
const snapshot=structuredClone(previous)
const collectedAt=new Date(now).toISOString()
const failedKeys=[]
let successes=0
let retreats=0
async function collect(key){
 const [,index,district]=key.split('-')
 const county=initial.rows[Number(index)][0]
 try{
  const response=await fetch(upstream(key),{signal:AbortSignal.timeout(22000),redirect:'error'})
  if(!response.ok)throw Error('HTTP '+response.status)
  const html=await response.text()
  const record={collectedAt,result:district?parseCecCouncil(html,county,Number(district)):parseCecMayor(html,county)}
  if(district&&record.result.seats!==councilDistricts.find(d=>councilKey(d)===key).seats)throw Error('District seat count does not match announcement')
  const slot=district?snapshot.council:snapshot.mayors,id=cecCodes[Number(index)]+(district?'-'+district:'')
  const retreat=district?councilRegressed:mayorRegressed
  if(slot[id]&&retreat(slot[id].result,record.result)){
   retreats++
   failedKeys.push(key)
   console.warn(key,'Upstream retreated from a more complete count; last valid observation retained')
   return
  }
  slot[id]=record
  successes++
 }catch(error){failedKeys.push(key);console.error(key,String(error))}
}
const keys=[...mayorKeys,...councilKeys]
for(let i=0;i<keys.length;i+=2){
 await Promise.all(keys.slice(i,i+2).map(collect))
 await delay(1000)
}
if(shouldRetainStaleCollection(Date.parse(collectedAt),retreats,keys.length)){
 validateSnapshot(previous)
 console.warn('All CEC results retreated after election day; previous snapshot left untouched.')
 process.exit(0)
}
if(!successes)throw Error('No valid CEC results; previous snapshot left untouched')
snapshot.collectedAt=collectedAt
snapshot.failedKeys=failedKeys
if(!failedKeys.some(k=>k.startsWith('mayor-'))){
 snapshot.history=[...snapshot.history,{t:Date.parse(collectedAt),v:mayorSeatCounts(cecCodes.map(code=>snapshot.mayors[code].result),2)}].slice(-120)
}
const temporary=new URL(target.href+'.tmp')
await writeFile(temporary,JSON.stringify(snapshot,null,2)+'\n')
await rename(temporary,target)
console.log('Collected '+successes+' valid results; '+failedKeys.length+' failed.')
if(failedKeys.length)console.warn('Failed sources retained from the last successful collection when available.')
