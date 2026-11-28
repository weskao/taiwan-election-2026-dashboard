import {upstream} from './upstreams.ts'
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, OPTIONS','Cache-Control':'public, max-age=60'}
export default {
 async fetch(request:Request):Promise<Response>{
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers})
  if(request.method!=='GET')return new Response('Method not allowed',{status:405,headers})
  const match=/^\/api\/source\/([^/]+)$/.exec(new URL(request.url).pathname)
  const url=match&&upstream(match[1])
  if(!url)return new Response('Unknown source',{status:404,headers})
  try{
   const response=await fetch(url,{signal:AbortSignal.timeout(18000),redirect:'manual'})
   // Pass the source's anti-automation block through so the client can explain it instead of a generic 502.
   if(response.status===403)return new Response('Upstream blocked automated access',{status:403,headers:{...headers,'Cache-Control':'no-store'}})
   if(!response.ok)throw Error('Upstream HTTP '+response.status)
   const body=await response.text()
   if(!/<table/i.test(body))throw Error('Unexpected upstream format')
   return new Response(body,{headers:{...headers,'Content-Type':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff'}})
  }catch(e){console.error('upstream failed',url,String(e));return new Response('Upstream unavailable',{status:502,headers:{...headers,'Cache-Control':'no-store'}})}
 }
}
