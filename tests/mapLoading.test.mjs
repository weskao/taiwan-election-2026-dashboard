import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {makePaths,layoutFittedMap} from '../src/domain/geo.ts'

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')

test('cold map uses a noninteractive geographic skeleton instead of the missing-map grid',()=>{
 const map=read('src/components/map/TaiwanMap.vue')
 assert.match(map,/data-testid="map-skeleton"/)
 assert.doesNotMatch(map,/map\.missing\.(title|hint)|v-for="\(c,i\) in counties"/)
 assert.match(map,/layoutFittedMap\(/)
 assert.match(map,/class="atlas-map-svg[^"]*"/)
})

test('bundled skeleton preserves the real county bounds and responsive island transforms',async()=>{
 const {mapSkeletonPaths}=await import('../src/domain/mapSkeleton.ts')
 const actual=makePaths(JSON.parse(read('public/maps/tw-counties.geojson')))
 assert.equal(mapSkeletonPaths.length,22)
 for(const p of actual){
  const preview=mapSkeletonPaths.find(s=>s.i===p.i)
  assert.ok(preview?.d)
  assert.deepEqual(preview.bounds,p.bounds)
 }
 const widths=Object.fromEntries(actual.map(p=>[p.i,64]))
 for(const [w,h,touch] of [[320,480,44],[300,180,44],[760,260,44],[600,650,44],[900,720,0],[1500,850,0]]){
  const loaded=layoutFittedMap(actual,w,h,widths,12,touch)
  const preview=layoutFittedMap(mapSkeletonPaths,w,h,widths,12,touch,false)
  for(const a of loaded.labels){
   const p=preview.labels.find(p=>p.i===a.i)
   assert.deepEqual([p.scale,p.tx,p.ty,p.inset],[a.scale,a.tx,a.ty,a.inset])
  }
 }
})
