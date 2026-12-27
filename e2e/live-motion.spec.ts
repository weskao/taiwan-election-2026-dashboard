import {interactWithCounty} from './fixtures/mapInteraction'
import {test,expect,type Page} from '@playwright/test'
import {readFileSync} from 'node:fs'
import type {CecSnapshot} from '../src/services/cecSnapshot'
import {cecCodes,councilDistricts} from './fixtures/sources'
import {parseCecMayor,parseCecCouncil} from '../src/services/cecMayor'
import {mayorSeatCounts} from '../src/domain/model'
import {cecFragment} from '../tests/fixtures/cecFragment.mjs'

const noOverflow=(page:Page)=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)
const nav=(page:Page,name:string)=>page.getByRole('navigation',{name:'分析分類'}).getByRole('link',{name,exact:true}).click()
const detail=(page:Page)=>page.locator('[data-county-detail]')
const county=(page:Page,name:string)=>page.getByTestId('map').getByRole('button',{name:new RegExp('^'+name)})
test.beforeEach(async({page})=>{
 await page.addInitScript(()=>{if(localStorage.getItem('election-refresh-seconds')===null)localStorage.setItem('election-refresh-seconds','0')})
 await page.goto('/#/council')
})

// The modal intentionally hides the monitor from the accessibility tree. Never
// click through its backdrop: exercise the real scheduler while the panel is open.
const refreshButton=(page:Page)=>page.locator('#monitor button[aria-busy]')
async function waitForRefreshIdle(page:Page){
 await expect(refreshButton(page)).toHaveAttribute('aria-busy','false')
}
async function refreshNow(page:Page){
 const button=refreshButton(page)
 await waitForRefreshIdle(page)
 const response=page.waitForResponse(r=>r.url().includes('/data/cec.json'))
 await button.evaluate((el:HTMLButtonElement)=>el.click())
 await response
 await waitForRefreshIdle(page)
}
async function refreshOpenPanel(page:Page,seconds=60){
 await waitForRefreshIdle(page)
 const response=page.waitForResponse(r=>r.url().includes('/data/cec.json'))
 await page.clock.runFor((seconds+2)*1000)
 await response
 await waitForRefreshIdle(page)
}
const countyNames=['臺北市','新北市','桃園市','臺中市','臺南市','高雄市','宜蘭縣','新竹縣','苗栗縣','彰化縣','南投縣','雲林縣','嘉義縣','屏東縣','臺東縣','花蓮縣','澎湖縣','基隆市','新竹市','嘉義市','金門縣','連江縣']
async function mockMayorSnapshots(page:Page,body:(i:number)=>{status:number;body:string}){
 const history:{t:number;v:number[]}[]=[]
 await page.route('**/data/cec.json',r=>{
  const items=countyNames.map((_,i)=>body(i))
  if(items.some(item=>item.status!==200))return r.fulfill({status:503,body:'unavailable'})
  const results=items.map((item,i)=>parseCecMayor(item.body,countyNames[i]))
  const t=Date.UTC(2026,10,28)+history.length*86400000
  const collectedAt=new Date(t).toISOString()
  history.push({t,v:mayorSeatCounts(results,2)})
  return r.fulfill({json:{schemaVersion:1,collectedAt,mayors:Object.fromEntries(cecCodes.map((code,i)=>[code,{collectedAt,result:results[i]}])),council:{},failedKeys:[],history}})
 })
}
async function liveRefreshSetup(page:Page,body:(i:number)=>{status:number;body:string}){
 const start=Date.now()
 await page.clock.install({time:start})
 // Pause at a known future time before reload, rather than racing a live Date.now() sample.
 await page.clock.pauseAt(start+60_000)
 await page.addInitScript(()=>localStorage.setItem('election-refresh-seconds','60'))
 await mockMayorSnapshots(page,body)
 await page.reload()
 await expect(page.getByTestId('live-status')).toHaveAttribute('data-refresh-state',/^status\.(updated|checked)$/)
 await waitForRefreshIdle(page)
 // Finish the first-mount count-up (650 ms) before resuming the real clock.
 await page.clock.runFor(1000)
 await page.clock.resume()
}

