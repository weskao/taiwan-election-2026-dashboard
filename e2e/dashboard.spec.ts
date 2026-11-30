import {test,expect,type Page} from '@playwright/test'
import {cecCodes} from './fixtures/sources'
import {parseCecMayor} from '../src/services/cecMayor'
import {mayorSeatCounts} from '../src/domain/model'
import {cecFragment} from '../tests/fixtures/cecFragment.mjs'

const noOverflow=(page:Page)=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)
const nav=(page:Page,name:string)=>page.getByRole('navigation',{name:'分析分類'}).getByRole('link',{name,exact:true}).click()
const refresh=(page:Page)=>page.getByRole('button',{name:'立即更新',exact:true}).click()
async function pick(page:Page,label:string,option:string){
 await page.getByRole('combobox',{name:label}).click()
 await page.getByRole('option',{name:option,exact:true}).click()
}

test.beforeEach(async ({page})=>{
 await page.addInitScript(()=>localStorage.setItem('election-refresh-seconds','0'))
 await page.goto('/#/council')
})

test('map first, 22 county paths, keyboard selection, charts and no horizontal overflow',async({page})=>{
 await expect(page.getByRole('heading',{level:1})).toContainText('選舉版圖')
 const map=page.getByTestId('map')
 await expect(map.locator('path.county')).toHaveCount(22)
 await expect(map.locator('.map-label text')).toHaveCount(22)
 const insets=map.locator('.map-inset rect')
 for(const [n,name] of ['金門縣','連江縣'].entries()){
  const [l,r]=[await map.locator('.map-label text',{hasText:name}).boundingBox(),await insets.nth(n).boundingBox()]
  expect(l&&r&&l.x>=r.x&&l.y>=r.y&&l.x+l.width<=r.x+r.width&&l.y+l.height<=r.y+r.height,name+' label inside its inset').toBe(true)
 }
 await expect(page.getByTestId('chart-selection')).toBeVisible()
 const county=map.locator('path.county').first()
 await county.focus()
 await county.press('Enter')
 await expect(county).toHaveClass(/chosen/)
 // Touch projects open the bottom sheet on Enter; close it before using the page.
 await page.keyboard.press('Escape')
 await expect(page.getByTestId('map-inspector')).toBeVisible()
 await expect(page.getByTestId('seat-column')).toHaveCount(5)
 expect(await noOverflow(page)).toBe(true)
 await nav(page,'縣市長')
 await expect(page.getByTestId('race')).toHaveCount(22)
 await nav(page,'名錄')
 await refresh(page)
 await expect(page.getByTestId('live-status')).toContainText('已更新')
 const search=page.getByRole('textbox',{name:'姓名或選區搜尋'})
 await expect(search).toBeVisible()
 await search.fill('不存在的姓名ABC')
 await expect(page.locator('[data-testid="directory-list"] > li, [data-testid="directory-table"] tbody tr')).toHaveCount(0)
 await expect(page.getByTestId('directory-empty')).toContainText('沒有符合條件的資料')
 expect(await noOverflow(page)).toBe(true)
})

test('refresh requests exactly one static snapshot and never calls an upstream relay',async({page})=>{
 const upstream:string[]=[]
 let snapshots=0
 await page.route('**/api/source/**',r=>{upstream.push(r.request().url());return r.abort()})
 await page.route('**/data/cec.json',r=>{snapshots++;return r.fulfill({status:503,body:'unavailable'})})
 await expect(page.getByRole('note')).toContainText('中選會選區已取得 0/221')
 await refresh(page)
 await expect(page.getByTestId('live-status')).toContainText('更新失敗')
 expect(snapshots).toBe(1)
 expect(upstream).toHaveLength(0)
})

