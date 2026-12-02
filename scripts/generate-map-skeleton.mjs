import {readFileSync,writeFileSync} from 'node:fs'
import {makePaths} from '../src/domain/geo.ts'

function simplify(points){
 if(points.length<4)return points;
 const [a,z]=[points[0],points[points.length-1]],dx=z[0]-a[0],dy=z[1]-a[1];let max=0,index=0;
 for(let i=1;i<points.length-1;i++){const p=points[i],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1))),d=(p[0]-a[0]-t*dx)**2+(p[1]-a[1]-t*dy)**2;if(d>max){max=d;index=i}}
 if(max<=.55**2)return [a,z];return [...simplify(points.slice(0,index+1)).slice(0,-1),...simplify(points.slice(index))]
}
const simplifyPath=d=>d.split(' Z').filter(Boolean).map(r=>{const points=[...r.matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)].map(m=>[Number(m[1]),Number(m[2])]);const s=simplify(points);return (s.length<4?points:s).map((p,j)=>(j?'L':'M')+p.map(x=>x.toFixed(1)).join(',')).join(' ')+' Z'}).join(' ')
const paths=makePaths(JSON.parse(readFileSync(new URL('../public/maps/tw-counties.geojson',import.meta.url),'utf8')))).map(({i,d,bounds})=>({i,d:simplifyPath(d),lx:(bounds[0]+bounds[2])/2,ly:(bounds[1]+bounds[3])/2,bounds,candidates:[]}))
const header="// Generated from public/maps/tw-counties.geojson by scripts/generate-map-skeleton.mjs.\nimport type {MapPath} from './geo'\nexport const mapSkeletonPaths: readonly MapPath[] = [\n"
writeFileSync(new URL('../src/domain/mapSkeleton.ts',import.meta.url),header+paths.map(p=>' '+JSON.stringify(p)).join(',\n')+'\n]\n')
