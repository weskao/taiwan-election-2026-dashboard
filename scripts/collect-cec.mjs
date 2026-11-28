import {readFile,writeFile,rename} from 'node:fs/promises'
import {setTimeout as delay} from 'node:timers/promises'
import {parseCecMayor,parseCecCouncil} from '../src/services/cecMayor.ts'
import {mayorSeatCounts} from '../src/domain/model.ts'
import {cecCodes,councilDistricts,mayorKeys,councilKeys,upstream} from '../relay/upstreams.ts'
const target=new URL('../public/data/cec.json',import.meta.url)
const initial=JSON.parse(await readFile(new URL('../src/snapshot.json',import.meta.url),'utf8'))
const previous=JSON.parse(await readFile(target,'utf8'))
if(previous.schemaVersion!==1)throw Error('Unsupported snapshot schema')
const snapshot=structuredClone(previous)
const collectedAt=new Date().toISOString()
const failedKeys=[]
let successes=0
for(const key of [...mayorKeys,...councilKeys]){
 const [,index,district]=key.split('-')
 const county=initial.rows[Number(index)][0]
 try{
  const response=await fetch(upstream(key),{signal:AbortSignal.timeout(22000),redirect:'error'})
  if(!response.ok)throw Error('HTTP '+response.status)
  const html=await response.text()
  const record={collectedAt,result:district?parseCecCouncil(html,county,Number(district)):parseCecMayor(html,county)}
  if(district)snapshot.council[cecCodes[Number(index)]+'-'+district]=record
  else snapshot.mayors[cecCodes[Number(index)]]=record
  successes++
 }catch(error){failedKeys.push(key);console.error(key,String(error))}
 await delay(1000)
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
