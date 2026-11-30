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

test('readable callouts preserve geographic anchors, ordered coast rails and isolated island insets',async()=>{
 const {layoutMapLabels,mapInsets}=await import('../src/domain/geo.ts')
 const paths=makePaths(geo),labels=layoutMapLabels(paths,true)
 assert.equal(labels.length,22)
 const insets=mapInsets(true)
 assert.deepEqual(insets.map(x=>x.i).sort((a,b)=>a-b),[16,20,21])
 for(const l of labels){
  const p=paths.find(p=>p.i===l.i)
  assert.ok(insidePath([(l.x-l.tx)/l.scale,(l.y-l.ty)/l.scale],p.d),'rendered anchor inside its county '+l.i)
  assert.ok(l.labelY>=20&&l.labelY<=720)
  const inset=insets.find(x=>x.i===l.i)
  if(inset){
   for(const [x,y] of [[l.x,l.y],[l.labelX,l.labelY]])assert.ok(x>inset.x&&x<inset.x+inset.w&&y>inset.y&&y<inset.y+inset.h,'island stays in inset '+l.i)
   assert.equal(l.textAnchor,'middle')
  }else{
   assert.ok(l.x>150&&l.x<410)
   assert.ok(Math.abs(l.y-l.labelY)<=60,'label remains near county latitude '+l.i)
   assert.equal(l.textAnchor,l.side==='west'?'end':'start')
   assert.equal(l.labelX,l.side==='west'?144:422)
   assert.ok(l.leader.length===3)
   assert.deepEqual(l.leader[0],[l.x,l.y])
   assert.equal(l.leader[1][1],l.y)
   assert.equal(l.leader[2][1],l.labelY)
  }
 }
 for(const side of ['west','east']){
  const rail=labels.filter(l=>l.side===side).sort((a,b)=>a.y-b.y)
  for(let i=1;i<rail.length;i++)assert.ok(rail[i].labelY-rail[i-1].labelY>=30,'noncrossing ordered callouts '+side)
 }
 const standard=layoutMapLabels(paths,false).find(p=>p.i===0)
 const p=paths.find(p=>p.i===0)
 assert.equal(standard.labelX,p.lx-50);assert.equal(standard.labelY,p.ly-14)
 assert.equal(standard.x,p.lx);assert.equal(standard.y,p.ly)
})

test('map presentation reclaims unused space and enlarges geography without distortion',async()=>{
 const {layoutMapLabels,mapViewBox,mapInsets}=await import('../src/domain/geo.ts')
 const paths=makePaths(geo)
 const standard=mapViewBox(false),readable=mapViewBox(true)
 assert.ok(standard[2]<520&&standard[3]<690)
 assert.ok(readable[2]<=560)
 const labels=layoutMapLabels(paths,true)
 const mainland=labels.filter(l=>l.side!=='inset')
 assert.ok(mainland.every(l=>l.scale>=.85))
 assert.equal(new Set(mainland.map(l=>[l.scale,l.tx,l.ty].join(','))).size,1)
 const mainlandBounds=mainland.flatMap(l=>rings(l.d).flat().map(([x,y])=>[x*l.scale+l.tx,y*l.scale+l.ty]))
 assert.ok(Math.max(...mainlandBounds.map(p=>p[1]))<Math.min(...mapInsets(true).map(i=>i.y)))
 assert.ok(mainlandBounds.every(([x,y])=>x>=readable[0]&&x<=readable[0]+readable[2]&&y>=readable[1]&&y<=readable[1]+readable[3]))
})