for(const motion of [true,false])test('live motion: visible vote delta respects motion '+motion,async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(on=>localStorage.setItem('election-data-motion',String(on)),motion)
 let updated=false
 await liveRefreshSetup(page,i=>({status:200,body:cecFragment({county:countyNames[i],candidates:[
  ['測試甲',updated?140000:120000,updated?'70.00':'60.00','民主進步黨'],
  ['測試乙',updated?60000:80000,updated?'30.00':'40.00','中國國民黨']
 ]})}))
 await nav(page,'縣市長')
 // Populate the trend chart before measuring a counter below it.
 await refreshNow(page)
 await expect(page.getByTestId('trend')).toBeVisible()
 const lead=page.getByTestId('race').first().getByTestId('mayor-leader')
 const counter=lead.locator('.count').nth(1)
 await counter.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
 await expect(counter).toBeInViewport()
 // Safari can report the final number before the delayed first reveal starts.
 // Wait for that reveal to be armed, then finish it before observing the refresh.
 if(motion)await expect(lead.locator('.atlas-vote-track')).toHaveAttribute('data-reveal-started','')
 await page.clock.pauseAt(await page.evaluate(()=>Date.now())+1000)
 await page.clock.runFor(750)
 await expect(counter).toHaveText('120,000')
 await expect(counter).toHaveAttribute('data-count-phase','settled')
 await counter.evaluate(el=>{
  const w=window as any
  w.__liveValues=[];w.__livePhases=[]
  new MutationObserver(()=>{
   w.__liveValues.push(el.textContent)
   w.__livePhases.push(el.getAttribute('data-count-phase'))
  }).observe(el,{subtree:true,childList:true,characterData:true,attributes:true})
 })
 updated=true
 await refreshNow(page)
 await expect(counter).toHaveAttribute('data-value','140000')
 // Sample the live interpolation before advancing beyond its 420ms duration.
 await page.clock.runFor(200)
 if(motion){
  const intermediate=Number((await counter.textContent())!.replaceAll(',',''))
  expect(intermediate).toBeGreaterThan(120000)
  expect(intermediate).toBeLessThan(140000)
 }
 await page.clock.runFor(550)
 await expect(counter).toHaveText('140,000')
 await expect(counter).toHaveAttribute('data-count-phase','settled')
 const observed=await page.evaluate(()=>({values:(window as any).__liveValues as string[],phases:(window as any).__livePhases as string[]}))
 expect(observed.phases.includes('running')).toBe(motion)
 const values=observed.values.map(v=>Number(v.replaceAll(',','')))
 expect(values.every(n=>n>=120000&&n<=140000),'refresh samples: '+JSON.stringify(observed)).toBe(true)
 if(motion)expect(values.some(n=>n>120000&&n<140000)).toBe(true)
 await page.clock.resume()
})

test('live motion: third mayor candidate replaces runner-up in open hover or sheet and inspector',async({page,hasTouch})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(()=>localStorage.setItem('election-data-motion','true'))
 let round=0
 await liveRefreshSetup(page,i=>({status:200,body:cecFragment({county:countyNames[i],sent:50,total:100,candidates:round===0?
 [['測試甲',120000,'60','民主進步黨'],['測試乙',50000,'25','中國國民黨'],['測試丙',30000,'15','臺灣民眾黨']]:
 round===1?[['測試甲',125000,'50','民主進步黨'],['測試乙',55000,'22','中國國民黨'],['測試丙',70000,'28','臺灣民眾黨']]:
 [['測試甲',130000,'40','民主進步黨'],['測試乙',40000,'12','中國國民黨'],['測試丙',156000,'48','臺灣民眾黨']]})}))
 await nav(page,'縣市長')
 const county=page.getByTestId('map').getByRole('button',{name:/^臺中市/})
 const card=page.getByTestId('county-card')
 if(hasTouch){await interactWithCounty(county,'tap')}else{await interactWithCounty(county,'hover')}
 const panel=hasTouch?page.getByTestId('county-sheet'):card
 await expect(panel.locator('[data-testid="mayor-runner-up"]:visible')).toContainText('測試乙')
 round=1
 await refreshOpenPanel(page)
 await expect(panel.locator('[data-testid="mayor-runner-up"]:visible')).toContainText('測試丙')
 await expect(panel.locator('[data-testid="mayor-runner-up"]:visible')).toContainText('70,000')
 await expect(panel.locator('[data-testid="mayor-runner-up"]:visible')).toContainText('28%')
 if(hasTouch){
  const replacement=panel.getByTestId('mayor-runner-up')
  await expect(replacement.locator('.atlas-vote-track')).toHaveAttribute('data-reveal','settled')
  await expect(replacement.locator('.count').first()).toHaveAttribute('data-count-phase','settled')
 }
 await expect(panel.locator('[data-testid="mayor-runner-up"]:visible')).not.toContainText('測試乙')
 await expect(page.getByTestId('race').nth(3).locator('[data-testid="mayor-runner-up"]:visible')).toContainText('測試丙')
 await expect(panel).toBeVisible()
 if(!hasTouch){await interactWithCounty(county,'click');await expect(card).toHaveAttribute('role','dialog')}
 round=2
 await refreshOpenPanel(page)
 await expect(panel.locator('[data-testid="mayor-leader"]:visible')).toContainText('測試丙')
 await expect(panel.locator('[data-testid="mayor-leader"]:visible')).toContainText('156,000')
 await expect(panel.locator('[data-testid="mayor-runner-up"]:visible')).toContainText('測試甲')
 await expect(page.getByTestId('map-inspector').locator('[data-testid="mayor-leader"]:visible')).toContainText('測試丙')
 await expect(panel).toBeVisible()
})

