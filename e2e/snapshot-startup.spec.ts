import {test,expect,type Page} from '@playwright/test'
import {readFileSync} from 'node:fs'
import {config} from './fixtures/sources'

const published=JSON.parse(readFileSync(new URL('../public/data/cec.json',import.meta.url),'utf8'))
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
   await expect(page.getByRole('note')).toContainText(coverage,{timeout:3000})
   expect(await map.locator('path.county:not([fill="#a69b90"])').count()).toBeGreaterThan(0)
   const nav=page.getByRole('navigation',{name:'分析分類'})
   for(const name of ['總覽','縣市長','名錄','來源','議員']){
    const link=nav.getByRole('link',{name,exact:true})
    if(hasTouch)await link.tap();else await link.click()
    if(name==='總覽')await expect(page.getByTestId('overview-national')).toContainText(coverage)
    if(name==='縣市長'){
     await expect(page.getByTestId('race')).toHaveCount(22)
     await expect(map.locator('path.county:not([fill="#a69b90"])').first()).toBeVisible()
    }
    if(name==='名錄')await expect(page.locator('tbody tr').first()).toBeVisible()
    if(name==='來源')await expect(page.getByTestId('monitor-note')).toContainText(coverage)
    if(name==='議員'){
     await expect(page.getByRole('note')).toContainText(coverage)
     await expect(map.locator('path.county:not([fill="#a69b90"])').first()).toBeVisible()
    }
   }
   if(paused)expect(requests).toBe(0)
   else await expect.poll(()=>requests).toBe(1)
   release()
   if(!paused)await expect(page.getByTestId('live-status')).toContainText('更新失敗')
   await expect(page.getByRole('note')).toContainText(coverage)
   await expect(map.locator('path.county:not([fill="#a69b90"])').first()).toBeVisible()
  }finally{release()}
 })
}

test('a newer cached observation and bundled districts survive a partial publication',async({page})=>{
 await servePublishedBuild(page,false)
 const collectedAt=new Date(Date.parse(published.collectedAt)+60_000).toISOString()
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
 await expect(page.getByTestId('live-status')).toContainText('已更新')
 await expect(page.getByTestId('race').first()).toContainText('測試快照候選人')
 await page.getByRole('navigation',{name:'分析分類'}).getByRole('link',{name:'議員',exact:true}).click()
 await expect(page.getByRole('note')).toContainText(coverage)
 // Let outstanding intercepted asset requests finish before the page API context is disposed.
 await page.unrouteAll({behavior:'wait'})
})
