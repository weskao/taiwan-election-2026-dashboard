import {test,expect,type Page} from '@playwright/test'
import {readFileSync} from 'node:fs'
import {config} from './fixtures/sources'
import {expectCoverage} from './fixtures/coverage'
import type {CecSnapshot} from '../src/services/cecSnapshot'

const published=JSON.parse(readFileSync(new URL('../public/data/cec.json',import.meta.url),'utf8')) as CecSnapshot
// A certified correction can be newer than the publication's overall timestamp.
const latestPublishedAt=Math.max(
 Date.parse(published.collectedAt??'1970-01-01'),
 ...[...Object.values(published.mayors),...Object.values(published.council)].map(({collectedAt})=>Date.parse(collectedAt))
)
const coverage='中選會選區已取得 '+Object.keys(published.council).length+'/221'
const site='https://'+config.publication.host+'/taiwan-election-2026-dashboard/'

async function servePublishedBuild(page:Page,paused:boolean){
 await page.clock.setFixedTime(new Date('2026-11-29T08:00:00Z'))
 await page.addInitScript(value=>localStorage.setItem('election-refresh-seconds',value),paused?'0':'3600')
 // Exercise the published-host code path using this exact CI build, not the live website.
 await page.route(site+'**',async route=>{
  const path=new URL(route.request().url()).pathname.replace('/taiwan-election-2026-dashboard','')
  await route.fulfill({response:await page.request.get('http://127.0.0.1:4173'+path)})
 })
}

for(const paused of [false,true]){
 test('published snapshot is available across all tabs before remote refresh '+(paused?'when paused':'while updating'),async({page,hasTouch})=>{
  await servePublishedBuild(page,paused)
  let release!:()=>void,requests=0
  const hold=new Promise<void>(resolve=>{release=resolve})
  await page.route(config.publication.snapshotUrl,async route=>{
   requests++
   await hold
   await route.fulfill({status:503,headers:{'access-control-allow-origin':'*'},body:'unavailable'}).catch(()=>{})
  })
  try{
   await page.goto(site+'#/council',{waitUntil:'domcontentloaded'})
   const map=page.getByTestId('map')
   await expect(map.locator('path.county')).toHaveCount(22)
   await expectCoverage(page.getByRole('note'),coverage,3000)
   expect(await map.locator('path.county:not([fill="#a69b90"])').count()).toBeGreaterThan(0)
   const nav=page.getByRole('navigation',{name:'分析分類'})
   for(const name of ['總覽','縣市長','名錄','來源','議員']){
    const link=nav.getByRole('link',{name,exact:true})
    if(hasTouch)await link.tap();else await link.click()
    if(name==='總覽')await expectCoverage(page.getByTestId('overview-national'),coverage)
    if(name==='縣市長'){
     await expect(page.getByTestId('race')).toHaveCount(22)
     await expect(map.locator('path.county:not([fill="#a69b90"])').first()).toBeVisible()
    }
    if(name==='名錄')await expect(page.locator('[data-testid="directory-list"] > li, [data-testid="directory-table"] tbody tr').first()).toBeVisible()
    if(name==='來源')await expectCoverage(page.getByTestId('monitor-note'),coverage)
    if(name==='議員'){
     await expectCoverage(page.getByRole('note'),coverage)
     await expect(map.locator('path.county:not([fill="#a69b90"])').first()).toBeVisible()
    }
   }
   if(paused)expect(requests).toBe(0)
   else await expect.poll(()=>requests).toBe(1)
   release()
   if(!paused)await expect(page.getByTestId('live-status')).toContainText('更新失敗')
   await expectCoverage(page.getByRole('note'),coverage)
   await expect(map.locator('path.county:not([fill="#a69b90"])').first()).toBeVisible()
  }finally{release()}
 })
}