test('refresh interval persists and a failed upstream preserves the snapshot',async({page})=>{
 await page.getByTestId('monitor-advanced-toggle').click()
 await pick(page,'更新頻率','30 秒')
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem('election-refresh-seconds'))).toBe('30')
 await pick(page,'更新頻率','暫停')
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem('election-refresh-seconds'))).toBe('0')
 await page.route('**/data/cec.json',r=>r.fulfill({status:503,body:'unavailable'}))
 await refresh(page)
 await expect(page.getByTestId('live-status')).toContainText('更新失敗')
 await expect(page.getByTestId('monitor-note')).toContainText('更新未成功')
 await expect(page.getByTestId('monitor-error-detail')).toContainText('HTTP 503')
 await expect(page.locator('path.county')).toHaveCount(22)
})

test('source-wide 403 is explained once and the 1-minute default is hinted',async({page})=>{
 await expect(page.locator('#monitor')).toContainText('預設每 1 小時檢查')
 await page.getByTestId('live-status').click()
 await expect(page.getByRole('dialog',{name:'更新資訊'})).toContainText('預設每 1 小時')
 await page.keyboard.press('Escape')
 await expect(page.getByRole('dialog',{name:'更新資訊'})).toBeHidden()
 await page.route('**/data/cec.json',r=>r.fulfill({status:403,body:'blocked'}))
 await refresh(page)
 await page.getByTestId('monitor-advanced-toggle').click()
 const note=page.getByTestId('monitor-error-detail')
 await expect(note).toContainText('HTTP 403')
 expect((await note.textContent())!.split('HTTP 403').length).toBe(2)
})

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
test('validated CEC snapshots update every county and feed the trend',async({page})=>{
 await mockMayorSnapshots(page,i=>({status:200,body:cecFragment({county:countyNames[i],candidates:[['測試乙',80000,'40.00','中國國民黨'],['測試甲',120000,'60.00','民主進步黨']]})}))
 await nav(page,'縣市長')
 await expect(page.getByTestId('trend-empty')).toBeVisible()
 await refresh(page)
 await expect(page.getByTestId('live-status')).toContainText(/^已更新 \d\d:\d\d/)
 await expect(page.getByTestId('trend-empty')).toContainText('目前 1 筆')
 await refresh(page)
 await expect(page.getByTestId('live-status')).toContainText('已更新')
 await expect(page.getByTestId('trend').locator('polyline')).toHaveCount(5)
 await expect(page.getByTestId('race').first()).toContainText('測試甲')
 await expect(page.getByTestId('race').first()).toContainText('開票完成')
 await expect(page.locator('path.county[fill="#36c89a"]')).toHaveCount(22)
})

test('party legend controls the map and the inspector never covers geography',async({page})=>{
 const map=page.getByTestId('map')
 await expect(map.locator('path.county')).toHaveCount(22)
 const legend=page.getByRole('group',{name:'地圖政黨篩選'})
 const dpp=legend.getByRole('button',{name:'民主進步黨',exact:true})
 await dpp.click()
 await expect(dpp).toHaveAttribute('aria-pressed','true')
 await expect(page.getByRole('combobox',{name:'地圖顯示方式'})).toHaveAttribute('data-value','0')
 await expect(map.locator('path.county').first()).toHaveAttribute('fill','#36c89a')
 await legend.getByRole('button',{name:'全部',exact:true}).click()
 await expect(page.getByRole('combobox',{name:'地圖顯示方式'})).toHaveAttribute('data-value','all')
 await map.locator('path.county').first().focus()
 const inspector=page.getByTestId('map-inspector')
 await expect(inspector).toContainText('席')
 await expect(inspector).toContainText('%')
 const svg=(await map.boundingBox())!,legendBox=(await legend.boundingBox())!,box=(await inspector.boundingBox())!
 expect(legendBox.y+legendBox.height).toBeLessThanOrEqual(svg.y+1)
 expect(box.y).toBeGreaterThanOrEqual(svg.y+svg.height-1)
 expect(await noOverflow(page)).toBe(true)
})

