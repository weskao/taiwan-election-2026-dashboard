const NAMES=["臺北市","新北市","桃園市","臺中市","臺南市","高雄市","宜蘭縣","新竹縣","苗栗縣","彰化縣","南投縣","雲林縣","嘉義縣","屏東縣","臺東縣","花蓮縣","澎湖縣","基隆市","新竹市","嘉義市","金門縣","連江縣"];
type Point=number[];type Ring=Point[];type Polygon=Ring[];type Geometry={type:'Polygon';coordinates:Polygon}|{type:'MultiPolygon';coordinates:Polygon[]};type Feature={type:'Feature';id?:string|number;properties?:Record<string,unknown>;geometry:Geometry};
const R=NAMES.map(name=>[name]);
const CODES=['63000','65000','68000','66000','67000','64000','10002','10004','10005','10007','10008','10009','10010','10013','10014','10015','10016','10017','10018','10020','09020','09007'];
function mapFeatures(j:unknown){if(!j||typeof j!=='object'||!('type' in j)||j.type!=='FeatureCollection'||!('features' in j)||!Array.isArray(j.features))throw Error('error.geo.notCollection');const out=new Map<number,Feature>();for(const f of j.features as Feature[]){let ps=Object.values(f.properties||{}).map(x=>String(x).replaceAll('台','臺'));let i=R.findIndex(r=>ps.includes(r[0]));if(i<0)i=CODES.findIndex(c=>ps.includes(c)||String(f.id)===c);if(i<0)continue;if(!['Polygon','MultiPolygon'].includes(f.geometry?.type))throw Error('error.geo.badGeometry');if(out.has(i))throw Error('error.geo.duplicate');out.set(i,f)}if(out.size!==22)throw new Error('error.geo.partial',{cause:{n:out.size}});return out}
const xy=([lon,lat]:Point)=>[255+(lon-120.85)*158,45+(25.35-lat)*174];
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
 const polys=(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).filter(p=>visible(i,p[0])).map(poly=>poly.map(ring=>ring.map(xy)))
 const d=polys.flatMap(poly=>poly.map(ring=>ring.map((p,j)=>(j?'L':'M')+p[0].toFixed(2)+','+p[1].toFixed(2)).join(' ')+' Z')).join(' ')
 if(!d)throw new Error('error.geo.empty',{cause:{county:R[i][0]}})
 let [lx,ly]=labelAnchor(polys)
 const bounds:[number,number,number,number]=[Infinity,Infinity,-Infinity,-Infinity]
 for(const poly of polys)for(const ring of poly)for(const [x,y] of ring){bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y)}
 // Hualien is long and narrow: the deepest interior point is near its southern end.
 // Prefer the geographic midpoint when it belongs to the county, with the safe pole as fallback.
 if(i===15){const center=[(bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2];if(polys.some(rings=>inside(center,rings)))[lx,ly]=center}
 // Precompute nearby interior alternatives once, in the geometry worker.
 const candidates:Point[]=[]
 for(let dx=-36;dx<=36;dx+=6)for(let dy=-36;dy<=36;dy+=6){
  if(!dx&&!dy)continue
  const p=[lx+dx,ly+dy]
  if(polys.some(rings=>inside(p,rings)&&edgeDistance(p,rings,2)>2))candidates.push(p)
 }
 candidates.sort((a,b)=>(a[0]-lx)**2+(a[1]-ly)**2-((b[0]-lx)**2+(b[1]-ly)**2))
 return {i,d,lx,ly,bounds,candidates}
})}
export type MapPath=ReturnType<typeof makePaths>[number]