test('live motion: mayor count badge updates in an open map panel without implying election',async({page,hasTouch})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 let complete=false
 await liveRefreshSetup(page,i=>({status:200,body:cecFragment({county:countyNames[i],sent:complete?100:50,total:100,candidates:[['測試甲',120000,'60.00','民主進步黨'],['測試乙',80000,'40.00','中國國民黨']]})}))
 await nav(page,'縣市長')
 const county=page.getByTestId('map').getByRole('button',{name:/^臺中市/})
 if(hasTouch)await interactWithCounty(county,'tap');else await interactWithCounty(county,'hover')
 const panel=hasTouch?page.getByTestId('county-sheet'):page.getByTestId('county-card')
 const badge=panel.getByTestId('mayor-count-status')
 await expect(badge).toHaveAttribute('data-count-status','counting')
 complete=true
 await refreshOpenPanel(page)
 await expect(badge).toHaveAttribute('data-count-status','complete')
 await expect(badge).toHaveText('開票完成')
 await expect(panel.getByTestId('elected-badge')).toHaveCount(0)
 await expect(panel).toBeVisible()
 await expect(page.getByTestId('map-inspector').getByTestId('mayor-count-status')).toHaveAttribute('data-count-status','complete')
 await expect(page.getByTestId('race').nth(3).getByTestId('mayor-count-status')).toHaveAttribute('data-count-status','complete')
 if(!hasTouch){const style=await badge.getAttribute('class');await interactWithCounty(county,'click');await expect(panel.getByTestId('mayor-count-status')).toHaveClass(style??'')}
})

test('live motion: district preview replaces third-place candidate without crossing districts',async({page,hasTouch})=>{
 await page.addInitScript(()=>{localStorage.setItem('election-refresh-seconds','30');localStorage.setItem('election-data-motion','false')})
 let round=0
 await page.route('**/data/cec.json',r=>{
  const collectedAt=round?'2026-11-30T12:10:00Z':'2026-11-30T12:00:00Z'
  const council=Object.fromEntries(councilDistricts.filter(d=>d.county===3).map(d=>{
   const n=d.district
   const people=[['甲',1200,50],['乙',600,25],['丙',round?900:400,round?35:17]]
   const html='<b>臺中市 直轄市議員選舉 第'+n+'選舉區 候選人得票數</b>應選人數: '+d.seats+' 已送投票所數/總投票所數: 10/20 <table><tbody>'+people.map(([name,votes,rate],i)=>'<tr><td class="electmark"></td><td>'+(i+1)+'</td><td>測試'+name+n+'</td><td>男</td><td>'+votes+'</td><td>'+rate+'</td><td>中國國民黨</td></tr>').join('')+'</tbody></table>'
   return [cecCodes[3]+'-'+n,{collectedAt,result:parseCecCouncil(html,'臺中市',n)}]
  }))
  return r.fulfill({json:{schemaVersion:1,collectedAt,mayors:{},council,failedKeys:[],history:[]}})
 })
 // A hash-only goto does not run init scripts or restart the store.
 await page.clock.install()
 await page.reload()
 await expect(page.getByTestId('live-status')).toHaveAttribute('data-refresh-state',/^status\.(updated|checked)$/)
 const county=page.getByTestId('map').getByRole('button',{name:/^臺中市/})
 if(hasTouch)await interactWithCounty(county,'tap');else await interactWithCounty(county,'hover')
 const panel=hasTouch?page.getByTestId('county-sheet'):page.getByTestId('county-card')
 const preview=panel.getByTestId('district-vote-leaders')
 await expect(preview).toContainText('測試乙1')
 round=1
 await refreshOpenPanel(page,30)
 await expect(preview).toContainText('測試丙1',{timeout:40000})
 await expect(preview).not.toContainText('測試乙1')
 await expect(preview).toContainText('900')
 await expect(panel).toBeVisible()
})

test('live motion: hover, pinned and touch county panels share the same count status badge',async({page,hasTouch})=>{
 // Navigate a fresh document, not a hash change racing the previous route's lens sync.
 await page.goto('/?live-motion=badge#/overview?lens=mayor')
 await expect(page).toHaveURL(/#\/overview\?lens=mayor$/)
 await expect(page.getByTestId('overview-national')).toBeVisible()
 await expect(page.getByTestId('lens').getByRole('button',{name:'縣市長',exact:true}).first()).toHaveAttribute('aria-pressed','true')
 const c=county(page,'苗栗縣')
 let style:string|null=null
 if(!hasTouch){
  await interactWithCounty(c,'hover')
  const badge=page.getByRole('tooltip').getByTestId('mayor-count-status')
  await expect(badge).toBeVisible()
  style=await badge.getAttribute('class')
  await interactWithCounty(c,'click')
 }else await interactWithCounty(c,'tap')
 const badge=(hasTouch?page.getByTestId('county-sheet'):page.getByTestId('county-card')).getByTestId('mayor-count-status')
 await expect(badge).toBeVisible()
 if(style!==null)await expect(badge).toHaveClass(style)
 await page.keyboard.press('Escape')
 await expect(detail(page).getByTestId('mayor-count-status')).toBeVisible()
 expect(await noOverflow(page)).toBe(true)
})

test('live motion: unchanged snapshots do not replay the status cue',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(()=>localStorage.setItem('election-data-motion','true'))
 let changed=false
 await liveRefreshSetup(page,i=>({status:200,body:cecFragment({county:countyNames[i],candidates:[['測試甲',changed?125000:120000,'60','民主進步黨'],['測試乙',80000,'40','中國國民黨']]})}))
 const status=page.getByTestId('live-status')
 await expect(status).toBeInViewport()
 await status.evaluate(el=>{
  const w=window as Window&{__statusAnimations?:number}
  w.__statusAnimations=0
  const animate=el.animate.bind(el)
  el.animate=(...args:Parameters<Element['animate']>)=>{w.__statusAnimations!++;return animate(...args)}
 })
 changed=true
 await page.clock.fastForward(61_000)
 await expect.poll(()=>page.evaluate(()=>(window as Window&{__statusAnimations?:number}).__statusAnimations??0)).toBeGreaterThan(0)
 const before=await page.evaluate(()=>(window as Window&{__statusAnimations?:number}).__statusAnimations??0)
 const response=page.waitForResponse(r=>r.url().includes('/data/cec.json'))
 await page.clock.fastForward(61_000)
 await response
 await page.clock.runFor(700)
 expect(await page.evaluate(()=>(window as Window&{__statusAnimations?:number}).__statusAnimations??0)).toBe(before)
})

