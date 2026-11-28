import snapshot from './snapshot.json'
const R=snapshot.rows;
const CODES=['63000','65000','68000','66000','67000','64000','10002','10004','10005','10007','10008','10009','10010','10013','10014','10015','10016','10017','10018','10020','09020','09007'];
const CENTERS=[[121.56,25.04],[121.59,24.87],[121.19,24.97],[120.87,24.28],[120.24,23.16],[120.65,23.02],[121.65,24.58],[121.16,24.70],[120.88,24.53],[120.42,23.96],[120.91,23.79],[120.35,23.70],[120.60,23.43],[120.66,22.30],[121.10,22.92],[121.36,23.56],[119.59,23.58],[121.74,25.13],[120.96,24.80],[120.45,23.48],[118.33,24.44],[119.94,26.16]];
function mapFeatures(j){if(j.type!=='FeatureCollection'||!Array.isArray(j.features))throw Error('圖資非 GeoJSON FeatureCollection');let out=new Map();for(const f of j.features){let ps=Object.values(f.properties||{}).map(x=>String(x).replaceAll('台','臺'));let i=R.findIndex(r=>ps.includes(r[0]));if(i<0)i=CODES.findIndex(c=>ps.includes(c)||String(f.id)===c);if(i<0)continue;if(!['Polygon','MultiPolygon'].includes(f.geometry?.type))throw Error('行政區幾何格式錯誤');if(out.has(i))throw Error('縣市界線重複');out.set(i,f)}if(out.size!==22)throw Error('圖資僅辨識 '+out.size+' / 22 縣市');return out}
const xy=([lon,lat])=>[255+(lon-120.85)*158,45+(25.35-lat)*174];
const inset=i=>i===20?{x:22,y:430,w:126,h:100,c:[118.32,24.44],scale:245}:i===21?{x:22,y:545,w:126,h:100,c:[119.94,26.16],scale:190}:null;
function proj(i,p){const k=inset(i);return k?[k.x+k.w/2+(p[0]-k.c[0])*k.scale,k.y+k.h/2-(p[1]-k.c[1])*k.scale]:xy(p)}
function visible(i,ring){let p=ring[0];if(!p)return false;return i===20?Math.abs(p[0]-118.32)<.45&&Math.abs(p[1]-24.44)<.35:i===21?Math.abs(p[0]-119.94)<.5&&Math.abs(p[1]-26.16)<.4:p[0]>=119.1&&p[0]<=122.2&&p[1]>=21.8&&p[1]<=25.5}
export function makePaths(raw){return Array.from(mapFeatures(raw),([i,f])=>{const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;const d=polys.filter(p=>visible(i,p[0])).flatMap(poly=>poly.map(ring=>ring.map((p,j)=>{const [x,y]=proj(i,p);return (j?'L':'M')+x.toFixed(2)+','+y.toFixed(2)}).join(' ')+' Z')).join(' ');if(!d)throw Error(R[i][0]+' geometry empty');return {i,d}})}
const offsets={0:[-56,-15],1:[42,17],2:[-52,-7],7:[48,-4],18:[-62,16],17:[48,-14],19:[-55,12],12:[42,16],5:[-45,15]};
export const labels=R.slice(0,20).map((r,i)=>{const [x,y]=proj(i,CENTERS[i]),[dx,dy]=offsets[i]||[0,0];return {name:r[0],i,x,y,dx,dy}})
