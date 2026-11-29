import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
import {attributeLongTasks} from '../scripts/profile-summary.mjs'

type Task={startTime:number;duration:number}
type ProfileWindow=Window&{__profileTasks?:Task[];__profileObserver?:PerformanceObserver;__profileLongTaskSupported?:boolean;__profileFrames?:number[];__profileFrameId?:number;__layoutObserver?:PerformanceObserver;__layoutShiftScore?:number}
const routes=[['總覽','overview'],['議員','council'],['縣市長','mayor'],['名錄','people'],['來源','sources']] as const

// This spec is also runnable on the base revision: copy this file into a base worktree
// and run it against that revision's production build using the same browser/device settings.
test('production navigation and long-session performance sample',async({page,hasTouch,browserName},info)=>{
 test.skip(!['desktop','phone portrait','Android','iPhone WebKit'].includes(info.project.name),'representative desktop and mobile profiles')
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
 await expect(page.getByTestId('live-status')).toContainText('已更新')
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