test('national charts are interactive and mayor pending count matches the map',async({page})=>{
 await expect(page.locator('path.county')).toHaveCount(22)
 const control=page.getByTestId('series-control-0')
 await control.click()
 await expect(control).toHaveAttribute('aria-pressed','true')
 await expect(page.getByTestId('chart-selection')).toContainText('民主進步黨')
 await control.click()
 await control.blur()
 await expect(page.getByTestId('chart-selection')).toContainText('總席次')
 await nav(page,'縣市長')
 await expect(page.getByRole('combobox',{name:'統計模式'})).toHaveAttribute('data-value','2')
 await expect(page.getByTestId('race')).toHaveCount(22)
 const pending=page.getByTestId('series-control-4')
 await expect(pending).toBeVisible()
 const pendingPaths=await page.locator('path.county[fill="#a69b90"]').count()
 // CountUp begins on first viewport entry, not on route mount.
 await pending.locator('.count').first().scrollIntoViewIfNeeded()
 await expect(pending.locator('.count').first()).toHaveText(String(pendingPaths))
 await pick(page,'統計模式','含領先')
 await expect(pending.locator('.count').first()).toHaveText('0')
 expect(await noOverflow(page)).toBe(true)
})

test('people directory filters by county from the council card and offers CSV',async({page})=>{
 await page.getByRole('button',{name:/查看議員名錄/}).click()
 await expect(page).toHaveURL(/#\/people\?county=/)
 await expect(page.getByRole('combobox',{name:'縣市'})).not.toHaveAttribute('data-value','all')
 await expect(page.getByRole('button',{name:'匯出 CSV'})).toBeVisible()
 const download=page.waitForEvent('download')
 await page.getByRole('button',{name:'匯出 CSV'}).click()
 expect((await download).suggestedFilename()).toBe('election-people.csv')
 await nav(page,'來源')
 await expect(page.getByRole('main')).toContainText('政府資料開放授權條款第 1 版')
 await expect(page.getByRole('link',{name:'中央選舉委員會開票網站'})).toHaveAttribute('href','https://vote.cec.gov.tw/2026-local/zh-TW/index.html')
})

test('warm neutral shell and motion settle to the real count',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.reload()
 await expect(page.locator('path.county')).toHaveCount(22)
 expect(await page.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor)).toBe('rgb(21, 18, 20)')
 const total=page.getByTestId('national-total').locator('.count')
 await total.scrollIntoViewIfNeeded()
 await expect(total).toHaveText('919')
 await page.screenshot({path:test.info().outputPath('dashboard.png'),fullPage:true,animations:'disabled'})
})

test('floating county card follows hover, pins on click, closes on Esc and outside click',async({page,hasTouch})=>{
 test.skip(hasTouch,'touch devices get the bottom sheet (overview.spec.ts)')
 const county=page.getByTestId('map').getByRole('button',{name:/^臺中市/})
 const card=page.getByTestId('county-card')
 await county.hover()
 await expect(page.getByRole('tooltip')).toContainText('臺中市')
 for(const p of ['民進黨','國民黨','民眾黨'])await expect(page.getByRole('tooltip').getByTestId('mini-shares')).toContainText(new RegExp(p+'\\s*\\d+\\.\\d%'))
 await county.click()
 const dialog=page.getByRole('dialog',{name:'臺中市 縣市資訊'})
 await expect(dialog).toBeVisible()
 await expect(dialog).toBeFocused()
 await expect(dialog).toContainText('議員')
 await expect(dialog.getByRole('button',{name:'查看詳情'})).toBeVisible()
 const vw=page.viewportSize()!.width,box=(await card.boundingBox())!
 expect(box.x).toBeGreaterThanOrEqual(0)
 expect(box.x+box.width).toBeLessThanOrEqual(vw)
 await page.keyboard.press('Escape')
 await expect(dialog).toBeHidden()
 await expect(county).toBeFocused()
 await county.press('Enter')
 await expect(dialog).toBeVisible()
 await dialog.getByRole('button',{name:'查看詳情'}).click()
 await expect(dialog).toBeHidden()
 await expect(county).toHaveAttribute('aria-pressed','true')
 const inspector=page.getByTestId('map-inspector')
 await expect(inspector).toBeInViewport({ratio:1})
 await expect(inspector.locator('[data-inspector-heading]')).toBeFocused()
 await county.click()
 await expect(dialog).toBeVisible()
 await page.getByRole('heading',{level:1}).click()
 await expect(card).toBeHidden()
 expect(await noOverflow(page)).toBe(true)
})

