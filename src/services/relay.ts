// All live data goes through the allowlisting relay (relay/worker.ts) or the Vite dev/preview proxy;
// CEC sends no CORS headers, so there is no direct-fetch fallback.
const BASE=(import.meta.env.VITE_DATA_RELAY_URL||'').replace(/\/$/,'')

export async function fetchSource(key:string):Promise<string>{
 const r=await fetch(BASE+'/api/source/'+key,{cache:'no-store',signal:AbortSignal.timeout(22000)})
 if(r.status===403)throw Error('error.http403')
 if(!r.ok)throw new Error('error.http',{cause:{status:r.status}})
 return r.text()
}
