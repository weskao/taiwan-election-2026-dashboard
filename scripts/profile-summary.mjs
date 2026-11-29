import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const median=values=>{
 if(!values.length||values.some(n=>typeof n!=='number'||!Number.isFinite(n)))return null
 const sorted=[...values].sort((a,b)=>a-b),mid=Math.floor(sorted.length/2)
 return sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2
}
const compare=(base,next)=>{
 const baseline=median(base),candidate=median(next)
 return {baseline,candidate,deltaPercent:baseline!==null&&baseline!==0&&candidate!==null?Math.round((candidate-baseline)/baseline*10000)/100:null}
}
export function compareProfiles(baseline,candidate){
 const all=[...baseline,...candidate]
 if(!baseline.length||!candidate.length||new Set(all.map(x=>x.fixtureBytes)).size!==1)throw Error('Profiles must use the same fixture')
 const projects=[...new Set(all.map(x=>x.project))]
 return Object.fromEntries(projects.map(project=>{
  const a=baseline.filter(x=>x.project===project),b=candidate.filter(x=>x.project===project)
  if(!a.length||a.length!==b.length)throw Error('Mismatched project sample count: '+project)
  const metric=read=>compare(a.map(read),b.map(read))
  const routes=[...new Set(all.flatMap(x=>x.samples.map(s=>s.route)))];
  return [project,{samples:a.length,coldDirectoryMs:metric(x=>x.coldDirectoryMs),snapshots:metric(x=>x.snapshots),maps:metric(x=>x.maps),maxLongTaskMs:metric(x=>x.diagnostics.maxLongTaskMs),longTaskCount:metric(x=>x.diagnostics.longTaskCount),totalLongTaskMs:metric(x=>x.diagnostics.totalLongTaskMs),heapBytes:metric(x=>x.diagnostics.heapBytes),frameIntervalP95Ms:metric(x=>x.diagnostics.frameIntervalP95Ms),warmRoutes:Object.fromEntries(routes.map(route=>[route,metric(x=>x.samples.filter(s=>s.route===route).at(-1)?.ms)]))}]
 }))
}
function readProfiles(file){
 return readFileSync(file,'utf8').split('\n').flatMap(line=>{
  const marker=line.indexOf('PERFORMANCE_PROFILE ')
  if(marker<0)return []
  const json=line.slice(marker+'PERFORMANCE_PROFILE '.length);return [JSON.parse(json.slice(0,json.lastIndexOf('}')+1))]
 })
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [, ,base,candidate,out]=process.argv
 if(!out)throw Error('Usage: node scripts/profile-summary.mjs baseline.log candidate.log summary.json')
 const summary=compareProfiles(readProfiles(base),readProfiles(candidate))
 writeFileSync(out,JSON.stringify(summary,null,2)+'\n')
 console.log(JSON.stringify(summary,null,2))
}