test('live motion: history inspection survives a new snapshot',async({page})=>{
 let round=0
 await liveRefreshSetup(page,i=>({status:200,body:cecFragment({county:countyNames[i],candidates:[['測試甲',round?110000:120000,'55','民主進步黨'],['測試乙',round?90000:80000,'45','中國國民黨']]})}))
 await nav(page,'縣市長')
 round=1
 await page.clock.fastForward(61_000)
 const slider=page.locator('#trend-time')
 await expect(slider).toBeVisible()
 await slider.fill('0')
 const previous=await slider.getAttribute('aria-valuetext')
 round=2
 await page.clock.fastForward(61_000)
 await expect(slider).toHaveAttribute('max','2')
 await expect(slider).toHaveAttribute('aria-valuetext',previous??'')
 await expect(slider).toHaveValue('0')
})

test('live motion: background suspends refresh and resumes once without a burst',async({page})=>{
 let requests=0
 await page.addInitScript(()=>{
  let hidden=false
  Object.defineProperty(document,'hidden',{configurable:true,get:()=>hidden})
  Object.defineProperty(window,'__setElectionHidden',{value:(value:boolean)=>{hidden=value;document.dispatchEvent(new Event('visibilitychange'))}})
 })
 await page.route('**/data/cec.json',r=>{
  requests++
  const collectedAt=new Date(Date.UTC(2026,10,28)+requests*60000).toISOString()
  return r.fulfill({json:{schemaVersion:1,collectedAt,mayors:{},council:{},failedKeys:[],history:[]}})
 })
 // Freeze the clock before startup and finish the initial fetch before hiding.
 // Otherwise an in-flight fetch can reset the deadline after fastForward.
 const start=Date.now()
 await page.clock.install({time:start})
 await page.clock.pauseAt(start+60_000)
 await page.addInitScript(()=>localStorage.setItem('election-refresh-seconds','30'))
 await Promise.all([
  page.waitForResponse(r=>r.url().includes('/data/cec.json')),
  page.reload()
 ])
 await expect(page.getByTestId('live-status')).toHaveAttribute('data-refresh-state',/^status\.(updated|checked)$/)
 await waitForRefreshIdle(page)
 const before=requests
 expect(before).toBe(1)
 await page.evaluate(()=>(window as any).__setElectionHidden(true))
 await page.clock.fastForward(180000)
 expect(requests).toBe(before)
 const response=page.waitForResponse(r=>r.url().includes('/data/cec.json'))
 await page.evaluate(()=>(window as any).__setElectionHidden(false))
 await response
 await waitForRefreshIdle(page)
 await expect.poll(()=>requests).toBe(before+1)
 await page.clock.runFor(1000)
 expect(requests).toBe(before+1)
})