// Mainland uses one uniform geographic transform; relocated islands use explicit insets.
const ISLAND_IDS=[16,20,21]
type Inset={x:number;y:number;w:number;h:number}
type Label=MapPath&{x:number;y:number;labelX:number;labelY:number;scale:number;tx:number;ty:number;textAnchor:'middle';leader:Point[];hitWidth:number;hitHeight:number;inset?:Inset}
type LabelBox={x:number;y:number;w:number;h:number}
export function layoutFittedMap(paths:readonly MapPath[],width:number,height:number,textWidths:Readonly<Record<number,number>>,fontSize=12,touchSize=0,placeLabels=true){
 const view:[number,number,number,number]=[0,0,width,height]
 if(!paths.length)return {view,fontSize,labels:[] as Label[]}
 const pad=5
 const halfWidth=(i:number)=>Math.max(touchSize/2,(textWidths[i]??fontSize*4)/2+1)
 // Short landscapes share the available rows while keeping each name readable.
 const widest=2*Math.max(...paths.map(p=>halfWidth(p.i)))
 const columns=Math.max(1,Math.floor((width-2*pad+2)/(widest+2)))
 const rows=Math.ceil(paths.length/columns)
 const rowHeight=(height-2*pad+2)/rows-2
 const compact=width<340&&height<240
 const halfH=compact&&!touchSize?fontSize*.72:Math.max(fontSize*.72+1,Math.min(rowHeight,Math.max(touchSize,fontSize*1.72+2))/2)
 const mainland=paths.filter(p=>!ISLAND_IDS.includes(p.i))
 const islands=ISLAND_IDS.flatMap(i=>paths.filter(p=>p.i===i))
 const land=mainland.length?mainland:paths
 const minX=Math.min(...land.map(p=>p.bounds[0])),minY=Math.min(...land.map(p=>p.bounds[1]))
 const maxX=Math.max(...land.map(p=>p.bounds[2])),maxY=Math.max(...land.map(p=>p.bounds[3]))
 const insetW=Math.min((width-2*pad-8)/3,Math.max(54,...islands.map(p=>2*halfWidth(p.i)+8)))
 const insetH=compact?Math.max(32,Math.min(44,2*halfH+12)):Math.min(width<400?56:76,(height-2*pad-8)/3)
 const insets=new Map(islands.map((p,index)=>[p.i,compact
  ?{x:pad+index*(insetW+4),y:height-pad-insetH,w:insetW,h:insetH}
  :{x:pad,y:height-pad-(3-index)*insetH-(2-index)*4,w:insetW,h:insetH}]))
 const centerX=(minX+maxX)/2,centerY=(minY+maxY)/2
 // Fit at the exact centre, reducing scale only if county bounds intersect an inset.
 let scale=Math.max(.0001,Math.min((width-2*pad)/Math.max(maxX-minX,.001),(height-2*pad)/Math.max(maxY-minY,.001)))
 const conflicts=(k:number)=>land.some(p=>{
  const [a,b,c,d]=p.bounds
  const left=width/2+(a-centerX)*k,right=width/2+(c-centerX)*k,top=height/2+(b-centerY)*k,bottom=height/2+(d-centerY)*k
  return [...insets.values()].some(f=>left<f.x+f.w+3&&right>f.x-3&&top<f.y+f.h+3&&bottom>f.y-3)
 })
 if(conflicts(scale)){
  let low=0,high=scale
  for(let n=0;n<18;n++){const mid=(low+high)/2;if(conflicts(mid))high=mid;else low=mid}
  scale=Math.max(.0001,low)
 }
 const tx=width/2-centerX*scale,ty=height/2-centerY*scale
 const labels:Label[]=paths.map(p=>{
  const inset=insets.get(p.i)
  if(!inset){
   const x=p.lx*scale+tx,y=p.ly*scale+ty
   return {...p,x,y,scale,tx,ty,labelX:x,labelY:y,textAnchor:'middle',leader:[],hitWidth:2*halfWidth(p.i),hitHeight:2*halfH}
  }
  const [x0,y0,x1,y1]=p.bounds
  const textHalf=fontSize*.72+1
  const labelY=inset.y+inset.h-textHalf-2
  const shapeH=Math.max(4,inset.h-2*textHalf-6),shapeW=Math.max(4,inset.w-10)
  const k=Math.min(shapeW/Math.max(x1-x0,.001),shapeH/Math.max(y1-y0,.001))
  const dx=inset.x+inset.w/2-(x0+x1)*k/2,dy=inset.y+3+shapeH/2-(y0+y1)*k/2
  const x=p.lx*k+dx,y=p.ly*k+dy,labelX=inset.x+inset.w/2
  return {...p,x,y,scale:k,tx:dx,ty:dy,labelX,labelY,textAnchor:'middle',leader:[[x,y],[labelX,labelY-textHalf]],hitWidth:2*halfWidth(p.i),hitHeight:2*halfH,inset}
 })
 if(!placeLabels)return {view,fontSize,labels}
 const fixedBoxes:LabelBox[]=labels.flatMap(l=>l.inset?[{x:l.inset.x+l.inset.w/2,y:l.inset.y+l.inset.h/2,w:l.inset.w/2,h:l.inset.h/2}]:[])
 const boxes:LabelBox[]=[...fixedBoxes],pending:Label[]=[]
 const halfW=(l:Label)=>Math.min(width/2-pad,l.hitWidth/2)
 const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n))
 const valid=(x:number,y:number,w:number)=>x-w>=pad&&x+w<=width-pad&&y-halfH>=pad&&y+halfH<=height-pad
 const overlaps=(x:number,y:number,w:number)=>boxes.some(b=>Math.abs(x-b.x)<w+b.w+1&&Math.abs(y-b.y)<halfH+b.h+1)
 const place=(l:Label,x:number,y:number,w:number)=>{
  l.labelX=x;l.labelY=y;boxes.push({x,y,w,h:halfH})
  const dx=x-l.x,dy=y-l.y
  const ratio=Math.min(1,w/Math.max(Math.abs(dx),.001),halfH/Math.max(Math.abs(dy),.001))
  l.leader=dx||dy?[[l.x,l.y],[x-dx*ratio,y-dy*ratio]]:[]
 }
 // First try the real interior anchor, then nearby verified interior points.
 // Only move the text outside the county if these positions are occupied.
 const area=(l:Label)=>(l.bounds[2]-l.bounds[0])*(l.bounds[3]-l.bounds[1])
 for(const l of labels.filter(l=>!l.inset).sort((a,b)=>Number(b.i===15)-Number(a.i===15)||area(b)-area(a)||a.i-b.i)){
  const w=halfW(l)
  const point=[[l.lx,l.ly],...l.candidates].find(([x,y])=>valid(x*scale+tx,y*scale+ty,w)&&!overlaps(x*scale+tx,y*scale+ty,w))
  if(point){
   l.x=point[0]*scale+tx;l.y=point[1]*scale+ty
   place(l,l.x,l.y,w)
  }else pending.push(l)
 }
 let crowded=false
 for(const l of pending){
  const w=halfW(l),left=pad+w,right=width-pad-w,top=pad+halfH,bottom=height-pad-halfH
  const x0=clamp(l.x,left,right),y0=clamp(l.y,top,bottom)
  // Search the edges of occupied rectangles, not every pixel or polygon.
  const xs=[x0,left,right,...boxes.flatMap(b=>[b.x-b.w-w-2,b.x+b.w+w+2])]
  const ys=[y0,top,bottom,...boxes.flatMap(b=>[b.y-b.h-halfH-2,b.y+b.h+halfH+2])]
  let best=Infinity,bx=x0,by=y0
  for(const x of xs)for(const y of ys){
   if(!valid(x,y,w)||overlaps(x,y,w))continue
   const d=(x-l.x)**2+(y-l.y)**2
   if(d<best){best=d;bx=x;by=y}
  }
  if(!Number.isFinite(best))crowded=true
  place(l,bx,by,w)
 }
 // Repack only when a very short viewport fragments the available space.
 if(crowded){
  const w=Math.max(...labels.map(halfW)),cols=Math.max(1,Math.floor((width-2*pad+2)/(2*w+2))),rows=Math.max(1,Math.floor((height-2*pad+1)/(2*halfH+1)))
  const available=compact?height-insetH-5:height
  const count=compact?Math.max(1,Math.floor((available-2*pad+1)/(2*halfH+1))):rows
  const pitch=count>1?(available-2*pad-2*halfH)/(count-1):0
  if(count===1||pitch>=2*halfH+1){
   const slots=Array.from({length:count*cols},(_,i)=>[
    cols===1?width/2:pad+w+(i%cols)*(width-2*pad-2*w)/(cols-1),
    count===1?available/2:pad+halfH+Math.floor(i/cols)*pitch
   ])
   boxes.length=0;boxes.push(...fixedBoxes)
   const free=slots.filter(([x,y])=>!overlaps(x,y,w))
   const movable=labels.filter(l=>!l.inset).sort((a,b)=>a.y-b.y||a.x-b.x)
   if(free.length>=movable.length)for(const l of movable){
    let best=0
    for(let i=1;i<free.length;i++)if((free[i][0]-l.x)**2+(free[i][1]-l.y)**2<(free[best][0]-l.x)**2+(free[best][1]-l.y)**2)best=i
    const [[x,y]]=free.splice(best,1)
    place(l,x,y,halfW(l))
   }
  }
 }
 return {view,fontSize,labels}
}
