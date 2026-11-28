import test from 'node:test'
import assert from 'node:assert/strict'
import {upstream,cecCodes} from '../relay/upstreams.ts'
test('the relay accepts the 22 CEC mayor result fragments and rejects unknown keys',()=>{
 assert.equal(cecCodes.length,22)
 assert.equal(upstream('mayor-0'),'https://vote.cec.gov.tw/2026-local/zh-TW/TC/63000000000000000.html')
 assert.equal(upstream('mayor-21'),'https://vote.cec.gov.tw/2026-local/zh-TW/TC/09007000000000000.html')
 for(let i=0;i<22;i++)assert.match(upstream('mayor-'+i),/^https:\/\/vote\.cec\.gov\.tw\/2026-local\/zh-TW\/TC\/\d{17}\.html$/)
 for(const s of ['mayor-22','mayor-00','mayor--1','mayor-1.0','mayor','council-0','council-21','https://example.com','https://vote.cec.gov.tw/','../mayor-0','mayor-0/','geo',''])assert.equal(upstream(s),null)
})
test('the worker never asks Cloudflare for the unsupported redirect:"error" and rejects redirects itself',async()=>{
 const {default:worker}=await import('../relay/worker.ts')
 const real=globalThis.fetch,seen=[]
 // Mirrors the Workers runtime, which throws on redirect:'error'.
 const stub=status=>async(url,init)=>{
  seen.push(init.redirect)
  if(!['follow','manual'].includes(init.redirect))throw TypeError('Invalid redirect value')
  return new Response(status===200?'<table></table>':'',{status,headers:status===302?{location:'https://example.com/'}:{}})
 }
 const get=key=>worker.fetch(new Request('https://relay.test/api/source/'+key))
 try{
  globalThis.fetch=stub(200);assert.equal((await get('mayor-0')).status,200)
  globalThis.fetch=stub(302);assert.equal((await get('mayor-0')).status,502)
 }finally{globalThis.fetch=real}
 assert.deepEqual(seen,['manual','manual'])
})