test('status pill is a 44px popover button: opens with interval and countdown, Esc and a second click close and refocus',async({page})=>{
 const pill=page.getByTestId('live-status')
 await expect(pill).toHaveAttribute('aria-haspopup','dialog')
 await expect(pill).toHaveAttribute('aria-expanded','false')
 expect((await pill.boundingBox())!.height).toBeGreaterThanOrEqual(44)
 await pill.click()
 const dialog=page.getByRole('dialog',{name:'更新資訊'})
 await expect(dialog).toBeVisible()
 await expect(pill).toHaveAttribute('aria-expanded','true')
 await expect(dialog).toContainText('已暫停自動更新')
 await dialog.getByRole('button',{name:'繼續'}).click()
 await expect(dialog).toContainText('每 1 小時自動更新')
 await expect(dialog).toContainText(/下次更新\s*\d+ 秒/)
 await expect(dialog).toContainText('縣市長（中選會）')
 await expect(dialog).toContainText('中選會選區已取得')
 await expect(dialog).toContainText('背景靜默更新，數字自動調整，不影響瀏覽')
 await expect(dialog.getByRole('button',{name:'立即更新'})).toBeVisible()
 const {width:vw,height:vh}=page.viewportSize()!,box=(await dialog.boundingBox())!
 expect(box.x).toBeGreaterThanOrEqual(0)
 expect(box.y).toBeGreaterThanOrEqual(0)
 expect(box.x+box.width).toBeLessThanOrEqual(vw)
 expect(box.y+box.height).toBeLessThanOrEqual(vh)
 expect(await noOverflow(page)).toBe(true)
 await page.keyboard.press('Escape')
 await expect(dialog).toBeHidden()
 await expect(pill).toBeFocused()
 await pill.click()
 await expect(dialog).toBeVisible()
 await pill.click()
 await expect(dialog).toBeHidden()
 await expect(pill).toBeFocused()
 expect(await noOverflow(page)).toBe(true)
})

// Timer-driven refreshes: a fake clock jumps past the 60 s interval, with no click that could dismiss a pinned card.
async function liveRefreshSetup(page:Page,body:(i:number)=>{status:number;body:string}){
 const start=Date.now()
 await page.clock.install({time:start})
 // Pause at a known future time before reload, rather than racing a live Date.now() sample.
 await page.clock.pauseAt(start+60_000)
 await page.addInitScript(()=>localStorage.setItem('election-refresh-seconds','60'))
 await mockMayorSnapshots(page,body)
 await page.reload()
 await expect(page.getByTestId('live-status')).toContainText(/^已更新/)
 // Finish the first-mount count-up (650 ms) before resuming the real clock.
 await page.clock.runFor(1000)
 await page.clock.resume()
}

test('an open status popover survives a refresh and updates in place',async({page})=>{
 let ok=true
 await liveRefreshSetup(page,i=>ok?{status:200,body:cecFragment({county:countyNames[i],candidates:[['測試甲',120000,'60.00','民主進步黨'],['測試乙',80000,'40.00','中國國民黨']]})}:{status:503,body:'unavailable'})
 await page.getByTestId('live-status').click()
 const dialog=page.getByRole('dialog',{name:'更新資訊'})
 await expect(dialog).toContainText('22/22 縣市成功')
 ok=false
 await page.clock.fastForward(61_000)
 await expect(dialog).toBeVisible()
 await expect(dialog).toContainText('0/22 縣市成功')
 await expect(dialog).toContainText('HTTP 503')
 await expect(page.getByTestId('live-status')).toContainText('更新失敗')
})