test('live motion: touch sheet keeps bounds and controls stable through a large vote update',async({page,hasTouch},info)=>{
 test.skip(!hasTouch,'touch sheet regression')
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(()=>localStorage.setItem('election-data-motion','true'))
 let updated=false
 const longName='測試候選人甲長姓名測試'
 await liveRefreshSetup(page,i=>({status:200,body:cecFragment({county:countyNames[i],sent:50,total:100,candidates:[
  ['測試甲',updated?9800000:120000,'60.00','民主進步黨'],
  ['測試乙',updated?130000:80000,'15.00','中國國民黨'],
  [longName,updated?2700000:40000,'25.00','臺灣民眾黨']
 ]})}))
 await nav(page,'縣市長')
 await interactWithCounty(county(page,'臺中市'),'tap')
 const sheet=page.getByTestId('county-sheet')
 const scroll=sheet.locator('.atlas-county-scroll')
 const close=sheet.getByRole('button',{name:'關閉縣市資訊'})
 const details=sheet.getByRole('button',{name:'查看詳情'})
 await expect(sheet).toBeVisible()
 await sheet.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
 const before=await sheet.boundingBox()
 await sheet.evaluate(el=>{
  const w=window as any;w.__refreshLayouts=[]
  const capture=()=>{
   const body=el.querySelector('.atlas-county-scroll') as HTMLElement
   const rect=el.getBoundingClientRect()
   const rows=[...el.querySelectorAll('[data-testid="mayor-leader"],[data-testid="mayor-runner-up"]')].filter(r=>r.getClientRects().length>0)
   w.__refreshLayouts.push({overflow:body.scrollWidth-body.clientWidth,inside:rect.left>=-1&&rect.right<=innerWidth+1,overlaps:rows.some(row=>{
    const name=row.querySelector('.atlas-candidate-name'),number=row.querySelector('.count')
    return name&&number&&name.getBoundingClientRect().right>number.getBoundingClientRect().left+1
   })})
   if(w.__refreshLayouts.length<180)requestAnimationFrame(capture)
  };requestAnimationFrame(capture)
 })
 updated=true
 await refreshOpenPanel(page)
 await expect(sheet.locator('[data-testid="mayor-runner-up"]:visible')).toContainText(longName)
 await page.clock.runFor(700)
 await expect(sheet.locator('[data-testid="mayor-runner-up"]:visible')).toContainText('2,700,000')
 const after=await sheet.boundingBox()
 expect(Math.abs(before!.height-after!.height)).toBeLessThanOrEqual(1)
 expect(Math.abs(before!.y-after!.y)).toBeLessThanOrEqual(1)
 expect(await scroll.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true)
 const samples=await page.evaluate(()=>(window as any).__refreshLayouts as {overflow:number;inside:boolean;overlaps:boolean}[])
 expect(samples.length).toBeGreaterThan(0)
 expect(samples.every(s=>s.overflow<=1&&s.inside&&!s.overlaps)).toBe(true)
 await expect(close).toBeInViewport()
 await expect(details).toBeInViewport()
 await info.attach('mobile-refresh-sheet.png',{body:await page.screenshot(),contentType:'image/png'})
 await close.tap()
 await expect(sheet).toBeHidden()
})

test('live motion: whole snapshot refresh preserves chart and directory layout',async({page},info)=>{
 const original=JSON.parse(readFileSync(new URL('../public/data/cec.json',import.meta.url),'utf8')) as CecSnapshot
 let round=0,requests=0
 const errors:string[]=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(()=>{localStorage.setItem('election-refresh-seconds','0');localStorage.setItem('election-data-motion','true')})
 await page.route('**/data/cec.json',route=>{
  requests++
  const next=structuredClone(original)
  const time=Date.parse(original.collectedAt??'2026-11-28T00:00:00Z')+round*120000
  next.collectedAt=new Date(time).toISOString()
  for(const record of Object.values(next.mayors)){
   record.collectedAt=next.collectedAt
   if(round&&record.result[2]>0){record.result[2]+=round*13000;record.result[6]+=round*7000}
  }
  for(const record of Object.values(next.council)){
   record.collectedAt=next.collectedAt
   if(round){
    for(const p of record.result.people){p.votes+=round*(p.number%3+1)*1700;if(p.status==='elected'||p.status==='reserved')p.party=(p.party+round)%4}
    record.result.people.sort((a,b)=>b.votes-a.votes||a.number-b.number)
   }
  }
  return route.fulfill({json:next})
 })
 await page.goto('/#/council')
 const refresh=page.locator('#monitor').getByRole('button',{name:'立即更新',exact:true})
 const status=page.getByTestId('live-status')
 await refresh.evaluate((el:HTMLElement)=>el.click())
 await expect(status).toHaveAttribute('data-refresh-state',/^status\.(updated|checked)$/)
 await expect(page.getByTestId('seat-columns')).toBeVisible()
 const bar=page.getByTestId('county-seat-bar').first()
 await bar.scrollIntoViewIfNeeded()
 const before=await bar.boundingBox()
 await bar.evaluate(el=>{
  const w=window as any;w.__seatGeometry=[]
  const capture=()=>{
   if(!el.isConnected)return
   const rect=el.getBoundingClientRect()
   const segments=[...el.querySelectorAll('.atlas-county-seat-segment')].map(n=>n.getBoundingClientRect())
   const widths=segments.reduce((sum,r)=>sum+r.width,0)
   const gaps=segments.slice(1).some((r,i)=>Math.abs(r.left-segments[i].right)>1.5)
   w.__seatGeometry.push({width:rect.width,widths,gaps,overflow:document.documentElement.scrollWidth-innerWidth})
   if(w.__seatGeometry.length<120)requestAnimationFrame(capture)
  };requestAnimationFrame(capture)
 })
 round=1
 const previous=await status.textContent()
 await refresh.evaluate((el:HTMLElement)=>el.click())
 await expect(status).not.toHaveText(previous??'')
 await expect(status).toHaveAttribute('data-refresh-state',/^status\.(updated|checked)$/)
 await expect.poll(()=>bar.evaluate(el=>el.getAnimations({subtree:true}).filter(a=>a.playState==='running').length)).toBe(0)
 const after=await bar.boundingBox()
 expect(Math.abs(before!.width-after!.width)).toBeLessThanOrEqual(1)
 const samples=await page.evaluate(()=>(window as any).__seatGeometry as {width:number;widths:number;gaps:boolean;overflow:number}[])
 expect(samples.length).toBeGreaterThan(0)
 expect(samples.every(s=>!s.gaps&&Math.abs(s.width-s.widths)<=2&&s.overflow<=1)).toBe(true)
 await info.attach('whole-snapshot-council.png',{body:await page.screenshot(),contentType:'image/png'})
 await nav(page,'名錄')
 await expect(page.locator('[data-testid="directory-list"] > li, [data-testid="directory-table"] tbody tr')).toHaveCount(100)
 round=2
 const prev=await status.textContent()
 await refresh.evaluate((el:HTMLElement)=>el.click())
 await expect(status).not.toHaveText(prev??'')
 await expect(status).toHaveAttribute('data-refresh-state',/^status\.(updated|checked)$/)
 await expect(page.locator('[data-testid="directory-list"] > li, [data-testid="directory-table"] tbody tr')).toHaveCount(100)
 expect(await noOverflow(page)).toBe(true)
 expect(requests).toBe(3)
 expect(errors).toEqual([])
})

