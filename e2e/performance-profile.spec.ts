import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'

type Task={startTime:number;duration:number}
type ProfileWindow=Window&{__profileTasks?:Task[];__profileObserver?:PerformanceObserver;__profileLongTaskSupported?:boolean;__profileFrames?:number[];__profileFrameId?:number}
const routes=[['總覽','overview'],['議員','council'],['縣市長','mayor'],['名錄','people'],['來源','sources']] as const

// This spec is also runnable on the base revision: copy this file into a base worktree
// and run it against that revision's production build using the same browser/device settings.
test('production navigation and long-session performance sample',async({page,hasTouch},info)=>{
 test.skip(!['desktop','phone portrait','Android','iPhone WebKit'].includes(info.project.name),'representative desktop and mobile profiles')
 test.setTimeout(120000)
 await page.addInitScript(()=>{
  localStorage.setItem('election-refresh-seconds','0')
  localStorage.setItem('election-data-motion','false')
  const w=window as ProfileWindow
  w.__profileTasks=[]
  w.__profileFrames=[]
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
 await expect(page.locator('tbody tr')).toHaveCount(100)
 const coldDirectoryMs=Date.now()-start
 const navigation=page.getByRole('navigation',{name:'分析分類'})
 const samples:{cycle:number;route:string;ms:number;domNodes:number;workers:number}[]=[]
 for(let cycle=0;cycle<3;cycle++){
  for(const [name,path] of routes){
   const begin=Date.now(),link=navigation.getByRole('link',{name,exact:true})
   if(hasTouch)await link.tap();else await link.click()
   await expect(page).toHaveURL(new RegExp('#/'+path+'(?:[?]|$)'))
   if(['overview','council','mayor'].includes(path))await expect(page.getByTestId('map').locator('path.county')).toHaveCount(22)
   if(path==='people')await expect(page.locator('tbody tr')).toHaveCount(100)
   if(path==='sources')await expect(page.getByTestId('monitor-note')).toBeVisible()
   samples.push({cycle,route:path,ms:Date.now()-begin,domNodes:await page.locator('*').count(),workers:page.workers().length})
  }
 }
 const diagnostics=await page.evaluate(()=>{
  const w=window as ProfileWindow
  const tasks=w.__profileTasks??[]
  for(const e of w.__profileObserver?.takeRecords()??[])tasks.push({startTime:e.startTime,duration:e.duration})
  w.__profileObserver?.disconnect()
  if(w.__profileFrameId!==undefined)cancelAnimationFrame(w.__profileFrameId)
  const intervals=[...(w.__profileFrames??[])].sort((a,b)=>a-b)
  const frameIntervalP95Ms=intervals.length?intervals[Math.ceil(intervals.length*.95)-1]:null
  const heap=(performance as Performance&{memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize
  return {frameIntervalP95Ms,longTasksSupported:!!w.__profileLongTaskSupported,longTaskCount:w.__profileLongTaskSupported?tasks.length:null,maxLongTaskMs:w.__profileLongTaskSupported?Math.max(0,...tasks.map(t=>t.duration)):null,totalLongTaskMs:w.__profileLongTaskSupported?tasks.reduce((sum,t)=>sum+t.duration,0):null,heapBytes:heap??null,resources:performance.getEntriesByType('resource').length}
 })
 const data={project:info.project.name,fixtureBytes:readFileSync(new URL('../public/data/cec.json',import.meta.url)).length,coldDirectoryMs,snapshots,maps,samples,diagnostics}
 console.log('PERFORMANCE_PROFILE '+JSON.stringify(data))
 await info.attach('performance-profile.json',{body:JSON.stringify(data,null,2),contentType:'application/json'})
 expect(snapshots).toBe(1)
 expect(maps).toBe(1)
 await expect.poll(()=>page.workers().length).toBe(0)
 // A stable final route must not accumulate a second tree after repeatedly navigating.
 const sourceCounts=samples.filter(s=>s.route==='sources').map(s=>s.domNodes)
 expect(sourceCounts[2]).toBeLessThanOrEqual(sourceCounts[0]+20)
})
