import type {Mayor} from '../domain/model'
import type {CouncilResult} from './cecMayor'
import config from '../../config/sources.json'
import {validateSnapshot,newestValidSnapshot} from '../domain/snapshotValidation'
export type Observation<T>={collectedAt:string;result:T}
export type CecSnapshot={
 schemaVersion:1;collectedAt:string|null;
 mayors:Record<string,Observation<Mayor>>;
 council:Record<string,Observation<CouncilResult>>;
 failedKeys:string[];
 history:{t:number;v:number[]}[];
}
const CACHE_KEY='election-last-valid-snapshot-v1'
function savedSnapshot():unknown{
 try{return JSON.parse(localStorage.getItem(CACHE_KEY)??'null')}catch{return null}
}
function saveSnapshot(snapshot:CecSnapshot){
 try{localStorage.setItem(CACHE_KEY,JSON.stringify(snapshot))}catch{/* Storage may be unavailable or full. */}
}
async function request(url:string,timeout:number):Promise<CecSnapshot>{
 const response=await fetch(url,{signal:AbortSignal.timeout(timeout),cache:'no-cache'})
 if(!response.ok)throw new Error('error.http',{cause:{status:response.status}})
 return validateSnapshot(await response.json())
}
export async function loadCecSnapshot():Promise<{snapshot:CecSnapshot;fallbackError?:unknown}>{
 const localUrl=import.meta.env.BASE_URL+config.publication.localPath
 if(import.meta.env.DEV||location.hostname!==config.publication.host)return {snapshot:await request(localUrl,22000)}
 const saved=savedSnapshot()
 try{
  const remote=await request(config.publication.snapshotUrl,8000)
  const snapshot=newestValidSnapshot([remote,saved])!
  saveSnapshot(snapshot)
  return snapshot===remote?{snapshot}:{snapshot,fallbackError:new Error('error.snapshot')}
 }catch(error){
  const bundled=await request(localUrl,8000).catch(()=>undefined)
  const snapshot=newestValidSnapshot([saved,bundled])
  if(!snapshot)throw error
  saveSnapshot(snapshot)
  return {snapshot,fallbackError:error}
 }
}
