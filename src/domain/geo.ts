const NAMES=["臺北市","新北市","桃園市","臺中市","臺南市","高雄市","宜蘭縣","新竹縣","苗栗縣","彰化縣","南投縣","雲林縣","嘉義縣","屏東縣","臺東縣","花蓮縣","澎湖縣","基隆市","新竹市","嘉義市","金門縣","連江縣"];
type Point=number[];type Ring=Point[];type Polygon=Ring[];type Geometry={type:'Polygon';coordinates:Polygon}|{type:'MultiPolygon';coordinates:Polygon[]};type Feature={type:'Feature';id?:string|number;properties?:Record<string,unknown>;geometry:Geometry};
const R=NAMES.map(name=>[name]);
const CODES=['63000','65000','68000','66000','67000','64000','10002','10004','10005','10007','10008','10009','10010','10013','10014','10015','10016','10017','10018','10020','09020','09007'];
function mapFeatures(j:unknown){if(!j||typeof j!=='object'||!('type' in j)||j.type!=='FeatureCollection'||!('features' in j)||!Array.isArray(j.features))throw Error('error.geo.notCollection');const out=new Map<number,Feature>();for(const f of j.features as Feature[]){let ps=Object.values(f.properties||{}).map(x=>String(x).replaceAll('台','臺'));let i=R.findIndex(r=>ps.includes(r[0]));if(i<0)i=CODES.findIndex(c=>ps.includes(c)||String(f.id)===c);if(i<0)continue;if(!['Polygon','MultiPolygon'].includes(f.geometry?.type))throw Error('error.geo.badGeometry');if(out.has(i))throw Error('error.geo.duplicate');out.set(i,f)}if(out.size!==22)throw new Error('error.geo.partial',{cause:{n:out.size}});return out}
const xy=([lon,lat]:Point)=>[255+(lon-120.85)*158,45+(25.35-lat)*174];
const inset=(i:number)=>i===20?{x:22,y:430,w:126,h:100,c:[118.32,24.44],scale:245}:i===21?{x:22,y:545,w:126,h:100,c:[119.94,26.16],scale:190}:null;
function proj(i:number,p:Point){const k=inset(i);return k?[k.x+k.w/2+(p[0]-k.c[0])*k.scale,k.y+k.h/2-(p[1]-k.c[1])*k.scale]:xy(p)}
function visible(i:number,ring:Ring){let p=ring[0];if(!p)return false;return i===20?Math.abs(p[0]-118.32)<.45&&Math.abs(p[1]-24.44)<.35:i===21?Math.abs(p[0]-119.94)<.5&&Math.abs(p[1]-26.16)<.4:p[0]>=119.1&&p[0]<=122.2&&p[1]>=21.8&&p[1]<=25.5}
// Even-odd test over all rings, so holes (e.g. Taipei inside New Taipei) count as outside.
function inside([x,y]:Point,rings:Ring[]){let c=false;for(const r of rings)for(let a=0,b=r.length-1;a<r.length;b=a++){const xa=r[a][0],ya=r[a][1],xb=r[b][0],yb=r[b][1];if((ya>y)!==(yb>y)&&x<(xb-xa)*(y-ya)/(yb-ya)+xa)c=!c}return c}
// Stops early once the point cannot beat the current best (floor), which keeps the search cheap.
function edgeDistance([x,y]:Point,rings:Ring[],floor:number){const f2=floor<0?-1:floor*floor;let m=Infinity;for(const r of rings)for(let a=0,b=r.length-1;a<r.length;b=a++){const xa=r[a][0],ya=r[a][1],dx=r[b][0]-xa,dy=r[b][1]-ya,t=Math.max(0,Math.min(1,((x-xa)*dx+(y-ya)*dy)/(dx*dx+dy*dy||1))),ex=x-xa-t*dx,ey=y-ya-t*dy,d=ex*ex+ey*ey;if(d<m){m=d;if(m<=f2)return Math.sqrt(m)}}return Math.sqrt(m)}
const area=(r:Ring)=>Math.abs(r.reduce((s,[x,y],j)=>{const [u,v]=r[(j+1)%r.length];return s+x*v-u*y},0))/2
// Pole-of-inaccessibility by coarse-to-fine grid search: the inside point farthest from every edge of the largest polygon.
function labelAnchor(polys:Ring[][]):Point{
 const rings=polys.reduce((a,b)=>area(b[0])>area(a[0])?b:a)
 const xs=rings[0].map(p=>p[0]),ys=rings[0].map(p=>p[1])
 let best:Point=rings[0][0],score=-1,cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2,w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys)
 for(let pass=0;pass<4;pass++){
  for(let a=0;a<=10;a++)for(let b=0;b<=10;b++){const p=[cx-w/2+w*a/10,cy-h/2+h*b/10];if(!inside(p,rings))continue;const d=edgeDistance(p,rings,score);if(d>score){score=d;best=p}}
  ;[cx,cy]=best;w/=3;h/=3
 }
 return best
}
export function makePaths(raw:unknown){return Array.from(mapFeatures(raw),([i,f])=>{
 const polys=(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).filter(p=>visible(i,p[0])).map(poly=>poly.map(ring=>ring.map(p=>proj(i,p))))
 const d=polys.flatMap(poly=>poly.map(ring=>ring.map((p,j)=>(j?'L':'M')+p[0].toFixed(2)+','+p[1].toFixed(2)).join(' ')+' Z')).join(' ')
 if(!d)throw new Error('error.geo.empty',{cause:{county:R[i][0]}})
 const [lx,ly]=labelAnchor(polys)
 return {i,d,lx,ly}
})}
export type MapPath=ReturnType<typeof makePaths>[number]
// Leader-line offsets (SVG units) for counties too small to hold their own name.
export const LABEL_OFFSETS:Record<number,[number,number]>={0:[-50,-14],17:[44,-14],18:[-52,10],19:[-48,8]}