test('a background refresh preserves map, pinned card and selection without replaying entrance',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 let tied=false
 const fixture=(i:number)=>tied&&i===3
  ?cecFragment({county:countyNames[i],candidates:[['測試甲',70000,'35.00','民主進步黨'],['測試乙',130000,'65.00','中國國民黨']]})
  :cecFragment({county:countyNames[i],candidates:[['測試甲',120000,'60.00','民主進步黨'],['測試乙',80000,'40.00','中國國民黨']]})
 await liveRefreshSetup(page,i=>({status:200,body:fixture(i)}))
 await page.getByTestId('national-total').locator('.count').scrollIntoViewIfNeeded()
 await expect(page.getByTestId('national-total').locator('.count')).toHaveText('919')
 await nav(page,'縣市長')
 await expect(page.getByTestId('race')).toHaveCount(22)
 // The total is below the fold on narrow screens. Complete its first-entry animation
 // before recording the background-refresh invariants, then restore the inspection position.
 const mayorTotal=page.getByTestId('national-total').locator('.count')
 await mayorTotal.scrollIntoViewIfNeeded()
 await expect(mayorTotal).toHaveText('22')
 const canHover=await page.evaluate(()=>matchMedia('(hover: hover)').matches)
 const county=page.getByTestId('map').getByRole('button',{name:/^臺中市/})
 if(canHover){await county.click();await expect(page.getByRole('dialog',{name:'臺中市 縣市資訊'})).toBeVisible()}
 await expect(county).toHaveAttribute('aria-pressed','true')
 await page.evaluate(()=>window.scrollTo(0,150))
 // First-entry counters may start on the next observer delivery after scrolling. Let them settle before recording refresh-only mutations.
 await expect.poll(async()=>{await page.clock.runFor(750);return page.locator('main .count[data-count-phase="running"]').count()}).toBe(0)
 // Record every text any counter ever shows, and tag DOM nodes to prove nothing is re-created.
 const before=await page.evaluate(()=>{
  const w=window as any,main=document.querySelector('main')!,els=[...main.querySelectorAll('.count')]
  w.__els=els;w.__seen=els.map(e=>new Set([e.textContent]));w.__nodes=[document.querySelector('[data-testid=map]'),document.querySelector('path.county'),document.querySelector('[data-testid=race]')]
  new MutationObserver(()=>els.forEach((e,i)=>w.__seen[i].add(e.textContent))).observe(main,{subtree:true,childList:true,characterData:true})
  return {texts:els.map(e=>e.textContent),scroll:scrollY}
 })
 tied=true
 await page.clock.fastForward(61_000)
 await expect(page.getByTestId('race').nth(3)).toContainText('130,000')
 await expect(page.getByTestId('race').nth(3)).toContainText('測試乙')
 const after=await page.evaluate(()=>{
  const w=window as any
  return {texts:w.__els.map((e:Element)=>e.textContent),seen:w.__seen.map((s:Set<string>)=>[...s]),scroll:scrollY,
   same:[document.querySelector('[data-testid=map]'),document.querySelector('path.county'),document.querySelector('[data-testid=race]')].every((n,i)=>n===w.__nodes[i])}
 })
 expect(after.texts).not.toEqual(before.texts)
 // A refresh can interpolate visible values but must never replay from zero.
 after.seen.forEach((seen:string[],i:number)=>{
  const a=Number(before.texts[i]?.replace(/[^\d.-]/g,'')),b=Number(after.texts[i]?.replace(/[^\d.-]/g,''))
  if(a>0&&b>0)expect(seen).not.toContain('0')
 })
 expect(after.same).toBe(true)
 expect(after.scroll).toBe(before.scroll)
 await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0)
 await expect(mayorTotal).toHaveText('22')
 await expect(county).toHaveAttribute('aria-pressed','true')
 if(canHover)await expect(page.getByRole('dialog',{name:'臺中市 縣市資訊'})).toBeVisible()
})

