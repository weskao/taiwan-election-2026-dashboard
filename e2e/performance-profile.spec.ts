import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
import {attributeLongTasks} from '../scripts/profile-summary.mjs'

type Task={startTime:number;duration:number}
type ProfileWindow=Window&{__profileTasks?:Task[];__profileObserver?:PerformanceObserver;__profileLongTaskSupported?:boolean;__profileFrames?:number[];__profileFrameId?:number;__layoutObserver?:PerformanceObserver;__layoutShiftScore?:number}
const routes=[['總覽','overview'],['議員','council'],['縣市長','mayor'],['名錄','people'],['來源','sources']] as const

// This spec is also runnable on the base revision: copy this file into a base worktree
// and run it against that revision's production build using the same browser/device settings.
test('production navigation and long-session performance sample',async({page,hasTouch,browserName},info)=>{
 test.skip(process.env.PROFILE_LIVE_REFRESH==='1'||!['desktop','phone portrait','Android','iPhone WebKit'].includes(info.project.name),'representative navigation profiles')
 const cycles=Number(process.env.PROFILE_CYCLES??3)
 if(!Number.isInteger(cycles)||cycles<3||cycles>30)throw Error('PROFILE_CYCLES must be an integer from 3 to 30')
 test.setTimeout(cycles>3?600000:120000)
 // Diagnostic CDP capture is separate from the standard timing comparison.
 const captureCPU=process.env.PROFILE_CPU_TRACE==='1'&&browserName==='chromium'
 const captureLayout=process.env.PROFILE_LAYOUT_TRACE==='1'&&browserName==='chromium'
 const captureHeap=process.env.PROFILE_HEAP_GC==='1'&&browserName==='chromium'
 const cdp=captureCPU||captureLayout||captureHeap?await page.context().newCDPSession(page):undefined
 if(cdp&&captureCPU){await cdp.send('Profiler.enable');await cdp.send('Profiler.start')}
 if(cdp&&captureLayout)await cdp.send('Tracing.start',{categories:'devtools.timeline,blink.user_timing,disabled-by-default-devtools.timeline',transferMode:'ReturnAsStream'})
 const retainedHeap:{cycle:number;usedBytes:number}[]=[]
 await page.addInitScript(()=>{
  localStorage.setItem('election-refresh-seconds','0')
  localStorage.setItem('election-data-motion','false')
  const w=window as ProfileWindow
  w.__profileTasks=[]
  w.__profileFrames=[]
  // Raw cumulative unexpected shifts for the whole scripted session (not a Core Web Vitals CLS window).
  if(typeof PerformanceObserver!=='undefined'&&PerformanceObserver.supportedEntryTypes?.includes('layout-shift')){
   w.__layoutShiftScore=0
   w.__layoutObserver=new PerformanceObserver(list=>{for(const entry of list.getEntries() as (PerformanceEntry&{value:number;hadRecentInput:boolean})[])if(!entry.hadRecentInput)w.__layoutShiftScore!+=entry.value})
   w.__layoutObserver.observe({type:'layout-shift',buffered:true})
  }
  let last:number|undefined
  function frame(time:number){
   if(last!==undefined&&w.__profileFrames!.length<10000)w.__profileFrames!.push(time-last)
   last=time;w.__profileFrameId=requestAnimationFrame(frame)
  }
  w.__profileFrameId=requestAnimationFrame(frame)
  w.__profileLongTaskSupported=typeof PerformanceObserver!=='undefined'&&PerformanceObserver.supportedEntryTypes?.includes('longtask')
  if(w.__profileLongTaskSupported){
   w.__profileObserver=new PerformanceObserver(list=>{
    for(const e of list.getEntries())w.__profileTasks!.push({startTime:e.startTime,duration:e.duration})
   })
   w.__profileObserver.observe({type:'longtask',buffered:true})
  }
 })
 let snapshots=0,maps=0
 page.on('request',request=>{
  const path=new URL(request.url()).pathname
  if(path.endsWith('/data/cec.json'))snapshots++
  if(path.endsWith('/maps/tw-counties.geojson'))maps++
 })
 const start=Date.now()
 await page.goto('/#/people')
 const refresh=page.getByRole('button',{name:'立即更新',exact:true})
 if(hasTouch)await refresh.tap();else await refresh.click()
 await expect(page.getByTestId('live-status')).toHaveAttribute('data-refresh-state',/^status\.(updated|checked)$/)
 await expect(page.locator('[data-testid="directory-list"] > li, [data-testid="directory-table"] tbody tr')).toHaveCount(100)
 const coldDirectoryMs=Date.now()-start
 const phases:{name:string;start:number;end:number}[]=[{name:'cold',start:0,end:await page.evaluate(()=>performance.now())}]
 const navigation=page.getByRole('navigation',{name:'分析分類'})
 const samples:{cycle:number;route:string;ms:number;domNodes:number;workers:number;heapBytes:number|null}[]=[]
 for(let cycle=0;cycle<cycles;cycle++){
  for(const [name,path] of routes){
   const phaseStart=await page.evaluate(()=>performance.now())
   const begin=Date.now(),link=navigation.getByRole('link',{name,exact:true})
   if(hasTouch)await link.tap();else await link.click()
   await expect(page).toHaveURL(new RegExp('#/'+path+'(?:[?]|$)'))
   // The hash and global monitor can update before the route component finishes mounting.
   // Each checkpoint waits for its own content, not the previous route's shared map/heading.
   if(path==='overview')await expect(page.getByTestId('overview-national')).toBeVisible()
   if(path==='council')await expect(page.getByTestId('seat-columns')).toBeVisible()
   if(path==='mayor')await expect(page.getByTestId('race')).toHaveCount(22)
   if(['overview','council','mayor'].includes(path))await expect(page.getByTestId('map').locator('path.county')).toHaveCount(22)
   if(path==='people')await expect(page.locator('[data-testid="directory-list"] > li, [data-testid="directory-table"] tbody tr')).toHaveCount(100)
   if(path==='sources'){
    await expect(page.getByTestId('sources-article')).toBeVisible()
    await expect(page.getByTestId('map')).toHaveCount(0)
    await expect(page.locator('[data-testid="directory-list"],[data-testid="directory-table"]')).toHaveCount(0)
   }
   const ms=Date.now()-begin
   const checkpoint=await page.evaluate(()=>({end:performance.now(),domNodes:document.querySelectorAll('*').length,heapBytes:(performance as Performance&{memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize??null}))
   phases.push({name:path,start:phaseStart,end:checkpoint.end})
   samples.push({cycle,route:path,ms,domNodes:checkpoint.domNodes,workers:page.workers().length,heapBytes:checkpoint.heapBytes})
   // Only separate diagnostic sessions use forced GC; never perturb standard timings.
   if(cdp&&captureHeap&&path==='sources'&&(cycle===0||cycle===cycles-1)){
    await cdp.send('HeapProfiler.collectGarbage')
    const {usedSize}=await cdp.send('Runtime.getHeapUsage')
    retainedHeap.push({cycle,usedBytes:usedSize})
   }
  }
 }
 const diagnostics=await page.evaluate(()=>{
  const w=window as ProfileWindow
  const tasks=w.__profileTasks??[]
  for(const e of w.__profileObserver?.takeRecords()??[])tasks.push({startTime:e.startTime,duration:e.duration})
  w.__profileObserver?.disconnect()
  for(const entry of (w.__layoutObserver?.takeRecords()??[]) as (PerformanceEntry&{value:number;hadRecentInput:boolean})[])if(!entry.hadRecentInput)w.__layoutShiftScore!+=entry.value
  w.__layoutObserver?.disconnect()
  if(w.__profileFrameId!==undefined)cancelAnimationFrame(w.__profileFrameId)
  const intervals=[...(w.__profileFrames??[])].sort((a,b)=>a-b)
  const frameIntervalP95Ms=intervals.length?intervals[Math.ceil(intervals.length*.95)-1]:null
  const heap=(performance as Performance&{memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize
  return {tasks:w.__profileLongTaskSupported?tasks:null,layoutShiftScore:w.__layoutShiftScore??null,frameIntervalP95Ms,longTasksSupported:!!w.__profileLongTaskSupported,longTaskCount:w.__profileLongTaskSupported?tasks.length:null,maxLongTaskMs:w.__profileLongTaskSupported?Math.max(0,...tasks.map(t=>t.duration)):null,totalLongTaskMs:w.__profileLongTaskSupported?tasks.reduce((sum,t)=>sum+t.duration,0):null,heapBytes:heap??null,resources:performance.getEntriesByType('resource').length}
 })
 const {tasks,...metrics}=diagnostics
 const longTasksByPhase=attributeLongTasks(tasks,phases)
 if(cdp&&captureCPU){const {profile}=await cdp.send('Profiler.stop');await info.attach('navigation.cpuprofile',{body:JSON.stringify(profile),contentType:'application/json'})}
 if(cdp&&captureLayout){
  const complete=new Promise<{stream?:string}>(resolve=>cdp.once('Tracing.tracingComplete',resolve))
  await cdp.send('Tracing.end')
  const {stream}=await complete
  if(!stream)throw Error('Chromium layout trace stream is unavailable')
  const chunks:Buffer[]=[]
  try{
   for(;;){const part=await cdp.send('IO.read',{handle:stream});chunks.push(Buffer.from(part.data,part.base64Encoded?'base64':'utf8'));if(part.eof)break}
  }finally{await cdp.send('IO.close',{handle:stream})}
  await info.attach('navigation.trace.json',{body:Buffer.concat(chunks),contentType:'application/json'})
 }
 await cdp?.detach()
 const data={project:info.project.name,fixtureBytes:readFileSync(new URL('../public/data/cec.json',import.meta.url)).length,coldDirectoryMs,snapshots,maps,samples,diagnostics:metrics,longTasksByPhase,retainedHeap}
 console.log('PERFORMANCE_PROFILE '+JSON.stringify(data))
 await info.attach('performance-profile.json',{body:JSON.stringify({...data,phases,longTasks:tasks},null,2),contentType:'application/json'})
 // Record baseline behavior as-is; only the candidate enforces optimized resource budgets.
 if(process.env.PROFILE_BASELINE==='1')return
 expect(snapshots).toBe(1)
 expect(maps).toBe(1)
 await expect.poll(()=>page.workers().length).toBe(0)
 // A stable final route must not accumulate a second tree after repeatedly navigating.
 const sourceCounts=samples.filter(s=>s.route==='sources').map(s=>s.domNodes)
 expect(Math.max(...sourceCounts)).toBeLessThanOrEqual(sourceCounts[0]+20)
})

/** Run identical snapshot mutations and actual refresh UI on base and candidate builds. */
test('live refresh performance sample',async({page},info)=>{
 test.skip(process.env.PROFILE_LIVE_REFRESH!=='1'||!['desktop','Android','iPhone WebKit'].includes(info.project.name),'opt-in refresh profiling')
 test.setTimeout(120000)
 const raw=readFileSync(new URL('../public/data/cec.json',import.meta.url),'utf8')
 const fixture=JSON.parse(raw) as import('../src/services/cecSnapshot').CecSnapshot
 const stamp=Date.parse(fixture.collectedAt??'2026-11-28T00:00:00Z')
 let round=0,requests=0,maps=0
 page.on('request',req=>{if(new URL(req.url()).pathname.endsWith('/maps/tw-counties.geojson'))maps++})
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(()=>{localStorage.setItem('election-refresh-seconds','0');localStorage.setItem('election-data-motion','true')})
 await page.route('**/data/cec.json',route=>{
  requests++
  const next=structuredClone(fixture),t=stamp+round*120000
  next.collectedAt=new Date(t).toISOString()
  for(const observation of Object.values(next.mayors)){
   observation.collectedAt=next.collectedAt
   const m=observation.result
   if(round&&m[2]>0){m[2]+=round*101;m[6]+=round*53}
  }
  for(const observation of Object.values(next.council)){
   observation.collectedAt=next.collectedAt
   if(round){
    for(const p of observation.result.people)p.votes+=round*(p.number%3+1)*17
    observation.result.people.sort((a,b)=>b.votes-a.votes||a.number-b.number)
   }
  }
  return route.fulfill({json:next})
 })
 const started=Date.now()
 await page.goto('/#/mayor')
 // DOM click intentionally avoids scroll/focus changes, using the same store refresh path as the timer.
 const button=page.locator('#monitor').getByRole('button',{name:'立即更新',exact:true})
 const status=page.getByTestId('live-status')
 await button.evaluate((el:HTMLElement)=>el.click())
 await expect(status).toHaveAttribute('data-refresh-state',/^status\.(updated|checked)$/)
 await expect(page.getByTestId('map-inspector')).toBeVisible()
 const coldDirectoryMs=Date.now()-started
 const samples:{cycle:number;route:string;ms:number;domNodes:number;workers:number;heapBytes:number|null}[]=[]
 const phases:{name:string;start:number;end:number}[]=[]
 await page.evaluate(()=>{
  const w=window as ProfileWindow
  w.__profileTasks=[];w.__profileFrames=[];w.__layoutShiftScore=0
  const supported=PerformanceObserver.supportedEntryTypes??[]
  w.__profileLongTaskSupported=supported.includes('longtask')
  if(w.__profileLongTaskSupported){
   w.__profileObserver=new PerformanceObserver(list=>{for(const e of list.getEntries())w.__profileTasks!.push({startTime:e.startTime,duration:e.duration})})
   w.__profileObserver.observe({type:'longtask'})
  }
  if(supported.includes('layout-shift')){
   w.__layoutObserver=new PerformanceObserver(list=>{for(const e of list.getEntries() as (PerformanceEntry&{value:number;hadRecentInput:boolean})[])if(!e.hadRecentInput)w.__layoutShiftScore!+=e.value})
   w.__layoutObserver.observe({type:'layout-shift'})
  }
  let last:number|undefined
  const frame=(t:number)=>{if(last!==undefined&&w.__profileFrames!.length<10000)w.__profileFrames!.push(t-last);last=t;w.__profileFrameId=requestAnimationFrame(frame)}
  w.__profileFrameId=requestAnimationFrame(frame)
 })
 for(const [name,path] of [['縣市長','mayor'],['議員','council'],['名錄','people']] as const){
  await page.getByRole('navigation',{name:'分析分類'}).getByRole('link',{name,exact:true}).click()
  await expect(page).toHaveURL(new RegExp('#/'+path+'(?:[?]|$)'))
  // A hash change may precede the new route mount, especially on mobile WebKit.
  if(path==='mayor')await expect(page.getByTestId('race')).toHaveCount(22)
  if(path==='council')await expect(page.getByTestId('seat-columns')).toBeVisible()
  if(path==='people')await expect(page.locator('[data-testid="directory-list"] > li, [data-testid="directory-table"] tbody tr')).toHaveCount(100)
  const target=path==='people'?page.locator('[data-testid="directory-list"] > li, [data-testid="directory-table"] tbody tr').first():page.getByTestId('map-inspector')
  await expect(target).toBeVisible()
  await target.scrollIntoViewIfNeeded()
  for(let cycle=0;cycle<2;cycle++){
   const before=await status.textContent(),phaseStart=await page.evaluate(()=>performance.now()),begin=Date.now()
   round++
   await button.evaluate((el:HTMLElement)=>el.click())
   await expect(status).not.toHaveText(before??'')
   await expect(status).toHaveAttribute('data-refresh-state',/^status\.(updated|checked)$/)
   const ms=Date.now()-begin
   // Fixed post-commit window includes the entire finite update transition on both revisions.
   await page.waitForTimeout(650)
   const checkpoint=await page.evaluate(()=>({end:performance.now(),domNodes:document.querySelectorAll('*').length,heapBytes:(performance as Performance&{memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize??null}))
   phases.push({name:path,start:phaseStart,end:checkpoint.end})
   samples.push({cycle,route:path,ms,domNodes:checkpoint.domNodes,workers:page.workers().length,heapBytes:checkpoint.heapBytes})
  }
 }
 const {tasks,...diagnostics}=await page.evaluate(()=>{
  const w=window as ProfileWindow
  const tasks=w.__profileTasks??[]
  for(const e of w.__profileObserver?.takeRecords()??[])tasks.push({startTime:e.startTime,duration:e.duration})
  w.__profileObserver?.disconnect()
  for(const e of (w.__layoutObserver?.takeRecords()??[]) as (PerformanceEntry&{value:number;hadRecentInput:boolean})[])if(!e.hadRecentInput)w.__layoutShiftScore!+=e.value
  w.__layoutObserver?.disconnect()
  if(w.__profileFrameId!==undefined)cancelAnimationFrame(w.__profileFrameId)
  const frames=[...(w.__profileFrames??[])].sort((a,b)=>a-b),supported=!!w.__profileLongTaskSupported
  return {tasks:supported?tasks:null,frameIntervalP95Ms:frames.length?frames[Math.ceil(frames.length*.95)-1]:null,layoutShiftScore:PerformanceObserver.supportedEntryTypes.includes('layout-shift')?w.__layoutShiftScore??0:null,longTaskCount:supported?tasks.length:null,maxLongTaskMs:supported?Math.max(0,...tasks.map(x=>x.duration)):null,totalLongTaskMs:supported?tasks.reduce((n,x)=>n+x.duration,0):null,heapBytes:(performance as Performance&{memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize??null}
 })
 const data={project:info.project.name,fixtureBytes:Buffer.byteLength(raw),coldDirectoryMs,snapshots:requests,maps,samples,diagnostics,longTasksByPhase:attributeLongTasks(tasks,phases)}
 console.log('PERFORMANCE_PROFILE '+JSON.stringify(data))
 await info.attach('live-refresh-profile.json',{body:JSON.stringify({...data,phases,longTasks:tasks},null,2),contentType:'application/json'})
 if(process.env.PROFILE_BASELINE!=='1'){expect(requests).toBe(7);expect(maps).toBe(1)}
})
