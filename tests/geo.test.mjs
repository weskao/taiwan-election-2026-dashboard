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

test('readable map labels reserve separate slots without losing real county anchors',async()=>{
 const {mapLabelLayout}=await import('../src/domain/geo.ts')
 const paths=makePaths(geo),labels=paths.map(p=>mapLabelLayout(p,true))
 assert.equal(labels.length,22)
 for(let i=0;i<paths.length;i++){
  const p=paths[i],l=labels[i]
  assert.equal(l.x,p.lx);assert.equal(l.y,p.ly)
  assert.ok(l.labelX>=55&&l.labelX<=465&&l.labelY>=20&&l.labelY<=660)
  if(p.i===20||p.i===21)assert.ok(l.labelX>=22&&l.labelX<=148&&l.labelY>=(p.i===20?430:545)&&l.labelY<=(p.i===20?530:645))
  for(let j=0;j<i;j++)assert.ok(Math.abs(l.labelX-labels[j].labelX)>=120||Math.abs(l.labelY-labels[j].labelY)>=30,'label slots '+p.i+' and '+paths[j].i)
 }
 const p=paths.find(p=>p.i===0)
 assert.deepEqual(mapLabelLayout(p,false),{x:p.lx,y:p.ly,labelX:p.lx-50,labelY:p.ly-14})
})
