import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {makePaths} from '../src/domain/geo.ts'
const geo=JSON.parse(readFileSync(new URL('../public/maps/tw-counties.geojson',import.meta.url),'utf8'))
test('all 22 real county shapes produce finite nonempty SVG paths',()=>{
 const paths=makePaths(geo)
 assert.equal(paths.length,22)
 assert.equal(new Set(paths.map(p=>p.i)).size,22)
 for(const p of paths){assert.match(p.d,/^M/);assert.match(p.d,/Z$/);assert.doesNotMatch(p.d,/NaN|Infinity/)}
})
test('incomplete or duplicate geography is rejected',()=>{
 assert.throws(()=>makePaths({...geo,features:geo.features.slice(1)}))
 assert.throws(()=>makePaths({...geo,features:[...geo.features,geo.features[0]]}))
})
// Independent even-odd point-in-polygon over the rendered path rings.
const rings=d=>d.split('M').filter(Boolean).map(r=>r.replace(/Z\s*$/,'').trim().split(/\s*L/).map(p=>p.split(',').map(Number)))
function insidePath([x,y],d){let c=false;for(const r of rings(d))for(let a=0,b=r.length-1;a<r.length;b=a++){const [xa,ya]=r[a],[xb,yb]=r[b];if((ya>y)!==(yb>y)&&x<(xb-xa)*(y-ya)/(yb-ya)+xa)c=!c}return c}
test('every county label anchor lies inside its own projected polygon and no other',()=>{
 const paths=makePaths(geo)
 for(const p of paths){
  assert.ok(Number.isFinite(p.lx)&&Number.isFinite(p.ly),'finite anchor '+p.i)
  assert.ok(insidePath([p.lx,p.ly],p.d),'anchor inside county '+p.i)
  for(const q of paths)if(q!==p)assert.ok(!insidePath([p.lx,p.ly],q.d),'anchor of '+p.i+' not inside '+q.i)
 }
})