test('a newer cached observation and bundled districts survive a partial publication',async({page})=>{
 await servePublishedBuild(page,false)
 const collectedAt=new Date(latestPublishedAt+60_000).toISOString()
 const code=config.cec.countyCodes[0]
 const result=[...published.mayors[code].result]
 result[0]='測試快照候選人'
 const saved={schemaVersion:1,collectedAt,mayors:{[code]:{collectedAt,result}},council:{},failedKeys:[],history:[]}
 await page.addInitScript(value=>localStorage.setItem('election-last-valid-snapshot-v1',JSON.stringify(value)),saved)
 await page.route(config.publication.snapshotUrl,route=>route.fulfill({
  headers:{'access-control-allow-origin':'*'},
  json:{...saved,collectedAt:new Date(Date.parse(collectedAt)+60_000).toISOString(),mayors:{}}
 }))
 await page.goto(site+'#/mayor',{waitUntil:'domcontentloaded'})
 await expect(page.getByTestId('live-status')).toHaveAttribute('data-refresh-state','status.checked')
 await expect(page.getByTestId('race').first()).toContainText('測試快照候選人')
 await page.getByRole('navigation',{name:'分析分類'}).getByRole('link',{name:'議員',exact:true}).click()
 await expectCoverage(page.getByRole('note'),coverage)
 // Let outstanding intercepted asset requests finish before the page API context is disposed.
 await page.unrouteAll({behavior:'wait'})
})

test('newer observations written by another tab during refresh survive pagehide persistence',async({page})=>{
 await servePublishedBuild(page,true)
 const key='election-last-valid-snapshot-v1'
 const code=config.cec.countyCodes[0]
 const remoteAt=new Date(latestPublishedAt+60_000).toISOString()
 const newerAt=new Date(Date.parse(remoteAt)+60_000).toISOString()
 const other=config.cec.countyCodes[1]
 const otherResult=[...published.mayors[other].result];otherResult[0]='遠端新快照候選人'
 const remote={...published,collectedAt:remoteAt,mayors:{...published.mayors,[other]:{collectedAt:remoteAt,result:otherResult}}}
 const result=[...published.mayors[code].result];result[0]='跨頁新快照候選人'
 const newer={...published,collectedAt:newerAt,mayors:{...published.mayors,[code]:{collectedAt:newerAt,result}}}
 // Delay idle callbacks to exercise the pagehide flush path deterministically.
 await page.addInitScript(()=>{Object.defineProperty(window,'requestIdleCallback',{configurable:true,value:()=>1})})
 let release!:()=>void,requests=0
 const hold=new Promise<void>(resolve=>{release=resolve})
 await page.route(config.publication.snapshotUrl,async route=>{
  requests++;await hold
  await route.fulfill({headers:{'access-control-allow-origin':'*'},json:remote})
 })
 try{
  await page.goto(site+'#/mayor',{waitUntil:'domcontentloaded'})
  const refresh=page.getByRole('button',{name:'立即更新',exact:true})
  if(!(await refresh.isVisible()))await page.getByTestId('live-status').click()
  await refresh.click()
  await expect.poll(()=>requests).toBe(1)
  await page.evaluate(({key,newer})=>localStorage.setItem(key,JSON.stringify(newer)),{key,newer})
  release()
  await expect(page.getByTestId('race').first()).toContainText('跨頁新快照候選人')
  await expect(page.getByTestId('race').nth(1)).toContainText('遠端新快照候選人')
  const before=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),key)
  expect(before.mayors[other].result[0]).not.toBe('遠端新快照候選人')
  await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),key)
  expect(saved.mayors[code].result[0]).toBe('跨頁新快照候選人')
  expect(saved.mayors[other].result[0]).toBe('遠端新快照候選人')
  expect(Object.keys(saved.council).length).toBe(Object.keys(published.council).length)
 }finally{release()}
})

