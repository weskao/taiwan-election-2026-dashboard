import type {CecSnapshot} from '../services/cecSnapshot'

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
const integer=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0
const rate=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100
const date=(v:unknown)=>typeof v==='string'&&Number.isFinite(Date.parse(v))
const name=(v:unknown)=>typeof v==='string'&&v.length>0
const party=(v:unknown)=>integer(v)&&v<=3
const statuses=new Set(['elected','reserved','pending','notElected','tie','displaced','belowMinimum'])
const validMayor=(v:unknown)=>Array.isArray(v)&&(v.length===9||v.length===10)&&name(v[0])&&party(v[1])&&integer(v[2])&&rate(v[3])&&name(v[4])&&party(v[5])&&integer(v[6])&&rate(v[7])&&(v[8]===0||v[8]===1)&&(v.length===9||v[8]===1&&v[9]===1)
function validCouncil(v:unknown){
 if(!object(v)||!integer(v.seats)||v.seats===0||!integer(v.sent)||!integer(v.total)||v.total===0||v.sent>v.total||typeof v.marked!=='boolean'||!Array.isArray(v.people)||!v.people.length)return false
 const numbers=new Set<number>()
 let elected=0
 for(const p of v.people){
  if(!object(p)||!integer(p.number)||p.number===0||numbers.has(p.number)||!name(p.name)||!party(p.party)||typeof p.partyLabel!=='string'||!integer(p.votes)||!rate(p.rate)||typeof p.status!=='string'||!statuses.has(p.status))return false
  numbers.add(p.number)
  if(p.status==='elected'||p.status==='reserved')elected++
 }
 return elected<=v.seats
}
function observations(v:unknown,validate:(v:unknown)=>boolean){
 return object(v)&&Object.values(v).every(x=>object(x)&&date(x.collectedAt)&&validate(x.result))
}
export function validateSnapshot(value:unknown):CecSnapshot{
 if(!object(value)||value.schemaVersion!==1||!(value.collectedAt===null||date(value.collectedAt))||
 !observations(value.mayors,validMayor)||!observations(value.council,validCouncil)||
 !Array.isArray(value.failedKeys)||!value.failedKeys.every(x=>typeof x==='string')||
 !Array.isArray(value.history)||!value.history.every(x=>object(x)&&integer(x.t)&&Array.isArray(x.v)&&x.v.length===5&&x.v.every(integer)))throw Error('error.snapshot')
 return value as unknown as CecSnapshot
}

/** A later collection must never retreat from a completed mayor count or a larger council coverage. */
export const mayorRegressed=(previous:readonly unknown[],next:readonly unknown[])=>previous[8]===1&&next[8]===0
export const councilRegressed=(previous:{sent:number},next:{sent:number})=>next.sent<previous.sent

export function newestValidSnapshot(candidates:readonly unknown[]):CecSnapshot|undefined{
 let best:CecSnapshot|undefined
 for(const candidate of candidates){
  try{
   const valid=validateSnapshot(candidate)
   if(!best||Date.parse(valid.collectedAt??'1970-01-01')>Date.parse(best.collectedAt??'1970-01-01'))best=valid
  }catch{/* Ignore corrupt fallback candidates. */}
 }
 return best
}

/** Combine observations by their own timestamps, not the newest partial round. */
export function mergeValidSnapshots(candidates:readonly unknown[]):CecSnapshot|undefined{
 return mergeParsedSnapshots(candidates.flatMap(candidate=>{
  try{return [validateSnapshot(candidate)]}catch{return []}
 }))
}

/** Internal merge for snapshots already validated at a parse/storage trust boundary. */
export function mergeParsedSnapshots(candidates:readonly (CecSnapshot|undefined)[]):CecSnapshot|undefined{
 let latest:CecSnapshot|undefined
 const mayors:CecSnapshot['mayors']={}
 const council:CecSnapshot['council']={}
 const history=new Map<number,{t:number;v:number[]}>()
 for(const valid of new Set(candidates)){
  if(!valid)continue
  if(!latest||Date.parse(valid.collectedAt??'1970-01-01')>Date.parse(latest.collectedAt??'1970-01-01'))latest=valid
  for(const [key,record] of Object.entries(valid.mayors)){
   const previous=mayors[key]
   if(!previous||Date.parse(record.collectedAt)>Date.parse(previous.collectedAt))mayors[key]=record
  }
  for(const [key,record] of Object.entries(valid.council)){
   const previous=council[key]
   if(!previous||Date.parse(record.collectedAt)>Date.parse(previous.collectedAt))council[key]=record
  }
  for(const item of valid.history)if(!history.has(item.t))history.set(item.t,item)
 }
 if(!latest)return
 const points=[...history.values()].sort((a,b)=>a.t-b.t).slice(-120)
 const sameRecords=<T>(a:Record<string,T>,b:Record<string,T>)=>Object.keys(a).length===Object.keys(b).length&&Object.entries(a).every(([key,value])=>b[key]===value)
 if(sameRecords(mayors,latest.mayors)&&sameRecords(council,latest.council)&&points.length===latest.history.length&&points.every((point,i)=>point===latest.history[i]))return latest
 return {...latest,mayors,council,history:points}
}

/** Reuse the validated baseline until another tab or a refresh changes the cache. */
export function createSnapshotBaseline(bundled:unknown){
 let previousRaw:string|null|undefined,baseline:CecSnapshot|undefined
 return {
  read(raw:string|null){
   if(raw===previousRaw)return baseline
   previousRaw=raw
   let saved:CecSnapshot|undefined
   try{saved=raw===null?undefined:parseSnapshot(raw)}catch{/* Keep the last valid baseline. */}
   if(!baseline){try{baseline=validateSnapshot(bundled)}catch{/* Invalid bundled fallback. */}}
   baseline=mergeParsedSnapshots([saved,baseline])
   return baseline
  },
  remember(snapshot:CecSnapshot,raw?:string){
   baseline=snapshot
   if(raw!==undefined)previousRaw=raw
  }
 }
}

export function parseSnapshot(text:string):CecSnapshot{
 return validateSnapshot(JSON.parse(text))
}

export function sameHistory(a:readonly CecSnapshot['history'][number][],b:readonly CecSnapshot['history'][number][]){
 return a===b||a.length===b.length&&a.every((point,i)=>point.t===b[i].t&&point.v.length===b[i].v.length&&point.v.every((n,j)=>n===b[i].v[j]))
}