test('live motion: actual settings switch cancels CSS and JS motion across portal and dashboard',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(()=>{localStorage.setItem('election-data-motion','true');localStorage.setItem('election-refresh-seconds','0')})
 await page.goto('/#/overview')
 await page.getByRole('button',{name:'顯示設定',exact:true}).click()
 const toggle=page.getByRole('switch',{name:'數據動畫'})
 await expect(toggle).toBeChecked()
 await toggle.click()
 await expect(page.locator('html')).toHaveAttribute('data-data-motion','off')
 await expect.poll(()=>page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').length)).toBe(0)
 expect(await page.evaluate(()=>Array.from(document.querySelectorAll('body *')).every(el=>getComputedStyle(el).animationName==='none'&&getComputedStyle(el).transitionProperty==='none'))).toBe(true)
 await toggle.click()
 await expect(page.locator('html')).toHaveAttribute('data-data-motion','on')
 await page.emulateMedia({reducedMotion:'reduce'})
 await expect(page.locator('html')).toHaveAttribute('data-data-motion','off')
 await expect(toggle).toBeChecked()
 await expect.poll(()=>page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').length)).toBe(0)
})

test('live motion: an unrelated county refresh does not remeasure an unchanged race roster',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(()=>localStorage.setItem('election-data-motion','true'))
 let updated=false
 await liveRefreshSetup(page,i=>({status:200,body:cecFragment({county:countyNames[i],sent:50,total:100,candidates:[
  ['測試甲',updated&&i===3?140000:120000,updated&&i===3?'70.00':'60.00','民主進步黨'],
  ['測試乙',updated&&i===3?60000:80000,updated&&i===3?'30.00':'40.00','中國國民黨']
 ]})}))
 await nav(page,'縣市長')
 const race=page.getByTestId('race').first()
 await race.scrollIntoViewIfNeeded()
 await expect(race.getByTestId('mayor-leader')).toContainText('120,000')
 await race.evaluate(el=>{
  const w=window as Window&{__unchangedRosterReads?:number}
  w.__unchangedRosterReads=0
  for(const row of el.querySelectorAll('[data-testid="mayor-leader"],[data-testid="mayor-runner-up"]')){
   const read=row.getBoundingClientRect.bind(row)
   row.getBoundingClientRect=()=>{w.__unchangedRosterReads!++;return read()}
  }
 })
 updated=true
 await refreshNow(page)
 await expect(page.getByTestId('race').nth(3).getByTestId('mayor-leader')).toContainText('140,000')
 await expect(race.getByTestId('mayor-leader')).toContainText('120,000')
 expect(await page.evaluate(()=>(window as Window&{__unchangedRosterReads?:number}).__unchangedRosterReads)).toBe(0)
})