// Readable layout uses the same projected geography. Uniform transforms preserve
// shape and anchor alignment; the three island groups have explicit inset frames.
type Side='west'|'east'|'inset'|'standard'
type Label=MapPath&{x:number;y:number;labelX:number;labelY:number;scale:number;tx:number;ty:number;side:Side;textAnchor:'start'|'middle'|'end';leader:Point[]}
const WEST=new Set([2,3,4,5,7,8,9,11,12,13,18,19])
const ISLANDS:Record<number,{scale:number;tx:number;ty:number}>={16:{scale:.65,tx:65,ty:385},20:{scale:.9,tx:198,ty:200},21:{scale:.9,tx:386,ty:92}}
export const mapViewBox=(readable:boolean,wide=false):readonly [number,number,number,number]=>wide?[0,0,650,450]:readable?[0,0,560,730]:[0,32,466,636]
export function fitMapViewport(width:number,height:number,view:readonly [number,number,number,number],fontSize:number){
 const scale=Math.max(0,Math.min(width/view[2],height/view[3]))
 return {scale,showLabels:scale*fontSize>=12}
}
const WIDE_ISLANDS:typeof ISLANDS={16:{scale:.65,tx:531,ty:-170},20:{scale:.9,tx:483,ty:-220},21:{scale:.9,tx:486,ty:-185}}
export const mapInsets=(readable:boolean,wide=false)=>wide?[
 {i:20,x:505,y:155,w:140,h:140},{i:21,x:505,y:305,w:140,h:140},{i:16,x:505,y:5,w:140,h:140}
]:readable?[
 {i:20,x:194,y:586,w:172,h:138},{i:21,x:380,y:586,w:172,h:138},{i:16,x:8,y:586,w:172,h:138}
]:[{i:20,x:22,y:430,w:126,h:100},{i:21,x:22,y:545,w:126,h:100}]
export function layoutMapLabels(paths:readonly MapPath[],readable:boolean,wide=false):Label[]{
 const labels:Label[]=paths.map(p=>{
  if(!readable){
   const [dx,dy]=LABEL_OFFSETS[p.i]??[0,0]
   return {...p,x:p.lx,y:p.ly,labelX:p.lx+dx,labelY:p.ly+dy,scale:1,tx:0,ty:0,side:'standard',textAnchor:'middle',leader:dx||dy?[[p.lx,p.ly],[p.lx+dx,p.ly+dy]]:[]}
  }
  const island=(wide?WIDE_ISLANDS:ISLANDS)[p.i],{scale,tx,ty}=island??(wide?{scale:.63,tx:70,ty:10}:{scale:.86,tx:40,ty:12})
  const x=p.lx*scale+tx,y=p.ly*scale+ty
  if(island){
   const inset=mapInsets(true,wide).find(i=>i.i===p.i)!
   const labelX=inset.x+inset.w/2,labelY=wide?inset.y+inset.h-20:699
   return {...p,x,y,labelX,labelY,scale,tx,ty,side:'inset',textAnchor:'middle',leader:[[x,y],[labelX,labelY-15]]}
  }
  const west=WEST.has(p.i)
  return {...p,x,y,labelX:west?144:wide?360:422,labelY:y,scale,tx,ty,side:west?'west':'east',textAnchor:west?'end':'start',leader:[]}
 })
 // Order by real latitude, then spread only as much as needed. Both line endpoints
 // keep that order; the elbow's diagonal segment stays outside the mainland.
 for(const side of ['west','east'] as const){
  const rail=labels.filter(l=>l.side===side).sort((a,b)=>a.y-b.y||a.i-b.i)
  let previous=-Infinity
  for(const l of rail){l.labelY=Math.max(l.y,previous+32);previous=l.labelY}
  if(!rail.length)continue
  const shift=rail.reduce((sum,l)=>sum+l.labelY-l.y,0)/rail.length
  const adjustment=Math.max(rail[rail.length-1].labelY-(wide?425:560),Math.min(shift,rail[0].labelY-35))
  for(const l of rail){
   l.labelY-=adjustment
   l.leader=[[l.x,l.y],[side==='west'?147:wide?350:418,l.y],[side==='west'?146:wide?357:420,l.labelY]]
  }
 }
 return labels
}
