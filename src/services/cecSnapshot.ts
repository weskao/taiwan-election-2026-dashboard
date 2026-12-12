import type {Mayor} from '../domain/model'
import type {CouncilResult} from './cecMayor'
import config from '../../config/sources.json'
import {mergeParsedSnapshots,createSnapshotBaseline} from '../domain/snapshotValidation'
import {parseSnapshotInBackground} from './snapshotParser'
import {latestTask,scheduleIdle} from '../lib/performance'
import {createLiveGate,isLiveResultWindow} from '../domain/updatePolicy'
import {loadWithLiveFallback,type SnapshotLoad} from '../domain/liveFallback'
export type Observation<T>={collectedAt:string;result:T}
export type CecSnapshot={
 schemaVersion:1;collectedAt:string|null;
 mayors:Record<string,Observation<Mayor>>;
 council:Record<string,Observation<CouncilResult>>;
 failedKeys:string[];
 history:{t:number;v:number[]}[];
}
declare const __BUNDLED_CEC_SNAPSHOT__: unknown
const bundledSnapshot=__BUNDLED_CEC_SNAPSHOT__
const CACHE_KEY='election-last-valid-snapshot-v1'
const liveGate=createLiveGate(config.live.refreshSeconds*1000,config.live.cooldownSeconds*1000)
let lastLive:SnapshotLoad|undefined,lastLiveError:unknown
const baselineCache=createSnapshotBaseline(bundledSnapshot)
function savedSnapshot():string|null{
 try{return localStorage.getItem(CACHE_KEY)}catch{return null}
}
const persistSnapshot=latestTask<CecSnapshot>(scheduleIdle,snapshot=>{
 try{
  const raw=savedSnapshot(),latest=baselineCache.read(raw)
  const merged=latest===snapshot?snapshot:mergeParsedSnapshots([latest,snapshot])!
  const json=JSON.stringify(merged)
  if(raw!==json)localStorage.setItem(CACHE_KEY,json)
  baselineCache.remember(merged,json)
 }catch{/* Storage may be unavailable or full. */}
})
// Flush the last pending valid snapshot before a browser suspends or leaves this page.
if(typeof window!=='undefined')window.addEventListener('pagehide',persistSnapshot.flush)
function saveSnapshot(snapshot:CecSnapshot){
 baselineCache.remember(snapshot)
 persistSnapshot(snapshot)
}
async function request(url:string,timeout:number,parent?:AbortSignal):Promise<SnapshotLoad>{
 parent?.throwIfAborted()
 const controller=new AbortController()
 const abort=()=>controller.abort(parent?.reason)
 parent?.addEventListener('abort',abort,{once:true})
 const timer=setTimeout(()=>controller.abort(new DOMException('Snapshot timeout','TimeoutError')),timeout)
 try{
  const response=await fetch(url,{signal:controller.signal,cache:'no-cache'})
  if(!response.ok)throw new Error('error.http',{cause:{status:response.status}})
  return {snapshot:await parseSnapshotInBackground(await response.text(),controller.signal),fallbackError:response.headers.get('X-Snapshot-Stale')==='1'?new Error('error.snapshot'):undefined}
 }finally{clearTimeout(timer);parent?.removeEventListener('abort',abort)}
}
// The published build carries the same official JSON as its static fallback.
// Local development/preview retains request-based fixture and collector workflows.
export function initialCecSnapshot():CecSnapshot|undefined{
 if(import.meta.env.DEV||location.hostname!==config.publication.host)return
 return baselineCache.read(savedSnapshot())
}
export async function loadCecSnapshot(signal?:AbortSignal):Promise<SnapshotLoad>{
 signal?.throwIfAborted()
 const localUrl=import.meta.env.BASE_URL+config.publication.localPath
 if(import.meta.env.DEV||location.hostname!==config.publication.host)return request(localUrl,22000,signal)
 const baseline=initialCecSnapshot()
 const daily=async():Promise<SnapshotLoad>=>{
  try{
   const {snapshot:remote}=await request(config.publication.snapshotUrl,8000,signal)
   return {snapshot:mergeParsedSnapshots([remote,baseline])!,source:'snapshot',fallbackError:(!baseline||Date.parse(remote.collectedAt??'1970-01-01')>=Date.parse(baseline.collectedAt??'1970-01-01'))?undefined:new Error('error.snapshot')}
  }catch(error){
   signal?.throwIfAborted()
   const snapshot=baseline??await request(localUrl,8000,signal).then(r=>r.snapshot).catch(()=>undefined)
   if(!snapshot)throw error
   return {snapshot,fallbackError:error,source:'snapshot'}
  }
 }
 const liveBase=(import.meta.env.VITE_DATA_RELAY_URL??'').replace(/\/$/,'')
 const live=async():Promise<SnapshotLoad>=>{
  signal?.throwIfAborted()
  if(!liveBase)throw Error('error.snapshot')
  const now=Date.now()
  if(!liveGate.allow(now)){
   if(lastLive&&!lastLiveError)return lastLive
   throw lastLiveError??Error('error.snapshot')
  }
  liveGate.attempted(now)
  try{
   const result=await request(liveBase+'/api/snapshot',8000,signal)
   if(result.fallbackError){lastLiveError=result.fallbackError;liveGate.failed(now)}
   else lastLiveError=undefined
   lastLive={...result,snapshot:mergeParsedSnapshots([result.snapshot,baseline])!,source:'live'}
   return lastLive
  }catch(error){signal?.throwIfAborted();lastLiveError=error;liveGate.failed(now);throw error}
 }
 const result=await loadWithLiveFallback(isLiveResultWindow(),live,daily)
 signal?.throwIfAborted()
 // A different tab may have published newer observations while this request was pending.
 const latest=baselineCache.read(savedSnapshot())
 const snapshot=mergeParsedSnapshots([result.snapshot,latest])!
 saveSnapshot(snapshot)
 return {...result,snapshot}
}
