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

const READABLE_LABELS:Record<number,[number,number]>={0:[260,35],1:[434,85],2:[260,85],3:[260,235],4:[260,440],5:[260,485],6:[434,185],7:[260,135],8:[260,185],9:[86,280],10:[260,300],11:[86,330],12:[260,395],13:[260,575],14:[434,490],15:[434,380],16:[86,380],17:[434,35],18:[86,120],19:[260,350],20:[85,505],21:[85,620]}
export function mapLabelLayout(path:MapPath,readable:boolean){
 const [dx,dy]=LABEL_OFFSETS[path.i]??[0,0]
 const [labelX,labelY]=readable?(READABLE_LABELS[path.i]??[path.lx,path.ly]):[path.lx+dx,path.ly+dy]
 return {x:path.lx,y:path.ly,labelX,labelY}
}
