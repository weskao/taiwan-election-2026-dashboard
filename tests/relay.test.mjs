import test from 'node:test'
import assert from 'node:assert/strict'
import {upstream} from '../relay/upstreams.ts'
test('the relay accepts only the 22 known county sources and mayor results',()=>{
 assert.equal(upstream('council-0'),'https://www.poliwave.com/tw/live/local-2026-councils/taipei-city?lang=zh-Hant')
 assert.match(upstream('mayor'),/^https:\/\/www\.poliwave\.com\//)
 for(let i=0;i<22;i++)assert.ok(upstream('council-'+i))
 for(const s of ['council-22','council--1','council-00','https://example.com','../mayor','geo',''])assert.equal(upstream(s),null)
})