test('viewport fit keeps the entire map and uses a readable label fallback only when necessary',async()=>{
 const {fitMapViewport,mapViewBox,mapInsets,layoutMapLabels}=await import('../src/domain/geo.ts')
 const paths=makePaths(geo)
 assert.deepEqual(fitMapViewport(300,400,[0,0,560,730],25),{scale:300/560,showLabels:true})
 assert.deepEqual(fitMapViewport(500,180,[0,0,560,730],25),{scale:180/730,showLabels:false})
 assert.deepEqual(fitMapViewport(0,0,[0,0,560,730],25),{scale:0,showLabels:false})
 const view=mapViewBox(true,true),labels=layoutMapLabels(paths,true,true),insets=mapInsets(true,true)
 assert.ok(view[3]<=450&&view[2]>view[3])
 assert.equal(labels.length,22)
 for(const l of labels){
  const all=rings(l.d).flat().map(([x,y])=>[x*l.scale+l.tx,y*l.scale+l.ty])
  assert.ok(all.every(([x,y])=>x>=view[0]&&x<=view[0]+view[2]&&y>=view[1]&&y<=view[1]+view[3]),'entire shape in landscape '+l.i)
  assert.ok(insidePath([(l.x-l.tx)/l.scale,(l.y-l.ty)/l.scale],l.d))
  const inset=insets.find(i=>i.i===l.i)
  if(inset)assert.ok(all.every(([x,y])=>x>=inset.x&&x<=inset.x+inset.w&&y>=inset.y&&y<=inset.y+inset.h),'entire island in landscape inset '+l.i)
 }
 for(const side of ['west','east']){
  const rail=labels.filter(l=>l.side===side).sort((a,b)=>a.y-b.y)
  assert.ok(rail.every(l=>l.labelY>=15&&l.labelY<=view[3]-15))
  for(let i=1;i<rail.length;i++)assert.ok(rail[i].labelY-rail[i-1].labelY>=30)
 }
 assert.equal(fitMapViewport(360,250,view,25).showLabels,true)
})

test('fitted map keeps all 22 labels and maximizes uniform mainland scale in real viewport coordinates',async()=>{
 const {layoutFittedMap}=await import('../src/domain/geo.ts')
 const paths=makePaths(geo)
 for(const [width,height] of [[280,360],[350,480],[490,220],[650,520],[760,420]])for(const english of [false,true]){
  const widths=Object.fromEntries(paths.map(p=>[p.i,english?78:36]))
  const result=layoutFittedMap(paths,width,height,widths)
  assert.equal(result.labels.length,22)
  assert.deepEqual(result.view,[0,0,width,height])
  assert.ok(result.fontSize>=12)
  const mainland=result.labels.filter(l=>l.side!=='inset')
  assert.equal(new Set(mainland.map(l=>[l.scale,l.tx,l.ty].join(','))).size,1)
  for(const l of result.labels){
   const points=rings(l.d).flat().map(([x,y])=>[x*l.scale+l.tx,y*l.scale+l.ty])
   assert.ok(points.every(([x,y])=>x>=-0.01&&x<=width+0.01&&y>=-0.01&&y<=height+0.01),'shape '+l.i)
   assert.ok(insidePath([(l.x-l.tx)/l.scale,(l.y-l.ty)/l.scale],l.d))
   const w=widths[l.i],left=l.textAnchor==='end'?l.labelX-w:l.textAnchor==='start'?l.labelX:l.labelX-w/2
   assert.ok(left>=0&&left+w<=width,'label width '+l.i)
   assert.ok(l.labelY>=result.fontSize/2&&l.labelY<=height-result.fontSize/2)
   const inset=result.insets.find(i=>i.i===l.i)
   if(inset)assert.ok(points.every(([x,y])=>x>=inset.x&&x<=inset.x+inset.w&&y>=inset.y&&y<=inset.y+inset.h))
  }
  for(const side of ['west','east']){
   const rail=mainland.filter(l=>l.side===side).sort((a,b)=>a.y-b.y)
   for(let i=1;i<rail.length;i++)assert.ok(rail[i].labelY-rail[i-1].labelY>=14)
  }
  const bounds=mainland.flatMap(l=>rings(l.d).flat().map(([x,y])=>[x*l.scale+l.tx,y*l.scale+l.ty]))
  const mapHeight=Math.max(...bounds.map(p=>p[1]))-Math.min(...bounds.map(p=>p[1]))
  assert.ok(mapHeight>=height*.43,'mainland must occupy meaningful available space '+width+'x'+height+' '+english)
 }
})
