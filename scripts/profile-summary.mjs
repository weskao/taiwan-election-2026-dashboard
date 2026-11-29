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
// Attribute by task start, not overlap: each task belongs to exactly one phase.
export function attributeLongTasks(tasks,phases){
 if(tasks===null)return null
 const results=Object.fromEntries([...new Set([...phases.map(p=>p.name),'unassigned'])].map(name=>[name,{count:0,totalMs:0,maxMs:0}]))
 for(const task of tasks){
  const phase=phases.find(p=>task.startTime>=p.start&&task.startTime<p.end)
  const bucket=results[phase?.name??'unassigned']
  bucket.count++;bucket.totalMs+=task.duration;bucket.maxMs=Math.max(bucket.maxMs,task.duration)
 }
 return results
}
export function compareProfiles(baseline,candidate){
 const all=[...baseline,...candidate]
 if(!baseline.length||!candidate.length||new Set(all.map(x=>x.fixtureBytes)).size!==1)throw Error('Profiles must use the same fixture')
 const projects=[...new Set(all.map(x=>x.project))]
 return Object.fromEntries(projects.map(project=>{
  const a=baseline.filter(x=>x.project===project),b=candidate.filter(x=>x.project===project)
  if(!a.length||a.length!==b.length)throw Error('Mismatched project sample count: '+project)
  const metric=read=>compare(a.map(read),b.map(read))
  const routes=[...new Set([...a,...b].flatMap(x=>x.samples.map(s=>s.route)))];
  const routeMetric=key=>Object.fromEntries(routes.map(route=>[route,metric(x=>x.samples.filter(s=>s.route===route).at(-1)?.[key])]))
  const phases=[...new Set([...a,...b].flatMap(x=>Object.keys(x.longTasksByPhase??{})))]
  return [project,{samples:a.length,coldDirectoryMs:metric(x=>x.coldDirectoryMs),snapshots:metric(x=>x.snapshots),maps:metric(x=>x.maps),maxLongTaskMs:metric(x=>x.diagnostics.maxLongTaskMs),longTaskCount:metric(x=>x.diagnostics.longTaskCount),totalLongTaskMs:metric(x=>x.diagnostics.totalLongTaskMs),heapBytes:metric(x=>x.diagnostics.heapBytes),layoutShiftScore:metric(x=>x.diagnostics.layoutShiftScore),frameIntervalP95Ms:metric(x=>x.diagnostics.frameIntervalP95Ms),warmRoutes:routeMetric('ms'),warmRouteDomNodes:routeMetric('domNodes'),peakCheckpointWorkers:metric(x=>x.samples.length?Math.max(...x.samples.map(s=>s.workers)):null),longTasksByPhase:Object.fromEntries(phases.map(phase=>[phase,Object.fromEntries(['count','totalMs','maxMs'].map(key=>[key,metric(x=>x.longTasksByPhase?.[phase]?.[key])]))]))}]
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
