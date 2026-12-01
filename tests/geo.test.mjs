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


test('desktop mainland labels prefer geographic anchors and islands use independent lower-left insets',async()=>{
 const {layoutFittedMap}=await import('../src/domain/geo.ts')
 const paths=makePaths(geo),{labels}=layoutFittedMap(paths,760,600,Object.fromEntries(paths.map(p=>[p.i,42])),14)
 const direct=labels.filter(l=>!l.leader.length&&l.labelX===l.x&&l.labelY===l.y)
 assert.ok(direct.length>=12,'most names must be printed directly on the map')
 for(const i of [3,4,5,10,13,14,15])assert.ok(direct.some(l=>l.i===i),'large county '+i+' has its own on-map label')
 assert.equal(new Set(labels.filter(l=>!l.inset).map(l=>[l.scale,l.tx,l.ty].join(','))).size,1,'mainland has a single uniform transform')
 assert.equal(labels.filter(l=>l.inset).length,3)
 const p=i=>labels.find(l=>l.i===i)
 for(const i of [16,20,21])assert.ok(p(i).inset.x+p(i).inset.w<=380&&p(i).inset.y>=300,'lower-left inset '+i)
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
  assert.equal(new Set(result.labels.filter(l=>!l.inset).map(l=>[l.scale,l.tx,l.ty].join(','))).size,1)
  assert.equal(result.labels.filter(l=>l.inset).length,3)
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
  const xs=bounds.map(p=>p[0]),ys=bounds.map(p=>p[1])
  assert.ok(Math.abs(Math.min(...xs)+Math.max(...xs)-width)<.1,'mainland x centred')
  assert.ok(Math.abs(Math.min(...ys)+Math.max(...ys)-height)<.1,'mainland y centred')
  for(const l of result.labels.filter(l=>l.inset)){
   const {x,y,w,h}=l.inset
   assert.ok(x>=0&&y>=0&&x+w<=width&&y+h<=height)
   assert.ok(l.labelX>=x&&l.labelX<=x+w&&l.labelY>=y&&l.labelY<=y+h)
   for(const [px,py] of rings(l.d).flat().map(([px,py])=>[px*l.scale+l.tx,py*l.scale+l.ty]))assert.ok(px>=x-.01&&px<=x+w+.01&&py>=y-.01&&py<=y+h+.01,'island shape inside frame '+l.i)
  }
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


test('Hualien label starts at the geographic middle of the elongated county',async()=>{
 const {layoutFittedMap}=await import('../src/domain/geo.ts')
 const paths=makePaths(geo),p=paths.find(p=>p.i===15)
 const [x0,y0,x1,y1]=p.bounds,cx=(x0+x1)/2,cy=(y0+y1)/2
 assert.ok(Math.abs(p.lx-cx)<(x1-x0)*.08)
 assert.ok(Math.abs(p.ly-cy)<(y1-y0)*.08)
 assert.ok(insidePath([p.lx,p.ly],p.d))
 for(const [w,h,touch] of [[760,600,0],[650,520,0],[358,520,44]]){
  const {labels}=layoutFittedMap(paths,w,h,Object.fromEntries(paths.map(p=>[p.i,42])),14,touch)
  const l=labels.find(l=>l.i===15)
  assert.equal(l.leader.length,0)
  assert.ok(Math.abs((l.labelX-l.tx)/l.scale-cx)<(x1-x0)*.08)
  assert.ok(Math.abs((l.labelY-l.ty)/l.scale-cy)<(y1-y0)*.08)
 }
})