test('live motion: manual refresh reports checking, actual changes, unchanged data and failure with shared controls',async({page,hasTouch})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(()=>{localStorage.setItem('election-refresh-seconds','0');localStorage.setItem('election-data-motion','true')})
 let round=0,release:()=>void=()=>{}
 let gate=Promise.resolve()
 await page.route('**/data/cec.json',async route=>{
  await gate
  if(round===3)return route.fulfill({status:503,body:'unavailable'})
  const collectedAt='2026-11-28T00:00:00Z'
  const mayors=Object.fromEntries(cecCodes.map((code,i)=>[code,{collectedAt,result:parseCecMayor(cecFragment({county:countyNames[i],candidates:[['測試甲',round&&i===3?140000:120000,'60','民主進步黨'],['測試乙',80000,'40','中國國民黨']]}),countyNames[i])}]))
  return route.fulfill({json:{schemaVersion:1,collectedAt,mayors,council:{},failedKeys:[],history:[]}})
 })
 await page.reload()
 const monitor=page.locator('#monitor')
 const refresh=monitor.getByTestId('manual-refresh-button')
 const feedback=monitor.getByTestId('refresh-feedback')
 const activate=async(button:ReturnType<Page['locator']>)=>{if(hasTouch)await button.tap();else await button.click()}
 await activate(refresh)
 await expect(feedback).toHaveAttribute('data-refresh-state','changed')
 round=1;gate=new Promise<void>(resolve=>{release=resolve})
 await activate(refresh)
 await expect(refresh).toBeDisabled()
 await expect(feedback).toHaveAttribute('data-refresh-state','checking')
 await expect(feedback).toContainText('更新中')
 await expect(refresh.locator('.atlas-refresh-spin')).toHaveCSS('animation-name','atlas-refresh-rotation')
 release()
 await expect(feedback).toHaveAttribute('data-refresh-state','changed')
 await expect(feedback).toContainText('縣市長：1 縣市')
 const trigger=page.getByTestId('live-status')
 await activate(trigger)
 const popover=page.getByRole('dialog',{name:'更新資訊'})
 await expect(popover.getByTestId('refresh-feedback')).toHaveAttribute('data-refresh-state','changed')
 round=2
 await activate(popover.getByTestId('manual-refresh-button'))
 await expect(popover.getByTestId('refresh-feedback')).toHaveAttribute('data-refresh-state','unchanged')
 round=3
 await activate(popover.getByTestId('manual-refresh-button'))
 await expect(popover.getByTestId('refresh-feedback')).toHaveAttribute('data-refresh-state','failed')
 await expect(popover.getByTestId('refresh-feedback')).toContainText('保留')
})

test('live motion: vote margin stays visible and updates in county panels including a rank swap',async({page,hasTouch})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 let round=0
 await liveRefreshSetup(page,i=>({status:200,body:cecFragment({county:countyNames[i],candidates:round===0?[['測試甲',120000,'60','民主進步黨'],['測試乙',80000,'40','中國國民黨']]:[['測試甲',125000,'48','民主進步黨'],['測試乙',135000,'52','中國國民黨']]})}))
 await nav(page,'縣市長')
 const county=page.getByTestId('map').getByRole('button',{name:/^臺中市/})
 if(hasTouch)await interactWithCounty(county,'tap');else await interactWithCounty(county,'hover')
 const panel=hasTouch?page.getByTestId('county-sheet'):page.getByTestId('county-card')
 const gap=panel.getByTestId('vote-gap').first()
 await expect(gap).toContainText('票差')
 await expect(gap.locator('.count').first()).toHaveText('40,000')
 round=1
 await refreshOpenPanel(page)
 await expect(gap.locator('.count').first()).toHaveAttribute('data-value','10000')
 await expect(gap.locator('.count').first()).toHaveText('10,000')
 await expect(panel.getByTestId('mayor-leader')).toContainText('測試乙')
 await expect(page.getByTestId('map-inspector').getByTestId('vote-gap').locator('.count').first()).toHaveText('10,000')
 await expect(panel).toBeVisible()
 expect(await noOverflow(page)).toBe(true)
})

test('live motion: map mayor and council names share typography in both locales',async({page,hasTouch})=>{
 await page.addInitScript(()=>{localStorage.setItem('election-refresh-seconds','0');localStorage.setItem('election-data-motion','false')})
 const collectedAt='2026-11-28T21:00:00Z'
 await page.route('**/data/cec.json',r=>{
  const mayor=parseCecMayor(cecFragment({county:'臺中市',candidates:[['測試市長甲',120000,'60.00','民主進步黨'],['測試市長乙',80000,'40.00','中國國民黨']]}),'臺中市')
  const council=Object.fromEntries(councilDistricts.filter(d=>d.county===3).map(d=>{
   const n=d.district
   const html='<b>臺中市 直轄市議員選舉 第'+n+'選舉區 候選人得票數</b>應選人數: '+d.seats+' 已送投票所數/總投票所數: 10/20 <table><tbody><tr><td class="electmark"></td><td>1</td><td>測試議員甲</td><td>男</td><td>1200</td><td>60.00</td><td>民主進步黨</td></tr><tr><td class="electmark"></td><td>2</td><td>測試議員乙</td><td>女</td><td>800</td><td>40.00</td><td>中國國民黨</td></tr></tbody></table>'
   return [cecCodes[3]+'-'+n,{collectedAt,result:parseCecCouncil(html,'臺中市',n)}]
  }))
  return r.fulfill({json:{schemaVersion:1,collectedAt,mayors:{[cecCodes[3]]:{collectedAt,result:mayor}},council,failedKeys:[],history:[]}})
 })
 test.setTimeout(90_000)
 for(const locale of ['zh-TW','en']){
  await page.evaluate(value=>localStorage.setItem('election-ui-locale',value),locale)
  await page.goto('/?typography='+locale+'#/overview?lens=all')
  await expect(page.locator('html')).toHaveAttribute('lang',locale)
  const monitor=page.locator('#monitor').getByTestId('manual-refresh-button')
  if(hasTouch)await monitor.tap();else await monitor.click()
  await expect(monitor).toBeEnabled()
  const path=page.getByTestId('map').locator('[data-county-path="3"]')
  if(hasTouch)await interactWithCounty(path,'tap');else await interactWithCounty(path,'hover')
  const panel=hasTouch?page.getByTestId('county-sheet'):page.getByTestId('county-card')
  await expect(panel).toBeVisible()
  await expect(panel.getByTestId('mayor-leader')).toContainText('測試市長甲')
  await expect(panel.getByTestId('district-vote-leaders')).toContainText('測試議員甲')
  const names=panel.locator('.atlas-comparison-name > strong')
  await expect(names).toHaveCount(4)
  const typography=await names.evaluateAll(elements=>elements.map(el=>{
   const s=getComputedStyle(el);return [s.fontSize,s.fontWeight,s.lineHeight]
  }))
  expect(typography.every(value=>JSON.stringify(value)===JSON.stringify(typography[0]))).toBe(true)
  expect(parseFloat(typography[0][0])).toBeGreaterThanOrEqual(14)
  await page.keyboard.press('Escape')
 }
})

