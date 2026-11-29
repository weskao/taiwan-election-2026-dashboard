import {parseSnapshot} from '../domain/snapshotValidation.ts'
import type {CecSnapshot} from './cecSnapshot'
export async function parseSnapshotInBackground(text:string,signal?:AbortSignal):Promise<CecSnapshot>{
 signal?.throwIfAborted()
 const fallback=()=>Promise.resolve().then(()=>{signal?.throwIfAborted();return parseSnapshot(text)})
 if(typeof Worker==='undefined')return fallback()
 let worker:Worker
 try{worker=new Worker(new URL('./snapshot.worker.ts',import.meta.url),{type:'module'})}catch{return fallback()}
 return new Promise((resolve,reject)=>{
  let finished=false
  function finish(){
   if(finished)return false
   finished=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);worker.terminate();return true
  }
  const timer=setTimeout(()=>{if(finish())reject(Error('error.snapshot'))},15000)
  const abort=()=>{if(finish())reject(signal?.reason)}
  signal?.addEventListener('abort',abort,{once:true})
  const recover=()=>{if(finish())resolve(fallback())}
  worker.onmessage=({data}:MessageEvent<{snapshot:CecSnapshot}|{error:true}>)=>{
   if(!finish())return
   if('snapshot' in data)resolve(data.snapshot)
   else reject(Error('error.snapshot'))
  }
  worker.onerror=event=>{event.preventDefault();recover()}
  worker.onmessageerror=recover
  try{worker.postMessage(text)}catch{recover()}
 })
}
