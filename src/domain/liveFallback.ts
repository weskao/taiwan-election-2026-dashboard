import type {CecSnapshot} from '../services/cecSnapshot'
import {mergeParsedSnapshots} from './snapshotValidation.ts'
export type SnapshotLoad={snapshot:CecSnapshot;fallbackError?:unknown;source?:'live'|'snapshot'}
export async function loadWithLiveFallback(enabled:boolean,live:()=>Promise<SnapshotLoad>,daily:()=>Promise<SnapshotLoad>):Promise<SnapshotLoad>{
 if(!enabled)return daily()
 let stale:SnapshotLoad|undefined
 try{
  stale=await live()
  if(!stale.fallbackError)return stale
  throw stale.fallbackError
 }catch(error){
  try{
   const fallback=await daily()
   return {snapshot:stale?mergeParsedSnapshots([fallback.snapshot,stale.snapshot])!:fallback.snapshot,fallbackError:error,source:'snapshot'}
  }catch{
   if(stale)return {...stale,fallbackError:error}
   throw error
  }
 }
}
