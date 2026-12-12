export const policyPages={
 disclaimer:['scope','data','reliance','revision'],
 privacy:['hosting','device','metrics','rights'],
 terms:['use','reuse','availability','rights'],
 editorial:['sources','presentation','ai','funding'],
 corrections:['report','review','history'],
} as const

export type PolicyPage=keyof typeof policyPages
export const policyRoutes=Object.keys(policyPages) as PolicyPage[]
export const transparencyRoutes=[...policyRoutes,'sources'] as const

export type MaterialCorrection={id:string;correctedAt:string;election:string;dataset:string;source:string;summary:Record<'zh-TW'|'en',string>}
const correctionFields=['id','correctedAt','election','dataset','source','summary']
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)
const validText=(value:unknown,max:number):value is string=>typeof value==='string'&&!!value.trim()&&value.length<=max&& !/[\u0000-\u001f]/.test(value)
function isTaiwanTime(value:unknown):value is string{
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+08:00$/.test(value))return false
 const time=Date.parse(value)
 return Number.isFinite(time)&&new Date(time+8*3600_000).toISOString().slice(0,19)===value.slice(0,19)
}
function isCecSource(value:unknown):value is string{
 if(typeof value!=='string')return false
 try{
  const url=new URL(value)
  return url.protocol==='https:'&&url.hostname.endsWith('.cec.gov.tw')&&!url.username&&!url.password&&!url.port&&!url.search&&!url.hash
 }catch{return false}
}
export function parseCorrections(input:unknown):MaterialCorrection[]{
 if(!Array.isArray(input))throw new Error('Expected a public correction array')
 const ids=new Set<string>()
 return input.map((row:unknown,index)=>{
  const fail=()=>new Error('Invalid public correction at index '+index)
  if(!record(row)||Object.keys(row).length!==correctionFields.length||!correctionFields.every(key=>Object.hasOwn(row,key)))throw fail()
  const {id,correctedAt,election,dataset,source,summary}=row
  if(typeof id!=='string'||!/^[a-z0-9-]{1,64}$/.test(id)||!isTaiwanTime(correctedAt)||
   !validText(election,100)||!validText(dataset,120)||!isCecSource(source)||
   !record(summary)||Object.keys(summary).length!==2||!validText(summary['zh-TW'],800)||!validText(summary.en,800))throw fail()
  if(ids.has(id))throw new Error('Duplicate public correction at index '+index)
  ids.add(id)
  return {id,correctedAt,election,dataset,source,summary:{'zh-TW':summary['zh-TW'],en:summary.en}}
 }).sort((a,b)=>b.correctedAt.localeCompare(a.correctedAt))
}

export function observationCoverage(times:Iterable<number|undefined>,total:number){
 let received=0,latest:number|null=null
 for(const time of times)if(time!==undefined&&Number.isFinite(time)&&time>0){
  received++
  if(latest===null||time>latest)latest=time
 }
 return {received,total,latest}
}