for(const mode of ['enabled','disabled','reduced'] as const)test('live motion: progress numbers enter with their bars '+mode,async({page,hasTouch})=>{
 await page.emulateMedia({reducedMotion:mode==='reduced'?'reduce':'no-preference'})
 await page.addInitScript(on=>{
  localStorage.setItem('election-data-motion',String(on))
  localStorage.setItem('election-refresh-seconds','0')
 },mode!=='disabled')
 const snapshotBody=readFileSync('public/data/cec.json','utf8')
 const snapshot:CecSnapshot=JSON.parse(snapshotBody)
 const [, ,mayorVotes,mayorRate, , ,runnerUpVotes]=snapshot.mayors[cecCodes[3]].result
 const number=(value:number)=>value.toLocaleString('zh-TW')
 await page.route('**/data/cec.json',r=>r.fulfill({contentType:'application/json',body:snapshotBody}))
 await page.goto('/?progress-numbers=1#/overview?lens=all')
 await expect(page.locator('html')).toHaveAttribute('data-data-motion',mode==='enabled'?'on':'off')
 // Load the fixture before measuring entrances in the newly opened county panel.
 await refreshNow(page)
 await page.evaluate(()=>{
  const played=new Set<Element>()
  ;(window as any).progressNumbersPlayed=played
  const mark=(node:Node)=>{
   if(!(node instanceof Element))return
   if(node.matches('.count[data-count-phase="running"][data-count-kind="entry"]'))played.add(node)
   for(const child of node.querySelectorAll('.count[data-count-phase="running"][data-count-kind="entry"]'))played.add(child)
  }
  new MutationObserver(changes=>changes.forEach(change=>{
   mark(change.target)
   for(const node of change.addedNodes)mark(node)
  })).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-count-phase']})
 })
 await interactWithCounty(county(page,'臺中市'),hasTouch?'tap':'click')
 const panel=page.getByTestId(hasTouch?'county-sheet':'county-card')
 await expect(panel).toHaveAttribute('role','dialog')
 const lead=panel.getByTestId('mayor-leader')
 const mayor=[lead.locator('.count').nth(0),lead.locator('.count').nth(1),panel.getByTestId('vote-gap').locator('.count').first()]
 await expect(lead.locator('.atlas-vote-track')).toBeVisible()
 const check=async(counters:typeof mayor,expected?:string[])=>{
  await expect.poll(async()=>Promise.all(counters.map(count=>
   count.evaluate(el=>(window as any).progressNumbersPlayed.has(el))
  ))).toEqual(counters.map(()=>mode==='enabled'))
  for(const [i,count] of counters.entries()){
   // A loading placeholder is also marked settled, but has no numeric data-value.
   await expect(count).toHaveAttribute('data-value',/^-?\d+(?:\.\d+)?$/)
   await expect(count).toHaveAttribute('data-count-phase','settled')
   const exact=expected?.[i]??await count.getAttribute('aria-label')
   expect(exact).toBeTruthy()
   await expect(count).toHaveAttribute('aria-label',exact!)
   await expect(count).toHaveText(exact!)
   await expect(count).toHaveAttribute('aria-hidden','true')
   expect(await count.evaluate(el=>el.nextElementSibling?.textContent)).toBe(exact)
  }
 }
 await check(mayor.slice(0,2),[number(mayorRate)+'%',number(mayorVotes)])
 await mayor[2].scrollIntoViewIfNeeded()
 await check(mayor.slice(2),[number(Math.abs(mayorVotes-runnerUpVotes))])
 const party=panel.getByTestId('county-party-toggle-2')
 await party.scrollIntoViewIfNeeded()
 if(hasTouch)await party.tap();else await party.click()
 const partyPanel=panel.getByTestId('county-party-panel-2')
 await expect(partyPanel).toBeVisible()
 await expect(partyPanel).not.toHaveClass(/atlas-party-fold-enter-active/)
 const council=partyPanel.getByTestId('council-candidate-row').first()
 const councilBar=council.locator('.atlas-vote-track')
 await councilBar.scrollIntoViewIfNeeded()
 await expect(councilBar).toBeInViewport()
 await check([council.locator('.count').nth(0),council.locator('.count').nth(1)])
})