// Inspect an older observation while new complete rounds arrive. The cursor must not jump.
test('trend inspection persists across refresh and can return to latest',async({page})=>{
 await mockMayorSnapshots(page,i=>({status:200,body:cecFragment({county:countyNames[i],candidates:[['測試乙',80000,'40.00','中國國民黨'],['測試甲',120000,'60.00','民主進步黨']]})}))
 await nav(page,'縣市長')
 await refresh(page)
 await expect(page.getByTestId('trend-empty')).toContainText('目前 1 筆')
 await refresh(page)
 const slider=page.locator('#trend-time')
 await expect(slider).toHaveAttribute('max','1')
 const chart=page.getByTestId('trend')
 await chart.scrollIntoViewIfNeeded()
 // The plot itself, not only its slider, must support dragging between observations.
 if(await page.evaluate(()=>matchMedia('(pointer: fine)').matches)){
  const rect=(await chart.boundingBox())!
  await page.mouse.move(rect.x+rect.width*.9,rect.y+rect.height*.5)
  await page.mouse.down()
  await page.mouse.move(rect.x+rect.width*.1,rect.y+rect.height*.5,{steps:5})
  await expect(slider).toHaveValue('0')
  await page.mouse.up()
 }
 await slider.focus()
 await slider.press('Home')
 await expect(slider).toHaveValue('0')
 await refresh(page)
 await expect(slider).toHaveAttribute('max','2')
 await expect(slider).toHaveValue('0')
 await page.getByRole('button',{name:'回到最新紀錄'}).click()
 await expect(slider).toHaveValue('2')
})

test('browser favicon and header reuse the same loadable brand icon on the people route',async({page})=>{
 await nav(page,'名錄')
 const favicon=page.locator('head link[rel="icon"][type="image/webp"]')
 const fallback=page.locator('head link[rel="icon"][type="image/x-icon"]')
 await expect(page.locator('head link[rel="icon"]')).toHaveCount(2)
 await expect(favicon).toHaveCount(1)
 await expect(fallback).toHaveCount(1)
 const iconUrl=await favicon.evaluate(el=>(el as HTMLLinkElement).href)
 expect(new URL(iconUrl).pathname).toMatch(/\/icon-192\.webp$/)
 const logo=page.locator('.atlas-header-inner > a img')
 await expect(logo).toHaveJSProperty('src',iconUrl)
 await expect(logo).toHaveJSProperty('naturalWidth',192)
 await expect(logo).toHaveJSProperty('naturalHeight',192)
 const response=await page.request.get(iconUrl)
 expect(response.ok()).toBe(true)
 expect(response.headers()['content-type']).toContain('image/webp')
 const fallbackUrl=await fallback.evaluate(el=>(el as HTMLLinkElement).href)
 expect(new URL(fallbackUrl).pathname).toMatch(/\/favicon\.ico$/)
 const fallbackResponse=await page.request.get(fallbackUrl)
 expect(fallbackResponse.ok()).toBe(true)
 expect((await fallbackResponse.body()).subarray(0,4)).toEqual(Buffer.from([0,0,1,0]))
})

test('non-map routes do not request map geometry until needed; navigation reuses it',async({page})=>{
 await page.goto('about:blank')
 let calls=0
 await page.route('**/maps/tw-counties.geojson',r=>{calls++;return r.continue()})
 await page.goto('/#/people')
 await expect(page.getByRole('textbox',{name:'姓名或選區搜尋'})).toBeVisible()
 await page.waitForLoadState('networkidle')
 expect(calls).toBe(0)
 await nav(page,'總覽')
 await expect(page.getByTestId('map').locator('path.county')).toHaveCount(22)
 await nav(page,'縣市長')
 await expect(page.getByTestId('map').locator('path.county')).toHaveCount(22)
 expect(calls).toBe(1)
})

