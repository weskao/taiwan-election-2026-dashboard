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


test('desktop labels prefer their own geographic anchors, not coast rails or island boxes',async()=>{
 const {layoutFittedMap}=await import('../src/domain/geo.ts')
 const paths=makePaths(geo),{labels}=layoutFittedMap(paths,760,600,Object.fromEntries(paths.map(p=>[p.i,42])),14)
 const direct=labels.filter(l=>!l.leader.length&&l.labelX===l.x&&l.labelY===l.y)
 assert.ok(direct.length>=12,'most names must be printed directly on the map')
 for(const i of [3,4,5,10,13,14,15])assert.ok(direct.some(l=>l.i===i),'large county '+i+' has its own on-map label')
 assert.equal(new Set(labels.map(l=>[l.scale,l.tx,l.ty].join(','))).size,1,'all islands use the same geographic transform')
 const p=i=>labels.find(l=>l.i===i)
 assert.ok(p(20).x<p(16).x&&p(16).x<p(3).x,'Kinmen and Penghu are west of Taiwan')
 assert.ok(p(21).y<p(0).y,'Matsu is north of Taipei')
})
test('fitted map keeps complete geography and 22 readable nonoverlapping names in real viewport coordinates',async()=>{
 const {layoutFittedMap}=await import('../src/domain/geo.ts')
 const paths=makePaths(geo)
 for(const [width,height] of [[280,360],[350,480],[490,220],[650,520],[760,420],[450,160],[300,180]])for(const english of [false,true]){
  const widths=Object.fromEntries(paths.map(p=>[p.i,english?78:36]))
  const result=layoutFittedMap(paths,width,height,widths)
  assert.equal(result.labels.length,22)
  assert.deepEqual(result.view,[0,0,width,height])
  assert.ok(result.fontSize>=12)
  assert.equal(new Set(result.labels.map(l=>[l.scale,l.tx,l.ty].join(','))).size,1)
  for(const l of result.labels){
   const points=rings(l.d).flat().map(([x,y])=>[x*l.scale+l.tx,y*l.scale+l.ty])
   assert.ok(points.every(([x,y])=>x>=-0.01&&x<=width+0.01&&y>=-0.01&&y<=height+0.01),'shape '+l.i)
   assert.ok(insidePath([(l.x-l.tx)/l.scale,(l.y-l.ty)/l.scale],l.d))
   if(l.leader.length)assert.deepEqual(l.leader[0],[l.x,l.y])
   else assert.deepEqual([l.labelX,l.labelY],[l.x,l.y])
   const w=widths[l.i],left=l.labelX-w/2
   assert.ok(left>=0&&left+w<=width,'label width '+l.i)
   assert.ok(l.labelY>=result.fontSize/2&&l.labelY<=height-result.fontSize/2)
  }
  for(const a of result.labels)for(const b of result.labels)if(a.i<b.i){
   assert.ok(Math.abs(a.labelX-b.labelX)>=(widths[a.i]+widths[b.i])/2||Math.abs(a.labelY-b.labelY)>=result.fontSize*1.25,'overlap '+a.i+'/'+b.i+' '+width+'x'+height+' '+english)
  }
  const mainland=result.labels.filter(l=>![16,20,21].includes(l.i))
  const bounds=mainland.flatMap(l=>rings(l.d).flat().map(([x,y])=>[x*l.scale+l.tx,y*l.scale+l.ty]))
  const mapHeight=Math.max(...bounds.map(p=>p[1]))-Math.min(...bounds.map(p=>p[1]))
  assert.ok(mapHeight>=height*.43,'mainland uses available height '+width+'x'+height+' '+english)
 }
})

test('portrait touch labels reserve separate finger-sized targets in both languages',async()=>{
 const {layoutFittedMap}=await import('../src/domain/geo.ts')
 const paths=makePaths(geo)
 for(const width of [288,358])for(const nameWidth of [32,80]){
  const widths=Object.fromEntries(paths.map(p=>[p.i,nameWidth]))
  const {labels}=layoutFittedMap(paths,width,520,widths,14,44)
  for(const label of labels){
   assert.ok(label.hitWidth>=44&&label.hitHeight>=44,'county '+label.i)
   for(const other of labels)if(other.i<label.i){
    assert.ok(Math.abs(label.labelX-other.labelX)>=(label.hitWidth+other.hitWidth)/2||
      Math.abs(label.labelY-other.labelY)>=(label.hitHeight+other.hitHeight)/2)
   }
  }
 }
})