test('CEC recount appears in the published build with or without an older cache',async({page})=>{
 await servePublishedBuild(page,true)
 const oldTime='2026-12-01T06:59:48.473Z'
 const saved=structuredClone(published)
 saved.mayors['10009']={collectedAt:oldTime,result:['劉建國',0,178357,49.21,'張嘉郡',1,178184,49.16,1,1]}
 saved.mayors['10015']={collectedAt:oldTime,result:['游淑貞',1,63013,37.66,'張峻',3,62656,37.45,1,1]}
 saved.council['66000-4'].collectedAt=oldTime
 saved.council['66000-4'].result.people.find(p=>p.number===6)!.votes=13352

 async function assertMayors(){
  for(const [name,votes,margin] of [['劉建國','178,338','150'],['游淑貞','62,786','238']]){
   const race=page.getByTestId('race').filter({hasText:name})
   await expect(race.getByTestId('mayor-leader')).toContainText(votes)
   await expect(race.getByTestId('vote-gap').locator('strong .count')).toHaveText(margin)
  }
 }
 await page.goto(site+'#/mayor')
 await assertMayors()
 await page.evaluate(snapshot=>localStorage.setItem('election-last-valid-snapshot-v1',JSON.stringify(snapshot)),saved)
 await page.reload()
 await assertMayors()

 const [file]=await Promise.all([
  page.waitForEvent('download'),
  page.getByRole('button',{name:'匯出 CSV',exact:true}).click(),
 ])
 const csv=readFileSync(await file.path(),'utf8')
 expect(csv).toMatch(/劉建國[^\r\n]*"178338"[^\r\n]*"178188"/)
 expect(csv).toMatch(/游淑貞[^\r\n]*"62786"[^\r\n]*"62548"/)

 await page.goto(site+'#/people?county=臺中市')
 const district=page.getByTestId('official-district-3-4')
 await district.getByRole('button',{name:'第4選舉區',exact:true}).click()
 const candidate=district.getByTestId('council-candidate-row').filter({hasText:'連小華'})
 await expect(candidate).toContainText('13,348')
 await expect(candidate.getByTestId('elected-badge')).toHaveText('當選')
 await page.unrouteAll({behavior:'wait'})
})

for(const locale of ['zh-TW','en'] as const)test('identical checks keep the dated snapshot distinct from the last check '+locale,async({page,hasTouch})=>{
 await servePublishedBuild(page,true)
 await page.clock.setFixedTime(new Date('2026-12-27T03:00:00Z'))
 await page.addInitScript(locale=>localStorage.setItem('election-ui-locale',locale),locale)
 const en=locale==='en'
 let remote=published,failed=false
 await page.route(config.publication.snapshotUrl,route=>route.fulfill(failed?{status:503,headers:{'access-control-allow-origin':'*'},body:'unavailable'}:{headers:{'access-control-allow-origin':'*'},json:remote}))
 await page.goto(site+'#/mayor')
 const status=page.getByTestId('live-status')
 const open=async()=>{if(hasTouch)await status.tap();else await status.click()}
 const dialog=page.getByRole('dialog',{name:en?'Update information':'更新資訊'})
 const refresh=async()=>{
  if(!(await dialog.isVisible()))await open()
  const button=dialog.getByRole('button',{name:en?'Refresh now':'立即更新',exact:true})
  if(hasTouch)await button.tap();else await button.click()
 }
 await refresh()
 await expect(status).toHaveText(en?'Latest Dec 23':'最新資料 12/23')
 const check=dialog.locator('dl > div').nth(2)
 await expect(check).toContainText('2026')
 await expect(check).toContainText('11:00')
 const mayor=dialog.locator('dl > div').first()
 await expect(mayor).toContainText('23')
 const code=config.cec.countyCodes[0],result=[...published.mayors[code].result]
 result[0]='測試快照候選人'
 const collectedAt='2026-12-27T03:30:00Z'
 remote={...published,collectedAt,mayors:{...published.mayors,[code]:{collectedAt,result}}}
 await page.clock.setFixedTime(new Date('2026-12-27T04:00:00Z'))
 await refresh()
 await expect(status).toHaveText(en?'Updated Dec 27':'已更新 12/27')
 await expect(page.getByTestId('race').first()).toContainText('測試快照候選人')
 await expect(check).toContainText('12:00')
 failed=true
 await page.clock.setFixedTime(new Date('2026-12-27T05:00:00Z'))
 await refresh()
 await expect(status).toHaveText(en?'Update failed':'更新失敗')
 await expect(page.getByTestId('race').first()).toContainText('測試快照候選人')
 await expect(check).toContainText('13:00')
 await expect(mayor).toContainText('27')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})