for(const motion of [true,false])test('visible live vote delta respects motion '+motion,async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(on=>localStorage.setItem('election-data-motion',String(on)),motion)
 let updated=false
 await liveRefreshSetup(page,i=>({status:200,body:cecFragment({county:countyNames[i],candidates:[
  ['測試甲',updated?140000:120000,updated?'70.00':'60.00','民主進步黨'],
  ['測試乙',updated?60000:80000,updated?'30.00':'40.00','中國國民黨']
 ]})}))
 await nav(page,'縣市長')
 const counter=page.getByTestId('race').first().getByTestId('mayor-leader').locator('.count').nth(1)
 await counter.scrollIntoViewIfNeeded()
 await expect(counter).toHaveText('120,000')
 await counter.evaluate(el=>{
  const w=window as any
  w.__liveValues=[];w.__livePhases=[]
  new MutationObserver(()=>{
   w.__liveValues.push(el.textContent)
   w.__livePhases.push(el.getAttribute('data-count-phase'))
  }).observe(el,{subtree:true,childList:true,characterData:true,attributes:true})
 })
 updated=true
 await page.clock.fastForward(61_000)
 await expect(counter).toHaveAttribute('data-value','140000')
 await page.clock.runFor(700)
 await expect(counter).toHaveText('140,000')
 await expect(counter).toHaveAttribute('data-count-phase','settled')
 const observed=await page.evaluate(()=>({values:(window as any).__liveValues as string[],phases:(window as any).__livePhases as string[]}))
 expect(observed.phases.includes('running')).toBe(motion)
 const values=observed.values.map(v=>Number(v.replaceAll(',','')))
 expect(values.every(n=>n>=120000&&n<=140000)).toBe(true)
 if(motion)expect(values.some(n=>n>120000&&n<140000)).toBe(true)
})

test('third mayor candidate replaces runner-up in open hover or sheet and inspector',async({page,hasTouch})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(()=>localStorage.setItem('election-data-motion','true'))
 let round=0
 await liveRefreshSetup(page,i=>({status:200,body:cecFragment({county:countyNames[i],sent:50,total:100,candidates:round===0?
 [['測試甲',120000,'60','民主進步黨'],['測試乙',50000,'25','中國國民黨'],['測試丙',30000,'15','臺灣民眾黨']]:
 [['測試甲',125000,'50','民主進步黨'],['測試乙',55000,'22','中國國民黨'],['測試丙',70000,'28','臺灣民眾黨']]})}))
 await nav(page,'縣市長')
 const county=page.getByTestId('map').getByRole('button',{name:/^臺中市/})
 const card=page.getByTestId('county-card')
 if(hasTouch){await county.tap()}else{await county.hover()}
 const panel=hasTouch?page.getByTestId('county-sheet'):card
 await expect(panel.getByTestId('mayor-runner-up')).toContainText('測試乙')
 round=1
 await page.clock.fastForward(61_000)
 await expect(panel.getByTestId('mayor-runner-up')).toContainText('測試丙')
 await expect(panel.getByTestId('mayor-runner-up')).toContainText('70,000')
 await expect(panel.getByTestId('mayor-runner-up')).toContainText('28%')
 await expect(panel.getByTestId('mayor-runner-up')).not.toContainText('測試乙')
 await expect(page.getByTestId('race').nth(3).getByTestId('mayor-runner-up')).toContainText('測試丙')
 await expect(panel).toBeVisible()
})

test('mayor count badge updates in an open map panel without implying election',async({page,hasTouch})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 let complete=false
 await liveRefreshSetup(page,i=>({status:200,body:cecFragment({county:countyNames[i],sent:complete?100:50,total:100,candidates:[['測試甲',120000,'60.00','民主進步黨'],['測試乙',80000,'40.00','中國國民黨']]})}))
 await nav(page,'縣市長')
 const county=page.getByTestId('map').getByRole('button',{name:/^臺中市/})
 if(hasTouch)await county.tap();else await county.hover()
 const panel=hasTouch?page.getByTestId('county-sheet'):page.getByTestId('county-card')
 const badge=panel.getByTestId('mayor-count-status')
 await expect(badge).toHaveAttribute('data-count-status','counting')
 complete=true
 await page.clock.fastForward(61_000)
 await expect(badge).toHaveAttribute('data-count-status','complete')
 await expect(badge).toHaveText('開票完成')
 await expect(panel.getByTestId('elected-badge')).toHaveCount(0)
 await expect(panel).toBeVisible()
 await expect(page.getByTestId('map-inspector').getByTestId('mayor-count-status')).toHaveAttribute('data-count-status','complete')
 await expect(page.getByTestId('race').nth(3).getByTestId('mayor-count-status')).toHaveAttribute('data-count-status','complete')
 if(!hasTouch){await county.click();await expect(panel.getByTestId('mayor-count-status')).toHaveClass(await badge.getAttribute('class')??'')}
})
