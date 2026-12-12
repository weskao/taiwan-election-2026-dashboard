import config from '../config/sources.json' with {type:'json'}
import initial from '../src/snapshot.json' with {type:'json'}
import seed from '../public/data/cec.json' with {type:'json'}
import {cecCodes,councilDistricts,councilKey,mayorKeys,councilKeys,upstream} from './upstreams.ts'
import {parseCecMayor,parseCecCouncil} from '../src/services/cecMayor.ts'
import {mayorSeatCounts} from '../src/domain/model.ts'
import {validateSnapshot,mayorRegressed,councilRegressed} from '../src/domain/snapshotValidation.ts'
import {isLiveResultWindow,mayCollectElectionResults} from '../src/domain/updatePolicy.ts'
import type {CecSnapshot} from '../src/services/cecSnapshot.ts'
export {createLiveGate} from '../src/domain/updatePolicy.ts'

type State={snapshot?:CecSnapshot;cursor:number;lastAttempt:number;failures:number;blockedUntil:number}
type Storage={get<T>(key:string):Promise<T|undefined>;put<T>(key:string,value:T):Promise<void>}
type Env={LIVE:{idFromName(name:string):unknown;get(id:unknown):{fetch(request:Request):Promise<Response>}};RATE_LIMIT:{limit(input:{key:string}):Promise<{success:boolean}>}}
const settings=config.live
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, OPTIONS','X-Content-Type-Options':'nosniff','Access-Control-Expose-Headers':'X-Snapshot-Stale, Retry-After'}
const clamp=(value:number,min:number,max:number)=>Number.isFinite(value)?Math.max(min,Math.min(max,Math.floor(value))):min
export function collectionLimits(input:{batchSize:number;concurrency:number;roundTimeoutSeconds?:number}){
 return {batchSize:clamp(input.batchSize,mayorKeys.length,48),concurrency:clamp(input.concurrency,1,4),roundTimeoutSeconds:clamp(input.roundTimeoutSeconds??45,1,45)}
}
export function liveBatch(cursor:number,batchSize=settings.batchSize){
 const count=Math.min(clamp(batchSize,mayorKeys.length,48)-mayorKeys.length,councilKeys.length)
 return {keys:[...mayorKeys,...Array.from({length:count},(_,i)=>councilKeys[(cursor+i)%councilKeys.length])],cursor:(cursor+count)%councilKeys.length}
}
export async function mapBounded<T>(items:readonly T[],limit:number,run:(item:T)=>Promise<void>){
 let index=0
 await Promise.all(Array.from({length:Math.min(limit,items.length)},async()=>{while(index<items.length){const item=items[index++];await run(item)}}))
}
export async function collect(previous:CecSnapshot|undefined,cursor:number,ms:number){
 const baseline=previous??validateSnapshot(seed)
 if(!isLiveResultWindow(ms))return {snapshot:baseline,successes:0,failed:0,cursor}
 const snapshot=structuredClone(baseline),batch=liveBatch(cursor),collectedAt=new Date(ms).toISOString()
 let successes=0
 const limits=collectionLimits(settings)
 const roundSignal=AbortSignal.timeout(limits.roundTimeoutSeconds*1000)
 const failures=new Set(snapshot.failedKeys)
 await mapBounded(batch.keys,limits.concurrency,async key=>{
  const [,index,district]=key.split('-'),county=initial.rows[Number(index)][0]
  try{
   roundSignal.throwIfAborted()
   const response=await fetch(upstream(key)!,{signal:AbortSignal.any([roundSignal,AbortSignal.timeout(settings.upstreamTimeoutSeconds*1000)]),redirect:'manual'})
   if(!response.ok){await response.body?.cancel();throw Error('Upstream HTTP '+response.status)}
   const html=await response.text()
   if(district){
    const result=parseCecCouncil(html,String(county),Number(district))
    if(result.seats!==councilDistricts.find(d=>councilKey(d)===key)?.seats)throw Error('Invalid seats')
    const id=cecCodes[Number(index)]+'-'+district,prior=snapshot.council[id]
    if(prior&&(Date.parse(prior.collectedAt)>ms||councilRegressed(prior.result,result)))throw Error('Retained newer or more complete district data')
    snapshot.council[id]={collectedAt,result}
   }else{
    const id=cecCodes[Number(index)],prior=snapshot.mayors[id],result=parseCecMayor(html,String(county))
    if(prior&&(Date.parse(prior.collectedAt)>ms||mayorRegressed(prior.result,result)))throw Error('Retained newer or more complete mayor data')
    snapshot.mayors[id]={collectedAt,result}
   }
   failures.delete(key);successes++
  }catch{failures.add(key)}
 })
 if(successes){
  snapshot.collectedAt=collectedAt
  snapshot.failedKeys=[...failures].sort()
  if(mayorKeys.every(k=>!failures.has(k))&&cecCodes.every(k=>snapshot.mayors[k])){
   snapshot.history=[...snapshot.history,{t:ms,v:mayorSeatCounts(cecCodes.map(k=>snapshot.mayors[k].result),2)}].slice(-120)
  }
 }
 return {snapshot:validateSnapshot(snapshot),successes,failed:batch.keys.length-successes,cursor:batch.cursor}
}
export class LiveSnapshot{
 private pending?:Promise<void>
 private ctx:{storage:Storage}
 private collector:typeof collect
 private clock:()=>number
 constructor(ctx:{storage:Storage},_env:unknown,collector=collect,clock=Date.now){this.ctx=ctx;this.collector=collector;this.clock=clock}
 private async state():Promise<State>{return await this.ctx.storage.get<State>('live-state')??{cursor:0,lastAttempt:0,failures:0,blockedUntil:0}}
 tick(){
  if(this.pending)return this.pending
  this.pending=this.run().finally(()=>{this.pending=undefined})
  return this.pending
 }
 private async run(){
  const ms=this.clock()
  if(!isLiveResultWindow(ms))return
  const state=await this.state()
  if(ms<state.blockedUntil||ms-state.lastAttempt<settings.collectionSeconds*1000)return
  state.lastAttempt=ms
  await this.ctx.storage.put('live-state',state)
  try{
   const result=await this.collector(state.snapshot,state.cursor,ms)
   if(!result.successes)throw Error('No valid results')
   state.snapshot=result.snapshot;state.cursor=result.cursor
   state.failures=result.failed>result.successes?state.failures+1:0
  }catch{state.failures++}
  if(state.failures>=settings.failureThreshold){state.blockedUntil=ms+settings.cooldownSeconds*1000;state.failures=0}
  await this.ctx.storage.put('live-state',state)
 }
 async fetch(request:Request){
  const path=new URL(request.url).pathname
  if(path==='/tick'&&request.method==='POST'){await this.tick();return new Response(null,{status:204})}
  if(path!=='/snapshot'||request.method!=='GET')return new Response(null,{status:404})
  const ms=this.clock()
  if(!isLiveResultWindow(ms))return inactiveResponse()
  const state=await this.state()
  if(!state.snapshot?.collectedAt||!mayCollectElectionResults(Date.parse(state.snapshot.collectedAt)))return new Response('No live snapshot',{status:503,headers:{...headers,'Cache-Control':'no-store'}})
  const stale=ms-state.lastAttempt>settings.staleSeconds*1000||ms-Date.parse(state.snapshot.collectedAt)>settings.staleSeconds*1000||state.failures>0||ms<state.blockedUntil
  return Response.json(state.snapshot,{headers:{...headers,'X-Snapshot-Stale':stale?'1':'0','Cache-Control':stale?'no-store':'public, max-age='+settings.edgeCacheSeconds}})
 }
}
const inactiveResponse=()=>new Response('Live service inactive',{status:403,headers:{...headers,'Cache-Control':'no-store'}})
const object=(env:Env)=>env.LIVE.get(env.LIVE.idFromName('election-'+config.election.date))
export async function serveLive(request:Request,env:Env,ms=Date.now()){
 if(!isLiveResultWindow(ms))return inactiveResponse()
 const key=request.headers.get('CF-Connecting-IP')??'unknown'
 if(!(await env.RATE_LIMIT.limit({key})).success)return new Response('Rate limited',{status:429,headers:{...headers,'Retry-After':'60','Cache-Control':'no-store'}})
 const cache=(globalThis as unknown as {caches?:{default?:Cache}}).caches?.default
 const cacheKey=new Request(new URL('/api/snapshot/'+config.election.date,request.url))
 if(cache){const cached=await cache.match(cacheKey);if(cached)return cached}
 const response=await object(env).fetch(new Request('https://internal/snapshot'))
 if(cache&&response.ok&&response.headers.get('X-Snapshot-Stale')==='0')await cache.put(cacheKey,response.clone()).catch(()=>{})
 return response
}
export default {
 async fetch(request:Request,env:Env){
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers})
  if(request.method!=='GET')return new Response('Method not allowed',{status:405,headers})
  if(new URL(request.url).pathname!=='/api/snapshot')return new Response('Not found',{status:404,headers})
  try{return await serveLive(request,env)}catch{return new Response('Live service unavailable',{status:503,headers:{...headers,'Cache-Control':'no-store'}})}
 },
 async scheduled(_event:unknown,env:Env){
  if(isLiveResultWindow())await object(env).fetch(new Request('https://internal/tick',{method:'POST'}))
 }
}
