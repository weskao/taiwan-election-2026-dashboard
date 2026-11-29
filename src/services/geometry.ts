import type {MapPath} from '../domain/geo.ts'
export type GeometryReply={paths:MapPath[]}|{message:string;cause?:unknown}

export async function buildMapPaths(text:string,signal?:AbortSignal):Promise<MapPath[]>{
 signal?.throwIfAborted()
 const fallback=async()=>{
  const {makePaths}=await import('../domain/geo.ts')
  signal?.throwIfAborted()
  return makePaths(JSON.parse(text))
 }
 if(typeof Worker==='undefined')return fallback()
 let worker:Worker
 try{worker=new Worker(new URL('./geometry.worker.ts',import.meta.url),{type:'module'})}catch{return fallback()}
 return new Promise((resolve,reject)=>{
  const cleanup=()=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);worker.terminate()}
  const abort=()=>{cleanup();reject(signal?.reason)}
  const timer=setTimeout(()=>{cleanup();reject(Error('error.geo.timeout'))},15000)
  const recover=()=>{cleanup();resolve(fallback())}
  signal?.addEventListener('abort',abort,{once:true})
  worker.onmessage=({data}:MessageEvent<GeometryReply>)=>{
   cleanup()
   if('paths' in data)resolve(data.paths)
   else reject(new Error(data.message,{cause:data.cause}))
  }
  worker.onerror=event=>{event.preventDefault();recover()}
  worker.onmessageerror=recover
  try{worker.postMessage(text)}catch{recover()}
 })
}

export async function loadMapPaths(file?:File,signal?:AbortSignal):Promise<MapPath[]>{
 if(file)return buildMapPaths(await file.text(),signal)
 const r=await fetch(import.meta.env.BASE_URL+'maps/tw-counties.geojson',{signal})
 if(!r.ok)throw new Error('error.geometryHttp',{cause:{status:r.status}})
 return buildMapPaths(await r.text(),signal)
}
