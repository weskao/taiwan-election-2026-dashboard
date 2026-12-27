import {interactWithCounty} from './fixtures/mapInteraction'
import {cecCodes} from './fixtures/sources'
import {parseCecCouncil,parseCecMayor} from '../src/services/cecMayor'
import {readFileSync} from 'node:fs'
import {cecFragment} from '../tests/fixtures/cecFragment.mjs'
const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'))
import {test,expect} from '@playwright/test'

test.beforeEach(async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('election-refresh-seconds','0'))
})

test('short landscape keeps navigation in the header and map legible',async({page})=>{
  await page.setViewportSize({width:750,height:390})
  await page.goto('/#/council')
  const nav=page.getByTestId('tab-bar')
  const header=page.locator('header')
  const map=page.getByTestId('map')
  await expect(map.locator('path.county')).toHaveCount(22)
  const [n,h,m]=await Promise.all([nav.boundingBox(),header.boundingBox(),map.boundingBox()])
  expect(n&&h&&n.y>=h.y&&n.y+n.height<=h.y+h.height+1).toBeTruthy()
  // The full map must fit below the header rather than demand 350px in a 390px viewport.
  expect(m!.y).toBeGreaterThanOrEqual(h!.y+h!.height-1)
  expect(m!.y+m!.height).toBeLessThanOrEqual(390+1)
  expect(m!.height).toBeGreaterThanOrEqual(390-h!.height-32)
  await expect(page.getByTestId('live-status')).toBeVisible()
  await page.getByTestId('live-status').click()
  await expect(page.getByRole('dialog',{name:'更新資訊'})).toBeVisible()
  await page.keyboard.press('Escape')
})

test('county rank bars provide an explicit legend and do not clip percentages',async({page})=>{
  await page.setViewportSize({width:320,height:740})
  await page.goto('/#/council')
  const region=page.getByRole('heading',{name:'各縣市席次比較'}).locator('..').locator('..')
  const legend=region.getByRole('list',{name:'縣市席次政黨圖例'})
  await expect(legend.getByRole('listitem')).toHaveCount(5)
  const row=region.getByRole('button',{name:/^臺北市.*民主進步黨/})
  await expect(row).toHaveCount(1)
  await expect(row).toHaveAccessibleName(/中國國民黨/)
  const clipped=await region.locator('[data-rank-label]').evaluateAll(nodes=>nodes.filter(n=>{
    const e=n as HTMLElement
    return getComputedStyle(e).display!=='none'&&e.scrollWidth>e.clientWidth+1
  }).length)
  expect(clipped).toBe(0)
  for(const label of await page.getByTestId('seat-column').locator('small:last-child').all()){
    expect(await label.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true)
  }
  const table=region.getByRole('region',{name:'縣市詳細席次表，可水平捲動'})
  await expect(table).toBeVisible()
  expect(await table.evaluate(e=>e.scrollWidth>e.clientWidth)).toBe(true)
  await table.focus()
  await expect(table).toBeFocused()
  await table.evaluate(e=>e.scrollLeft=100)
  expect(await table.evaluate(e=>e.scrollLeft)).toBeGreaterThan(0)
})

test('all five pages fit and keep the final content accessible',async({page})=>{
  const viewport=page.viewportSize()!
  for(const route of ['overview','council','mayor','people','sources']){
    await page.goto('/#/'+route)
    await expect(page.getByRole('heading',{level:1})).toBeVisible()
    const brand=page.locator('header img[aria-hidden="true"][width="32"][height="32"]')
    await expect(brand).toBeVisible()
    await expect.poll(()=>brand.evaluate((image:HTMLImageElement)=>image.complete&&image.naturalWidth===192&&new URL(image.currentSrc).pathname.endsWith('/icon-192.webp'))).toBe(true)
    const brandBox=await brand.boundingBox()
    expect(brandBox?.width).toBe(32)
    expect(brandBox?.height).toBe(32)
    if(['overview','council','mayor'].includes(route))await expect(page.getByTestId('map').locator('path.county')).toHaveCount(22)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route+' width').toBe(true)
    const nav=page.getByTestId('tab-bar')
    for(const link of await nav.getByRole('link').all()){
      const b=(await link.boundingBox())!
      expect(b.height,route+' touch height').toBeGreaterThanOrEqual(44)
      expect(b.x).toBeGreaterThanOrEqual(-1)
      expect(b.x+b.width).toBeLessThanOrEqual(viewport.width+1)
      expect(await link.locator('span').evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true)
    }
    await page.screenshot({path:test.info().outputPath(route+'.png'),animations:'disabled'})
    await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight))
    const versionLabel=page.getByTestId('app-version')
    await expect(versionLabel).toBeVisible()
    await expect(versionLabel).toHaveText('v'+pkg.version)
    const versionBox=(await versionLabel.boundingBox())!
    expect(versionBox.x).toBeGreaterThanOrEqual(0)
    expect(versionBox.x+versionBox.width).toBeLessThanOrEqual(viewport.width+1)
    expect(versionBox.height).toBeLessThanOrEqual(24)
    const footer=(await page.locator('footer').boundingBox())!
    const b=(await nav.boundingBox())!
    const fixed=await nav.evaluate(el=>getComputedStyle(el).position==='fixed')
    expect(footer.y+footer.height,route+' footer').toBeLessThanOrEqual((fixed?b.y:viewport.height)+1)
  }
})

test('interactive controls use semantic mouse cursors without misleading static content',async({page})=>{
  await page.goto('/#/overview')
  const nav=page.getByTestId('tab-bar')
  await expect(nav.getByRole('link').first()).toHaveCSS('cursor','pointer')
  await expect(page.getByTestId('live-status')).toHaveCSS('cursor','pointer')
  await expect(page.getByTestId('lens').filter({visible:true}).getByRole('button').first()).toHaveCSS('cursor','pointer')
  await expect(page.getByTestId('overview-series-0')).toHaveCSS('cursor','pointer')
  await expect(page.getByTestId('map').locator('path.county').first()).toHaveCSS('cursor','pointer')
  const picker=page.getByRole('combobox',{name:'選擇縣市',exact:true})
  await expect(picker).toHaveCSS('cursor','pointer')
  await picker.click()
  await expect(page.getByRole('option',{name:'連江縣',exact:true})).toHaveCSS('cursor','pointer')
  await page.keyboard.press('Escape')

  await page.goto('/#/council')
  await expect(page.getByTestId('map-filters').getByRole('button').first()).toHaveCSS('cursor','pointer')
  // Scoped to the rank list: the map path for 臺北市 has a matching accessible name too.
  const ranks=page.getByRole('heading',{name:'各縣市席次比較'}).locator('..').locator('..')
  await expect(ranks.getByRole('button',{name:/^臺北市.*民主進步黨/})).toHaveCSS('cursor','pointer')
  await expect(page.getByTestId('seat-column').first()).toHaveCSS('cursor','pointer')
  await page.getByTestId('monitor-advanced-toggle').click()
  const custom=page.locator('#custom')
  await expect(custom).toHaveCSS('cursor','text')
  await custom.fill('1')
  const apply=page.getByRole('button',{name:'套用',exact:true})
  await expect(apply).toBeDisabled()
  await expect(apply).toHaveCSS('cursor','not-allowed')
  await expect(apply).toHaveCSS('pointer-events','auto')
  await custom.fill('60')
  await expect(apply).toBeEnabled()
  await expect(apply).toHaveCSS('cursor','pointer')

  await page.goto('/#/people')
  await expect(page.getByRole('textbox',{name:'姓名或選區搜尋'})).toHaveCSS('cursor','text')
})

test('data animation starts at zero, settles, and can be disabled persistently',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.addInitScript(()=>{
    const w=window as any
    w.__firstCount=null;w.__firstAnimated=null
    new MutationObserver(()=>{
      const el=document.querySelector('[data-testid="national-total"] .count')
      if(el&&w.__firstCount===null)w.__firstCount=el.textContent
      if(el?.getAttribute('data-count-phase')==='running'&&w.__firstAnimated===null)w.__firstAnimated=el.textContent
    }).observe(document,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['data-count-phase']})
  })
  await page.goto('/#/council')
  const total=page.getByTestId('national-total').locator('.count')
  await total.scrollIntoViewIfNeeded()
  await expect.poll(()=>page.evaluate(()=>(window as any).__firstAnimated)).toBe('0')
  await expect(total).toHaveAttribute('data-count-phase','settled')
  await expect(total).toHaveText('919')
  expect(await page.evaluate(()=>(window as any).__firstCount)).toBe('919')
  const bar=page.getByRole('progressbar').first().locator('span')
  await bar.locator('..').scrollIntoViewIfNeeded()
  await expect(bar).toHaveCSS('animation-name','atlas-bar-grow')
  const settings=page.getByRole('button',{name:'顯示設定',exact:true})
  await expect(settings).toHaveText('')
  await settings.click()
  const toggle=page.getByRole('switch',{name:'數據動畫',exact:true})
  await expect(toggle).toHaveAttribute('aria-checked','true')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-checked','false')
  await expect(total).toHaveText('919')
  await expect(bar).toHaveCSS('animation-name','none')
  await page.reload()
  await expect(total).toHaveText('919')
  expect(await page.evaluate(()=>(window as any).__firstCount)).toBe('919')
  await settings.click()
  await expect(toggle).toHaveAttribute('aria-checked','false')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-checked','true')
  await settings.click()
  await total.scrollIntoViewIfNeeded()
  await expect(total).toHaveText('919')
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(bar).toHaveCSS('animation-name','none')
})

test('county lens tabs keep a fixed frame and controls without obscuring the selected county',async({page,hasTouch})=>{
  await page.goto('/#/overview?lens=all')
  const c=page.getByTestId('map').getByRole('button',{name:/^澎湖縣/})
  await expect(c).toBeVisible()
  await c.press('Enter')
  const dialog=page.getByRole('dialog',{name:/^澎湖縣/})
  await expect(dialog).toBeVisible()
  // Wait for the sheet entrance animation before comparing its settled frame.
  await dialog.evaluate(e=>Promise.all(e.getAnimations().map(a=>a.finished)))
  const tabs=dialog.getByTestId('lens'),footer=dialog.getByRole('button',{name:'查看詳情'})
  const frame=async()=>({card:await dialog.boundingBox(),tabs:await tabs.boundingBox(),footer:await footer.boundingBox()})
  const before=await frame()
  for(const label of ['議員','縣市長','全部']){
    await tabs.getByRole('button',{name:label,exact:true}).click()
    await expect(tabs.getByRole('button',{name:label,exact:true})).toHaveAttribute('aria-pressed','true')
    const after=await frame()
    for(const k of ['card','tabs','footer'] as const){
      expect(after[k]).not.toBeNull()
      for(const prop of ['x','y','width','height'] as const)expect(Math.abs(after[k]![prop]-before[k]![prop]),label+' '+k+' '+prop).toBeLessThanOrEqual(2)
    }
  }
  if(!hasTouch&&await dialog.getAttribute('data-testid')==='county-card'){
    const rect=(await dialog.boundingBox())!,county=(await c.boundingBox())!
    expect(rect.x+rect.width<=county.x||rect.x>=county.x+county.width||rect.y+rect.height<=county.y||rect.y>=county.y+county.height).toBe(true)
  }
  await expect(footer).toBeInViewport()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(c).toBeFocused()
})

test('county lens tabs keep the map and card still on a scrolled page',async({page})=>{
  await page.goto('/#/overview?lens=all')
  const c=page.getByTestId('map').getByRole('button',{name:/^南投縣/})
  await expect(c).toBeVisible()
  await page.evaluate(()=>scrollTo(0,300))
  await c.press('Enter')
  const dialog=page.getByRole('dialog',{name:/^南投縣/}),tabs=dialog.getByTestId('lens'),map=page.getByTestId('map')
  await expect(dialog).toBeVisible()
  await dialog.evaluate(e=>Promise.all(e.getAnimations().map(a=>a.finished)))
  await page.evaluate(()=>scrollTo(0,300))
  const frame=async()=>({card:(await dialog.boundingBox())!.y,map:(await map.boundingBox())!.y,scroll:await page.evaluate(()=>scrollY)})
  for(const label of ['議員','縣市長','全部']){
    const before=await frame()
    await tabs.getByRole('button',{name:label,exact:true}).click()
    await expect(tabs.getByRole('button',{name:label,exact:true})).toHaveAttribute('aria-pressed','true')
    const after=await frame()
    const limit=await page.evaluate(()=>Math.max(0,document.documentElement.scrollHeight-innerHeight))
    expect(Math.abs(after.card-before.card),label+' card y').toBeLessThanOrEqual(2)
    // Natural clamping of a shortened document is allowed, but neither document geometry nor an otherwise valid scroll offset may jump.
    expect(Math.abs(after.map+after.scroll-before.map-before.scroll),label+' map document y').toBeLessThanOrEqual(2)
    expect(Math.abs(after.scroll-Math.min(before.scroll,limit)),label+' page scroll').toBeLessThanOrEqual(2)
  }
})

test('English UI and Chinese mobile county sheet keeps background vertically stationary',async({page,hasTouch})=>{
 test.skip(!hasTouch,'mobile sheet regression')
 await page.setViewportSize({width:390,height:844})
 await page.goto('/#/overview?lens=all')
 const map=page.getByTestId('map'),sheet=page.getByTestId('county-sheet')
 await expect(map.locator('path.county')).toHaveCount(22)
 const sample=()=>map.evaluate(el=>({scroll:scrollY,y:el.getBoundingClientRect().top,header:document.querySelector('header')!.getBoundingClientRect().top}))
 for(const id of [13,14,15,16,20,21]){
  const target=map.locator('[data-map-county="'+id+'"] .map-label-target')
  await expect(target).toBeVisible()
  const before=await sample()
  await target.tap()
  await expect(sheet).toBeVisible()
  await sheet.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
  await expect(map.locator('[data-county-path="'+id+'"]')).toHaveAttribute('aria-pressed','true')
  await expect.poll(async()=>{const a=await sample();return Math.max(Math.abs(a.scroll-before.scroll),Math.abs(a.y-before.y),Math.abs(a.header-before.header))}).toBeLessThanOrEqual(1)
  await sheet.getByRole('button',{name:'議員',exact:true}).tap()
  await expect.poll(async()=>{const a=await sample();return Math.max(Math.abs(a.scroll-before.scroll),Math.abs(a.y-before.y))}).toBeLessThanOrEqual(1)
  await sheet.getByRole('button',{name:'關閉縣市資訊'}).tap()
  await expect(sheet).toBeHidden()
  await expect.poll(async()=>{const a=await sample();return Math.max(Math.abs(a.scroll-before.scroll),Math.abs(a.y-before.y))}).toBeLessThanOrEqual(1)
 }
})

test('national donut and mayor bars share the data motion switch',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.goto('/#/overview')
 const summary=page.getByTestId('overview-national'), ring=summary.getByTestId('donut-reveal'),bar=summary.locator('.atlas-bar-fill').first()
 const group=ring.locator('xpath=ancestor::*[@data-reveal][1]')
 await group.scrollIntoViewIfNeeded()
 // The animation may have settled before this assertion on a larger viewport.
 await expect(group).toHaveAttribute('data-reveal-started','')
 await expect(group).toHaveAttribute('data-reveal',/^(entered|settled)$/)
 await summary.getByTestId('chart-selection').locator('.count').first().scrollIntoViewIfNeeded()
 await expect(summary.getByTestId('chart-selection').locator('.count').first()).toHaveText('919')
 const barGroup=bar.locator('..')
 await barGroup.scrollIntoViewIfNeeded()
 await expect(barGroup).toHaveAttribute('data-reveal-started','')
 await expect(barGroup).toHaveAttribute('data-reveal',/^(entered|settled)$/)
 await page.getByRole('button',{name:'顯示設定',exact:true}).click()
 const toggle=page.getByRole('switch',{name:'數據動畫',exact:true})
 await toggle.click()
 await expect(ring).toHaveCSS('animation-name','none')
 await expect(bar).toHaveCSS('animation-name','none')
 await expect(summary.getByTestId('chart-selection').locator('.count').first()).toHaveText('919')
 await toggle.click()
 await expect(ring).toHaveCSS('animation-name','none')
 await expect(bar).toHaveCSS('animation-name','none')
 await page.emulateMedia({reducedMotion:'reduce'})
 await expect(ring).toHaveCSS('animation-name','none')
 await expect(bar).toHaveCSS('animation-name','none')
})
async function loadVisualMayorFixture(page:import('@playwright/test').Page){
 const county='臺中市',collectedAt='2026-11-28T21:00:00Z'
 const result=parseCecMayor(cecFragment({county,sent:20,total:20,candidates:[
  ['測試市長甲',50700,'50.70','民主進步黨'],['測試市長乙',48400,'48.40','中國國民黨']
 ]}),county)
 const snapshot={schemaVersion:1,collectedAt,mayors:{[cecCodes[3]]:{collectedAt,result}},council:{},failedKeys:[],history:[]}
 await page.route('**/data/cec.json',route=>route.fulfill({json:snapshot}))
 await page.getByTestId('live-status').click()
 await page.getByRole('dialog',{name:'更新資訊'}).getByRole('button',{name:'立即更新',exact:true}).click()
 await page.keyboard.press('Escape')
 await expect(page.getByTestId('live-status')).toHaveAttribute('data-refresh-state',/^status\.(updated|checked)$/)
}

test('overview coloring exposes quantitative indicators and matching legend',async({page})=>{
 await page.goto('/#/overview')
 const map=page.getByTestId('map')
 await expect(map.locator('path.county')).toHaveCount(22)
 const select=page.getByRole('combobox',{name:'地圖顯示方式',exact:true}).filter({visible:true})
 await select.click()
 await page.getByRole('option',{name:'縣市長前兩名得票率差',exact:true}).click()
 await expect(page.getByTestId('metric-legend')).toContainText('百分點')
 const county=map.getByRole('button',{name:/^臺中市/})
 await expect(county).toHaveAccessibleName(/缺少資料/)
 await loadVisualMayorFixture(page)
 await expect(county).toHaveAccessibleName(/2\.3/)
 await select.click()
 await page.getByRole('option',{name:'議員待確認席次比例',exact:true}).click()
 await expect(page.getByTestId('metric-legend')).toContainText('待確認')
 await expect(county).toHaveAccessibleName(/待確認/)
})

test('mayor preview and details show the runner-up with secondary visual weight',async({page,hasTouch})=>{
  await page.goto('/#/overview?lens=mayor')
  await loadVisualMayorFixture(page)
  const county=page.getByTestId('map').getByRole('button',{name:/^臺中市/})
  if(!hasTouch&&await page.evaluate(()=>matchMedia('(hover: hover) and (pointer: fine)').matches)){
    await interactWithCounty(county,'hover')
    const tip=page.getByRole('tooltip')
    await expect(tip.getByTestId('mayor-runner-up')).toContainText('測試市長乙')
    await expect(tip.getByTestId('mayor-runner-up')).toContainText('48.4%')
    await expect(tip.getByTestId('mayor-runner-up')).toContainText('48,400')
    await expect(tip).not.toContainText('第二名')
  }
  await county.press('Enter')
  const dialog=page.getByRole('dialog',{name:/^臺中市/})
  await expect(dialog.getByTestId('mayor-leader')).toContainText('測試市長甲')
  const second=dialog.getByTestId('mayor-runner-up')
  await expect(second).toContainText('測試市長乙')
  // Short landscape sheets scroll internally; each counter starts on its own visible entry.
  const rate=second.locator('.count').first(),votes=second.locator('.count').last()
  await rate.scrollIntoViewIfNeeded()
  await expect(rate).toHaveText('48.4%')
  await votes.scrollIntoViewIfNeeded()
  await expect(votes).toHaveText('48,400')
  await expect(second).toContainText('48.4%')
  await expect(second).toContainText('48,400')
  await expect(second).not.toContainText('第二名')
  await expect(second).toHaveClass(/atlas-candidate-secondary/)
  await page.keyboard.press('Escape')
  await page.goto('/#/mayor')
  const raceRunnerUp=page.getByTestId('race').nth(3).getByTestId('mayor-runner-up')
  await raceRunnerUp.scrollIntoViewIfNeeded()
  await expect(raceRunnerUp).toContainText('48,400')
  await expect(page.locator('body')).not.toContainText('第二名')
  await expect(page.getByTestId('map-inspector').getByTestId('mayor-runner-up')).toBeVisible()
})

test('county dropdown replays shared data motion for every selection and respects the switch',async({page},info)=>{
 test.setTimeout(120_000)
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.goto('/#/overview?lens=all')
 const detail=page.locator('[data-county-detail]')
 const picker=detail.getByRole('combobox',{name:'選擇縣市',exact:true})
 const counties=JSON.parse(readFileSync(new URL('../src/snapshot.json',import.meta.url),'utf8')).rows.map((r:[string,number])=>r[0]) as string[]
 // Exercise all 22 on desktop; representative selections in each other device/browser project.
 const names=info.project.name==='desktop'?counties:['金門縣','臺中市','連江縣']
 async function select(name:string,on:boolean){
   await picker.click()
   await page.getByPlaceholder('搜尋選項').fill(name)
   await page.evaluate(({name,on})=>{
     const w=window as any
     w.__countyMotion=new Promise(resolve=>{
       const old=document.querySelector('[data-county-detail] [data-testid="section-council"]')
       const observer=new MutationObserver(()=>{
         const heading=document.querySelector('[data-county-detail] [data-inspector-heading]')
         const section=document.querySelector('[data-county-detail] [data-testid="section-council"]')
         if(heading?.textContent!==name||!section)return
         const count=section.querySelector('.count')
         const bar=section.querySelector('.atlas-stacked-reveal')
         if(!count||!bar)return
         observer.disconnect()
         resolve({replaced:old!==section,first:count.textContent,target:count.getAttribute('data-value'),animation:getComputedStyle(bar).animationName})
       })
       observer.observe(document.body,{subtree:true,childList:true,characterData:true})
     })
   },{name,on})
   await page.getByRole('option',{name,exact:true}).click()
   await expect(detail.locator('[data-inspector-heading]')).toHaveText(name)
   const state=await page.evaluate(()=>(window as any).__countyMotion)
   expect(state.replaced,name).toBe(true)
   // A replacement carries the true value before its first intersection callback.
   expect(state.first,name).toBe(state.target)
   // County seat bars now wait for their first visible intersection.
   const plot=detail.getByTestId('county-seat-bar'),count=detail.getByTestId('section-council').locator('.count').first()
   await plot.scrollIntoViewIfNeeded()
   await expect(plot).toHaveAttribute('data-entered','true')
   if(on){
    await expect(plot).toHaveAttribute('data-reveal-started','')
    await expect(plot).toHaveAttribute('data-reveal',/^(entered|settled)$/)
   }else await expect(plot).toHaveCSS('animation-name','none')
   // CountUp also waits for its own first entry.
   await count.scrollIntoViewIfNeeded()
   await expect(count).toHaveText(state.target)
 }
 for(const name of names)await select(name,true)
 await page.getByRole('button',{name:'顯示設定',exact:true}).click()
 await page.getByRole('switch',{name:'數據動畫',exact:true}).click()
 await page.keyboard.press('Escape')
 await expect(page.getByRole('dialog',{name:'顯示設定'})).toBeHidden()
 for(const name of ['金門縣','臺中市'])await select(name,false)
})

test('monitor note separates status and timestamps without clipping',async({page})=>{
 await page.goto('/#/overview')
 const note=page.getByTestId('monitor-note')
 await expect(note.locator('p[aria-live="polite"]')).toHaveCount(1)
 const fields=note.locator('dl > div')
 await expect(fields).toHaveCount(3)
 for(const label of ['上次檢查','縣市長','議員'])await expect(note.locator('dt').filter({hasText:label})).toHaveCount(1)
 await expect(fields.last().locator('dd')).toContainText('中選會選區已取得')
 for(const field of await fields.all())expect(await field.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true)
 expect(await note.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true)
})

test('sources presents readable sections and distinct source links',async({page})=>{
 await page.goto('/#/sources')
 const article=page.getByTestId('sources-article')
 await expect(article.getByRole('heading',{level:1})).toHaveText('資料來源與方法')
 await expect(article.getByRole('heading',{level:2})).toHaveCount(4)
 for(const name of ['中央選舉委員會開票網站','中選會選區及名額公告','國土測繪中心直轄市、縣市界線資料集','中選會網站資料開放宣告','資料更正'])await expect(article.getByRole('link',{name,exact:true})).toBeVisible()
 await expect(article.getByRole('link',{name:'國土測繪中心直轄市、縣市界線資料集'})).toHaveAttribute('href','https://data.gov.tw/dataset/7442')
 for(const p of await article.locator('section p').all()){
   expect(await p.evaluate(el=>{const s=getComputedStyle(el);return parseFloat(s.lineHeight)>=parseFloat(s.fontSize)*1.5&&el.scrollWidth<=el.clientWidth+1})).toBe(true)
 }
 for(const link of await article.getByRole('link').all())expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})

test('every page shows the package.json version in a quiet, unobscured footer line',async({page})=>{
  for(const route of ['overview','council','mayor','people','sources']){
    await page.goto('/#/'+route)
    await expect(page.getByRole('heading',{level:1})).toBeVisible()
    const label=page.locator('footer').getByTestId('app-version')
    await expect(label,route).toHaveText('v'+pkg.version)
    await expect(label,route).toHaveCSS('font-size','12px')
    // Retried: late data can grow the page after the first scroll. The hit test proves nothing fixed covers the label.
    await expect(async()=>{
      await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight))
      expect(await label.evaluate(e=>{const r=e.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e})).toBe(true)
    },route+' uncovered').toPass()
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route+' width').toBe(true)
  }
})

test('mayor precedes council in navigation, national summary, county detail and map popup',async({page,hasTouch})=>{
 await page.goto('/#/overview?lens=all')
 const nav=page.getByTestId('tab-bar')
 await expect(nav.getByRole('link')).toHaveText(['總覽','縣市長','議員','名錄','來源'])
 const lens=page.getByTestId('lens').filter({visible:true})
 await expect(lens.getByRole('button')).toHaveText(['全部','縣市長','議員'])
 const national=page.getByTestId('overview-national')
 await expect(national.getByRole('heading',{level:2})).toHaveText(['全國縣市長','全國議員席次'])
 const county=page.getByTestId('map').getByRole('button',{name:/^臺中市/})
 await expect(county).toBeVisible()
 if(!hasTouch&&await page.evaluate(()=>matchMedia('(hover: hover) and (pointer: fine)').matches)){
   await interactWithCounty(county,'hover')
   const tip=page.getByRole('tooltip')
   await expect(tip.getByTestId('mayor-leader')).toBeVisible()
   expect(await tip.evaluate(el=>!!(el.querySelector('[data-testid="mayor-leader"]')!.compareDocumentPosition(el.querySelector('[data-testid="mini-shares"]')!)&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true)
 }
 await county.press('Enter')
 const popup=page.getByRole('dialog',{name:/^臺中市/})
 await expect(popup).toBeVisible()
 for(const area of [popup,page.locator('[data-county-detail]')]){
   await expect(area.locator('[data-testid="section-mayor"],[data-testid="section-council"]')).toHaveCount(2)
   const order=await area.locator('[data-testid="section-mayor"],[data-testid="section-council"]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-testid')))
   expect(order).toEqual(['section-mayor','section-council'])
 }
 await page.keyboard.press('Escape')
})

test('overview keeps the county details below the map and national summary in its own column',async({page})=>{
 // County selection may load the published snapshot. Hold provenance constant
 // so this layout regression measures selection, not newly arriving observations.
 const collectedAt='2026-11-28T08:05:00Z'
 await page.route('**/data/cec.json',route=>route.fulfill({json:{schemaVersion:1,collectedAt,mayors:{},council:{},failedKeys:[],history:[]}}))
 await page.goto('/#/overview?lens=all')
 await page.getByRole('button',{name:'立即更新',exact:true}).click()
 await expect(page.getByTestId('live-status')).toHaveAttribute('data-refresh-state',/^status\.(updated|checked)$/)
 await expect(page.locator('#monitor button[aria-busy]')).toHaveAttribute('aria-busy','false')
 await expect(page.getByTestId('map').locator('path.county')).toHaveCount(22)
 const map=page.locator('.atlas-overview > .atlas-map'),stats=page.locator('.atlas-overview > .atlas-overview-stats'),detail=page.locator('.atlas-overview > [data-county-detail]')
 await expect(detail).toHaveCount(1)
 const before=await map.boundingBox()
 const svg=page.getByTestId('map')
 const svgBefore=await svg.boundingBox()
 for(const name of ['金門縣','臺中市']){
   await detail.getByRole('combobox',{name:'選擇縣市',exact:true}).click()
   await page.getByRole('option',{name,exact:true}).click()
   await expect(detail.locator('[data-inspector-heading]')).toHaveText(name)
   const [a,b,c]=await Promise.all([map.boundingBox(),stats.boundingBox(),detail.boundingBox()])
   expect(Math.abs(a!.height-before!.height)).toBeLessThanOrEqual(1)
   expect(Math.abs((await svg.boundingBox())!.height-svgBefore!.height)).toBeLessThanOrEqual(1)
   if(page.viewportSize()!.width>=1024){
    expect(Math.abs(c!.x-a!.x)).toBeLessThanOrEqual(1)
    expect(Math.abs(c!.width-a!.width)).toBeLessThanOrEqual(1)
    expect(c!.y-a!.y-a!.height).toBeGreaterThanOrEqual(0)
    expect(c!.y-a!.y-a!.height).toBeLessThanOrEqual(24)
    expect(b!.x).toBeGreaterThanOrEqual(a!.x+a!.width)
   }else{
    expect(b!.y).toBeGreaterThanOrEqual(a!.y+a!.height-1)
    expect(c!.y).toBeGreaterThanOrEqual(b!.y+b!.height-1)
   }
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})

test('searchable dropdown options share ordinary select hover and keyboard highlight styling',async({page})=>{
 await page.goto('/#/council')
 await page.getByRole('combobox',{name:'地圖顯示方式',exact:true}).click()
 const normal=page.getByRole('option').first()
 await normal.focus()
 const style={bg:'rgb(75, 62, 36)',color:'rgb(255, 243, 210)'}
 await expect(normal).toHaveCSS('background-color',style.bg)
 await expect(normal).toHaveCSS('color',style.color)
 await page.keyboard.press('Escape')
 await page.getByRole('combobox',{name:'選擇縣市',exact:true}).click()
 const search=page.getByPlaceholder('搜尋選項')
 await search.fill('金門')
 await search.press('ArrowDown')
 const option=page.getByRole('option',{name:'金門縣',exact:true})
 await expect(option).toHaveCSS('background-color',style.bg)
 await expect(option).toHaveCSS('color',style.color)
 if(await page.evaluate(()=>matchMedia('(hover: hover) and (pointer: fine)').matches)){
   await search.fill('')
   const other=page.getByRole('option',{name:'臺中市',exact:true})
   await other.hover()
   await expect(other).toHaveCSS('background-color',style.bg)
   await expect(other).toHaveCSS('color',style.color)
 }
 await page.keyboard.press('Escape')
})

test('wide tables disclose horizontal scrolling only when columns are hidden',async({page})=>{
 await page.setViewportSize({width:320,height:740})
 await page.goto('/#/council')
 const table=page.getByRole('region',{name:'縣市詳細席次表，可水平捲動'})
 const wrapper=table.locator('../..')
 const hint=wrapper.getByTestId('table-scroll-hint')
 const left=wrapper.getByRole('button',{name:'向左瀏覽欄位',exact:true})
 const right=wrapper.getByRole('button',{name:'向右瀏覽欄位',exact:true})
 const leftEdge=wrapper.locator('[data-slot="table-scroll-edge-left"]')
 const rightEdge=wrapper.locator('[data-slot="table-scroll-edge-right"]')
 await expect(table).toBeVisible()
 await expect(hint).toBeVisible()
 await expect(hint).toContainText('左右滑動，查看更多欄位')
 await expect(left).toBeDisabled()
 await expect(right).toBeEnabled()
 await expect(leftEdge).toHaveCount(0)
 await expect(rightEdge).toBeVisible()
 expect((await right.boundingBox())!.height).toBeGreaterThanOrEqual(44)
 expect((await right.boundingBox())!.width).toBeGreaterThanOrEqual(44)
 expect(await table.getAttribute('aria-describedby')).toBeTruthy()
 await right.click()
 await expect.poll(()=>table.evaluate(e=>e.scrollLeft)).toBeGreaterThan(0)
 await expect(left).toBeEnabled()
 await expect(leftEdge).toBeVisible()
 // Native touch/trackpad scrolling uses the same scroll state as the buttons.
 await table.evaluate(e=>e.scrollLeft=e.scrollWidth)
 await expect(right).toBeDisabled()
 await expect(rightEdge).toHaveCount(0)
 await expect(leftEdge).toBeVisible()
 await left.click()
 await expect(right).toBeEnabled()
 await table.evaluate(e=>e.scrollLeft=0)
 await expect(left).toBeDisabled()
 await expect(rightEdge).toBeVisible()
 await table.focus()
 await expect(table).toBeFocused()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
 await page.setViewportSize({width:1440,height:900})
 await expect(hint).toHaveCount(0)
 await expect(leftEdge).toHaveCount(0)
 await expect(rightEdge).toHaveCount(0)
 expect(await table.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true)
 await page.setViewportSize({width:320,height:740})
 await expect(hint).toBeVisible()
 await expect(right).toBeEnabled()
})

test('official people directory inherits the same table scroll affordance without per-page styling',async({page})=>{
 await page.setViewportSize({width:320,height:740})
 // Explicitly exercise table mode on a narrow viewport; automatic mode uses a list.
 await page.addInitScript(()=>localStorage.setItem('election-directory-view','table'))
 // The production directory starts empty; supply one validated official district.
 await page.route('**/data/cec.json',r=>r.fulfill({json:fixtureSnapshot('<b>臺中市 直轄市議員選舉 第2選舉區 候選人得票數</b>應選人數: 5 已送投票所數/總投票所數: 20/20 <table><tbody><tr><td class="electmark">◎</td><td>1</td><td>測試甲</td><td>女</td><td>1,200</td><td>60.00</td><td>中國國民黨</td></tr></tbody></table>')}))
 await page.goto('/#/people?county=臺中市')
 await page.getByRole('button',{name:'載入中選會資料',exact:true}).click()
 const table=page.getByRole('region',{name:'議員名錄，可水平捲動'})
 await expect(table).toBeVisible()
 await expect(table.getByText('測試甲',{exact:true})).toBeVisible()
 const wrapper=table.locator('../..')
 await expect(wrapper.getByTestId('table-scroll-hint')).toBeVisible()
 await wrapper.getByRole('button',{name:'向右瀏覽欄位',exact:true}).click()
 await expect.poll(()=>table.evaluate(e=>e.scrollLeft)).toBeGreaterThan(0)
 await table.evaluate(e=>e.scrollLeft=e.scrollWidth)
 await expect(wrapper.getByRole('button',{name:'向右瀏覽欄位',exact:true})).toBeDisabled()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})

test('map inspector loads official candidates and previews every party tile',async({page,hasTouch})=>{
 await page.route('**/data/cec.json',r=>{
  const candidates=[['◎','甲候選人','民主進步黨','1200','30.00'],['◎','乙候選人','中國國民黨','1000','25.00'],['◎','丙候選人','臺灣民眾黨','800','20.00'],['●','丁候選人','無黨籍','600','15.00'],['','戊候選人','無黨籍','400','10.00']]
  return r.fulfill({json:fixtureSnapshot('<b>臺中市 直轄市議員選舉 第2選舉區 候選人得票數</b>應選人數: 5 已送投票所數/總投票所數: 20/20 <table><tbody>'+candidates.map(([mark,name,party,votes,rate],i)=>'<tr><td>'+mark+'</td><td>'+(i+1)+'</td><td>'+name+'</td><td>女</td><td>'+votes+'</td><td>'+rate+'</td><td>'+party+'</td></tr>').join('')+'</tbody></table>')})
 })
 await page.goto('/#/council')
 const map=page.getByTestId('map'),county=map.getByRole('button',{name:/^臺中市/})
 const inspector=page.getByTestId('map-inspector'),panel=inspector.getByTestId('council-candidate-preview')
 // Pin the requested county before moving the pointer into the inspector.
 await county.press('Enter');await page.keyboard.press('Escape')
 await expect(panel.getByTestId('council-candidate-row').first()).toBeVisible()
 await panel.getByTestId('council-candidate-row').first().scrollIntoViewIfNeeded()
 if(!hasTouch)await page.mouse.move(0,0)
 await expect(panel.getByTestId('council-candidate-row').first()).toContainText('甲候選人')
 await expect(panel).toContainText('1,200')
 await expect(panel).toContainText('30%')
 await expect(panel).toContainText('第2選舉區')
 await expect(panel).toContainText('當選')
 for(const [i,name] of ['甲候選人','乙候選人','丙候選人','丁候選人','戊候選人'].entries()){
  const tile=panel.getByTestId('council-preview-party-'+i)
  if(hasTouch){
   await tile.tap()
  }else{
   await tile.hover()
   await expect(tile).toHaveClass(/atlas-inspector-active/)
   await expect(panel.getByTestId('council-candidate-row').first()).toContainText(name)
   const point=await tile.boundingBox()
   if(!point)throw Error('Party tile has no bounding box')
   // Focus moves from the previously pinned tile on mousedown, before click.
   // A separate event turn exposes any temporary fallback to the old selection.
   await page.mouse.move(point.x+point.width/2,point.y+point.height/2)
   await page.mouse.down()
   await expect(tile).toHaveClass(/atlas-inspector-active/)
   await expect(panel.locator('.atlas-inspector-active')).toHaveCount(1)
   await expect(panel.getByTestId('council-candidate-row').first()).toContainText(name)
   if(i>0){
    const oldTile=panel.getByTestId('council-preview-party-'+(i-1))
    await expect(oldTile).not.toHaveClass(/atlas-inspector-active/)
    await expect(oldTile).toHaveCSS('transition-duration','0s')
   }
   await page.mouse.up()
  }
  await expect(tile).toHaveAttribute('aria-pressed','true')
  await expect(panel.getByTestId('council-candidate-row').first()).toContainText(name)
  if(!hasTouch)await panel.getByTestId('council-preview-heading').hover()
  await expect(tile).toHaveClass(/atlas-inspector-active/)
  if(hasTouch&&!(await page.evaluate(()=>matchMedia('(any-hover: hover) and (any-pointer: fine)').matches))){
   // WebKit can emit mouse boundary events over a different tile after a touch-triggered scroll.
   const other=panel.getByTestId('council-preview-party-'+((i+1)%5))
   await other.dispatchEvent('pointerenter',{pointerType:'mouse'})
   await expect(tile).toHaveClass(/atlas-inspector-active/)
   await expect(other).not.toHaveClass(/atlas-inspector-active/)
   await expect(panel.getByTestId('council-candidate-row').first()).toContainText(name)
  }
 }
 await panel.getByRole('button',{name:'全部候選人',exact:true}).click()
 await expect(panel.getByTestId('council-candidate-row')).toHaveCount(4)
 await panel.getByRole('button',{name:'展開全部候選人',exact:true}).click()
 await expect(panel.getByTestId('council-candidate-row')).toHaveCount(5)
 const last=panel.getByTestId('council-candidate-row').last()
 await expect.poll(()=>last.evaluate(e=>{
  const r=e.getBoundingClientRect(),header=document.querySelector('header')!.getBoundingClientRect(),nav=document.querySelector('[data-testid="tab-bar"]')!
  const bottom=getComputedStyle(nav).position==='fixed'?nav.getBoundingClientRect().top:innerHeight
  return r.top>=header.bottom-1&&r.bottom<=bottom+1
 })).toBe(true)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})

function fixtureSnapshot(html:string){
 const collectedAt='2026-11-28T21:00:00Z'
 return {schemaVersion:1,collectedAt,mayors:{},council:{[cecCodes[3]+'-2']:{collectedAt,result:parseCecCouncil(html,'臺中市',2)}},failedKeys:[],history:[]}
}

test('mayor official winner badge is adjacent to the name across views, without labelling completed unmarked races as elected',async({page})=>{
 await page.route('**/data/cec.json',r=>{
  const collectedAt='2026-11-28T21:00:00Z'
  const counties=JSON.parse(readFileSync(new URL('../src/snapshot.json',import.meta.url),'utf8')).rows
  const mayors=Object.fromEntries(counties.map((row:string[],n:number)=>{
   const county=row[0]
   const html='<b>'+county+' 縣市長選舉 候選人得票數</b>已送投票所數/總投票所數: 20/20 <table><tbody><tr><td class="electmark">'+(n===3?'◎':'')+'</td><td>1</td><td>測試勝選者</td><td>女</td><td>1,200</td><td>60.00</td><td>民主進步黨</td></tr><tr><td class="electmark"></td><td>2</td><td>測試次名</td><td>男</td><td>800</td><td>40.00</td><td>中國國民黨</td></tr></tbody></table>'
   return [cecCodes[n],{collectedAt,result:parseCecMayor(html,county)}]
  }))
  return r.fulfill({json:{schemaVersion:1,collectedAt,mayors,council:{},failedKeys:[],history:[]}})
 })
 await page.goto('/#/mayor')
 await page.getByTestId('live-status').click()
 await page.getByRole('dialog',{name:'更新資訊'}).getByRole('button',{name:'立即更新',exact:true}).click()
 await page.keyboard.press('Escape')
 const races=page.getByTestId('race')
 await expect(races.nth(3).getByTestId('elected-badge')).toHaveText('當選')
 await expect(races.nth(0).getByTestId('elected-badge')).toHaveCount(0)
 await expect(races.nth(0).getByTestId('candidate-result-badge')).toHaveText('最高票')
 await expect(races.nth(3).getByTestId('mayor-runner-up').getByTestId('elected-badge')).toHaveCount(0)
 await expect(page.getByTestId('map-inspector').getByTestId('elected-badge')).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})


test('cold touch map opens the correct sheet on the first actual tap without hover side effects',async({page,hasTouch})=>{
 test.skip(!hasTouch,'native touch regression')
 // Keep the data request pending: opening a county must not depend on the snapshot network.
 let release!:()=>void
 const hold=new Promise<void>(resolve=>{release=resolve})
 await page.route('**/data/cec.json',async route=>{await hold;await route.fulfill({status:503,body:'unavailable'}).catch(()=>{})})
 try{
  for(const route of ['overview','council','mayor']){
   await page.goto('/#/'+route)
   const county=page.getByTestId('map').getByRole('button',{name:/^臺中市/})
   await expect(county).toBeVisible()
   const sheet=page.getByTestId('county-sheet')
   // iOS can emit compatibility mouseenter/focus before click. No preview DOM mutation on touch.
   await county.dispatchEvent('pointerenter',{pointerType:'touch',isPrimary:true})
   await county.dispatchEvent('mouseenter')
   await county.dispatchEvent('focus')
   if(route==='overview'){
    // The empty-state paragraph is also a focus target, but is not a county heading.
    await expect(page.locator('[data-county-detail] p[data-inspector-heading]')).toBeVisible()
    await expect(page.locator('[data-county-detail] h2[data-inspector-heading]')).toHaveCount(0)
   }else{
    await expect(page.getByTestId('map-inspector')).not.toContainText('預覽')
   }
   await expect(sheet).toHaveCount(0)
   await interactWithCounty(county,'tap')
   await expect(sheet).toBeVisible({timeout:2000})
   await expect(sheet.getByRole('heading',{name:'臺中市',exact:true})).toBeVisible()
   await sheet.getByRole('button',{name:'關閉縣市資訊',exact:true}).click()
   await expect(sheet).toHaveCount(0)
   await expect(page.getByRole('tooltip')).toHaveCount(0)
   await interactWithCounty(county,'tap')
   await expect(sheet).toBeVisible({timeout:2000})
   await expect(sheet.getByRole('heading',{name:'臺中市',exact:true})).toBeVisible()
   await sheet.getByRole('button',{name:'關閉縣市資訊',exact:true}).click()
   await expect(sheet).toHaveCount(0)
  }
 }finally{release()}
})

test('touch chart legend and candidate tiles activate on the first tap, not on compatibility hover',async({page,hasTouch})=>{
 test.skip(!hasTouch,'native touch regression')
 await page.route('**/data/cec.json',r=>r.fulfill({json:fixtureSnapshot('<b>臺中市 直轄市議員選舉 第2選舉區 候選人得票數</b>應選人數: 5 已送投票所數/總投票所數: 20/20 <table><tbody><tr><td>◎</td><td>1</td><td>測試候選人</td><td>女</td><td>1200</td><td>60.00</td><td>民主進步黨</td></tr></tbody></table>')}))
 await page.goto('/#/council')
 const legend=page.getByTestId('series-control-0')
 const chart=page.getByTestId('chart-selection')
 const baseline=await chart.locator('small').textContent()
 await legend.dispatchEvent('mouseenter')
 await expect(chart.locator('small')).toHaveText(baseline!)
 await legend.tap()
 await expect(legend).toHaveAttribute('aria-pressed','true')
 await legend.tap()
 await expect(legend).toHaveAttribute('aria-pressed','false')
 const panel=page.getByTestId('map-inspector').getByTestId('council-candidate-preview')
 const tile=panel.getByTestId('council-preview-party-0')
 await tile.tap()
 await expect(tile).toHaveAttribute('aria-pressed','true')
 await expect(panel.getByTestId('council-candidate-row').first()).toContainText('測試候選人')
})

test('native touch opens both select variants and chooses an option on the first tap',async({page,hasTouch})=>{
 test.skip(!hasTouch,'native touch regression')
 await page.goto('/#/council')
 const mode=page.getByRole('combobox',{name:'地圖顯示方式',exact:true})
 await mode.tap()
 const option=page.getByRole('option',{name:/民主進步黨/})
 await expect(option).toBeVisible()
 await option.tap()
 await expect(mode).toHaveAttribute('data-value','0')
 const county=page.getByRole('combobox',{name:'選擇縣市',exact:true})
 for(const name of ['金門縣','臺中市']){
  await county.tap()
  const search=page.getByPlaceholder('搜尋選項')
  await expect(search).toBeVisible()
  await search.fill(name)
  await page.getByRole('option',{name,exact:true}).tap()
  await expect(county).toContainText(name)
  await expect(search).toHaveCount(0)
 }
})

test('national columns preview on mouse hover and select on first native activation',async({page,hasTouch})=>{
 await page.goto('/#/council')
 const chart=page.getByTestId('seat-columns')
 const columns=chart.getByTestId('seat-column')
 const detail=chart.getByTestId('seat-column-detail')
 await expect(columns).toHaveCount(5)
 const first=columns.nth(0),second=columns.nth(1)
 await expect(detail.getByTestId('seat-column-detail-title')).toHaveText('全國席次概況')
 if(!hasTouch){
  await first.hover()
  await expect(detail.getByTestId('seat-column-detail-title')).toHaveText('民主進步黨')
  await expect(first).toHaveAttribute('aria-pressed','false')
  await chart.getByRole('heading',{name:'全國席次柱狀圖'}).hover()
  await expect(detail.getByTestId('seat-column-detail-title')).toHaveText('全國席次概況')
  await first.click()
 }else{
  await first.dispatchEvent('mouseenter')
  await expect(detail.getByTestId('seat-column-detail-title')).toHaveText('全國席次概況')
  await first.tap()
 }
 await expect(first).toHaveAttribute('aria-pressed','true')
 await expect(detail.getByTestId('seat-column-detail-title')).toHaveText('民主進步黨')
 if(hasTouch)await second.tap();else await second.click()
 await expect(second).toHaveAttribute('aria-pressed','true')
 await expect(first).toHaveAttribute('aria-pressed','false')
 await expect(detail.getByTestId('seat-column-detail-title')).toHaveText('中國國民黨')
 await second.press('Enter')
 await expect(second).toHaveAttribute('aria-pressed','false')
 await expect(detail.getByTestId('seat-column-detail-title')).toHaveText('全國席次概況')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})

test('columns reveal on first viewport entry and respect the shared motion toggle',async({page})=>{
 await page.setViewportSize({width:390,height:740})
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(()=>{
  // Seed only a fresh context; reloading must preserve the user's actual preference.
  if(localStorage.getItem('election-data-motion')===null)localStorage.setItem('election-data-motion','true')
 })
 await page.goto('/#/council')
 const plot=page.getByTestId('seat-columns-plot')
 const fill=plot.locator('.atlas-column-fill').first()
 await expect(plot).not.toBeInViewport()
 await expect(plot).toHaveAttribute('data-entered','false')
 await expect(fill).toHaveCSS('animation-name','none')
 await plot.scrollIntoViewIfNeeded()
 await expect(plot).toHaveAttribute('data-entered','true')
 await expect(fill).toHaveCSS('animation-name','atlas-column-grow')
 await plot.evaluate(e=>Promise.all(e.getAnimations({subtree:true}).map(a=>a.finished)))
 await page.evaluate(()=>scrollTo(0,0))
 await plot.scrollIntoViewIfNeeded()
 await expect(plot).toHaveAttribute('data-entered','true')
 expect(await fill.evaluate(e=>e.getAnimations().length)).toBe(0)
 await page.getByRole('button',{name:'顯示設定',exact:true}).click()
 await page.getByRole('switch',{name:'數據動畫',exact:true}).click()
 await expect(fill).toHaveCSS('animation-name','none')
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem('election-data-motion'))).toBe('false')
 await page.keyboard.press('Escape')
 await page.evaluate(()=>scrollTo(0,0))
 await page.reload()
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem('election-data-motion'))).toBe('false')
 // Disabled motion settles immediately, even before the first intersection.
 await expect(plot).toHaveAttribute('data-reveal','settled')
 await expect(plot).toHaveAttribute('data-entered','true')
 await plot.scrollIntoViewIfNeeded()
 await expect(plot).toHaveAttribute('data-entered','true')
 await expect(fill).toHaveCSS('animation-name','none')
 await expect(plot.getByTestId('seat-column').first().locator('.count').first()).toHaveText(await plot.getByTestId('seat-column').first().locator('.count').first().getAttribute('aria-label')??'')
 await page.emulateMedia({reducedMotion:'reduce'})
 await expect(fill).toHaveCSS('animation-name','none')
})

test('county party seat lists expand only counted official winners and animate disclosure',async({page,hasTouch})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(()=>localStorage.setItem('election-data-motion','true'))
 await page.route('**/data/cec.json',r=>r.fulfill({json:fixtureSnapshot('<b>臺中市 直轄市議員選舉 第2選舉區 候選人得票數</b>應選人數: 5 已送投票所數/總投票所數: 20/20 <table><tbody><tr><td>◎</td><td>1</td><td>測試當選甲</td><td>女</td><td>1200</td><td>40.00</td><td>民主進步黨</td></tr><tr><td>●</td><td>2</td><td>測試當選乙</td><td>女</td><td>900</td><td>30.00</td><td>中國國民黨</td></tr><tr><td></td><td>3</td><td>測試待確認甲</td><td>男</td><td>600</td><td>20.00</td><td>民主進步黨</td></tr></tbody></table>')}))
 await page.goto('/#/council')
 // Auto-refresh is paused by beforeEach; explicitly load the mocked official snapshot.
 const status=page.getByTestId('live-status')
 if(hasTouch)await status.tap();else await status.click()
 const refresh=page.getByRole('dialog',{name:'更新資訊'}).getByRole('button',{name:'立即更新',exact:true})
 if(hasTouch)await refresh.tap();else await refresh.click()
 await expect(status).toHaveAttribute('data-refresh-state',/^status\.(updated|checked)$/)
 await page.keyboard.press('Escape')
 const list=page.locator('[data-county-detail]').getByTestId('county-party-seats')
 const dpp=list.getByTestId('county-party-toggle-0'),kmt=list.getByTestId('county-party-toggle-1')
 await expect(dpp).toHaveAttribute('aria-expanded','false')
 const detail=page.locator('[data-county-detail]')
 const segment=detail.getByTestId('county-seat-segment-0')
 const preview=detail.getByTestId('county-seat-preview')
 await expect(segment).toBeVisible()
 const bar=detail.getByTestId('county-seat-bar')
 const fills=bar.locator('.atlas-county-seat-fill')
 const geometry=()=>fills.evaluateAll(elements=>elements.map(el=>{
  const r=el.getBoundingClientRect(),style=getComputedStyle(el)
  return {left:r.left,right:r.right,height:r.height,tl:parseFloat(style.borderTopLeftRadius),tr:parseFloat(style.borderTopRightRadius),bl:parseFloat(style.borderBottomLeftRadius),br:parseFloat(style.borderBottomRightRadius),shadow:style.boxShadow}
 }))
 const initial=await geometry()
 expect(initial.length).toBeGreaterThan(1)
 expect(initial[0].tl).toBeGreaterThan(0)
 expect(initial[0].bl).toBeGreaterThan(0)
 expect(initial.at(-1)!.tr).toBeGreaterThan(0)
 expect(initial.at(-1)!.br).toBeGreaterThan(0)
 for(let i=0;i<initial.length;i++){
  expect(initial[i].shadow).toBe('none')
  expect(initial[i].height).toBe(initial[0].height)
  if(i>0){
   expect(Math.abs(initial[i-1].right-initial[i].left)).toBeLessThan(1)
   expect([initial[i-1].tr,initial[i-1].br,initial[i].tl,initial[i].bl]).toEqual([0,0,0,0])
  }
 }
 expect((await bar.boundingBox())!.height).toBeGreaterThanOrEqual(44)
 if(!hasTouch){
  // Use real Tab traversal, including the reverse direction; the hit area must never acquire a ring.
  await segment.focus()
  await page.keyboard.press('Tab')
  const next=bar.locator('button:focus')
  await expect(next).toHaveAttribute('tabindex','0')
  await expect(next).toHaveCSS('outline-style','none')
  await expect(next).toHaveCSS('box-shadow','none')
  await expect(next).toHaveCSS('background-image',/linear-gradient/)
  await page.keyboard.press('Shift+Tab')
  await expect(segment).toBeFocused()
  await expect(segment).toHaveCSS('outline-style','none')
  await expect(segment).toHaveCSS('box-shadow','none')
  await expect(segment).toHaveCSS('background-image',/linear-gradient/)
  expect(await geometry()).toEqual(initial)
  await page.keyboard.press('Shift+Tab')
 } 
 if(!hasTouch){
  await segment.hover()
  await expect(preview).toContainText('民主進步黨')
  await expect(preview).toContainText('測試當選甲')
  await expect(dpp).toHaveAttribute('data-active','true')
  await expect(dpp).toHaveAttribute('aria-expanded','false')
  await expect(segment.locator('.atlas-county-seat-fill')).toHaveCSS('height',initial[0].height+'px')
  await detail.getByRole('heading',{level:2}).hover()
  await expect(dpp).toHaveAttribute('data-active','false')
 }else{
  await segment.dispatchEvent('mouseenter')
  await expect(dpp).toHaveAttribute('data-active','false')
 }
 if(hasTouch)await segment.tap();else await segment.click()
 await expect(segment).toHaveCSS('outline-style','none')
 await expect(segment).toHaveCSS('box-shadow','none')
 await expect(dpp).toHaveAttribute('aria-expanded','true')
 await expect(detail.getByTestId('county-party-panel-0')).toContainText('測試當選甲')
 await expect(segment).toHaveAttribute('aria-pressed','true')
 await expect(segment.locator('.atlas-county-seat-fill')).toHaveCSS('height',initial[0].height+'px')
 if(hasTouch)await segment.tap();else await segment.click()
 await expect(dpp).toHaveAttribute('aria-expanded','false')
 await expect(detail.getByTestId('county-party-panel-0')).toHaveCount(0)
 if(!hasTouch){await dpp.hover();await expect(dpp).toHaveAttribute('aria-expanded','false')}
 if(hasTouch)await dpp.tap();else await dpp.click()
 await expect(dpp).toHaveAttribute('aria-expanded','true')
 const panel=list.getByTestId('county-party-panel-0')
 await expect(panel.getByTestId('council-candidate-row').filter({hasText:'測試當選甲'})).toBeVisible()
 await expect(panel).not.toContainText('測試待確認甲')
 await expect(panel).toHaveCSS('transition-duration','0.26s, 0.2s')
 await expect(panel.getByTestId('council-candidate-row').filter({hasText:'測試當選甲'}).getByTestId('elected-badge')).toHaveText('當選')
 if(hasTouch)await dpp.tap();else await dpp.click()
 await expect(dpp).toHaveAttribute('aria-expanded','false')
 await expect(panel).toHaveCount(0)
 await kmt.press('Enter')
 await expect(kmt).toHaveAttribute('aria-expanded','true')
 await expect(list.getByTestId('county-party-panel-1')).toContainText('測試當選乙')
 await kmt.press('Space')
 await expect(kmt).toHaveAttribute('aria-expanded','false')
 await page.getByRole('button',{name:'顯示設定',exact:true}).click()
 await page.getByRole('switch',{name:'數據動畫',exact:true}).click()
 await page.keyboard.press('Escape')
 await expect(page.getByRole('dialog',{name:'顯示設定'})).toHaveCount(0)
 if(hasTouch)await dpp.tap();else await dpp.click()
 await expect(panel).toBeVisible()
 expect(await panel.evaluate(e=>e.getAnimations().length)).toBe(0)
 await dpp.press('Enter')
 await expect(panel).toHaveCount(0)
 await page.getByRole('button',{name:'顯示設定',exact:true}).click()
 await page.getByRole('switch',{name:'數據動畫',exact:true}).click()
 await page.keyboard.press('Escape')
 await expect(page.getByRole('dialog',{name:'顯示設定'})).toHaveCount(0)
 await page.emulateMedia({reducedMotion:'reduce'})
 await dpp.press('Enter')
 await expect(panel).toBeVisible()
 expect(await panel.evaluate(e=>e.getAnimations().length)).toBe(0)
 await dpp.press('Enter')
 await expect(panel).toHaveCount(0)
 // The map dialog shares the same disclosure, while hover-only tooltips remain noninteractive.
 await expect(page.getByRole('dialog',{name:'顯示設定'})).toHaveCount(0)
 const county=page.getByTestId('map').getByRole('button',{name:/^臺中市/})
 // Centre the SVG target between the sticky header and fixed phone navigation.
 await county.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}))
 if(hasTouch)await interactWithCounty(county,'tap');else await county.press('Enter')
 const dialog=page.getByRole('dialog',{name:/^臺中市/})
 const dialogToggle=dialog.getByTestId('county-party-toggle-0')
 if(hasTouch)await dialogToggle.tap();else await dialogToggle.click()
 await expect(dialogToggle).toHaveAttribute('aria-expanded','true')
 await expect(dialog.getByTestId('county-party-panel-0')).toContainText('測試當選甲')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})


async function loadDirectoryFixture(page:import('@playwright/test').Page){
 const snapshot=JSON.parse(readFileSync(new URL('../public/data/cec.json',import.meta.url),'utf8'))
 await page.route('**/data/cec.json',route=>route.fulfill({json:snapshot}))
 await page.goto('/#/people')
 await page.locator('#monitor').getByRole('button',{name:'立即更新',exact:true}).click()
 await expect(page.getByTestId('live-status')).toHaveAttribute('data-refresh-state',/^status\.(updated|checked)$/)
}

test('directory supports official status filtering and a responsive view preference',async({page,hasTouch})=>{
 await loadDirectoryFixture(page)
 const filter=page.getByRole('group',{name:'當選狀態'})
 await filter.getByRole('button',{name:'當選',exact:true}).click()
 await expect(filter.getByRole('button',{name:'當選',exact:true})).toHaveAttribute('aria-pressed','true')
 const table=page.getByTestId('directory-table')
 const list=page.getByTestId('directory-list')
 const view=page.getByRole('combobox',{name:'名錄檢視'})
 await view.click()
 await page.getByRole('option',{name:'清單',exact:true}).click()
 await expect(list).toBeVisible()
 await expect(table).toHaveCount(0)
 await view.click()
 await page.getByRole('option',{name:'表格',exact:true}).click()
 await expect(table).toBeVisible()
 await expect(list).toHaveCount(0)
 await filter.getByRole('button',{name:'全部',exact:true}).click()
 await expect(filter.getByRole('button',{name:'全部',exact:true})).toHaveAttribute('aria-pressed','true')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})

test('directory can jump directly to any valid page and resets on search',async({page,hasTouch})=>{
 await loadDirectoryFixture(page)
 const field=page.getByLabel('頁碼',{exact:true})
 const status=page.getByTestId('directory-page-status')
 const jump=page.getByRole('button',{name:'跳頁',exact:true})
 const previous=page.getByRole('button',{name:'上一頁',exact:true})
 const next=page.getByRole('button',{name:'下一頁',exact:true})
 const rows=page.locator('[data-testid="directory-list"] > li, [data-testid="directory-table"] tbody tr')
 const activate=async(control:typeof jump)=>{if(hasTouch)await control.tap();else await control.click()}
 await expect(status).toHaveText(/^第 1 \/ \d+ 頁$/)
 const total=Number((await status.innerText()).match(/\/ (\d+) 頁/)?.[1])
 expect(total).toBeGreaterThan(2)
 await expect(rows).toHaveCount(100)
 const first=(await rows.first().textContent())!
 await field.fill('2');await field.press('Enter')
 await expect(status).toHaveText('第 2 / '+total+' 頁')
 await expect(rows.first()).not.toHaveText(first)
 await field.fill(String(total));await activate(jump)
 await expect(status).toHaveText('第 '+total+' / '+total+' 頁')
 await expect(next).toBeDisabled()
 expect(await rows.count()).toBeGreaterThan(0)
 expect(await rows.count()).toBeLessThanOrEqual(100)
 for(const invalid of ['','0','-1','1.5','2.0','1e0','+2','abc',String(total+1)]){
  await field.fill(invalid)
  await expect(jump).toBeDisabled()
  await field.press('Enter')
  await expect(status).toHaveText('第 '+total+' / '+total+' 頁')
 }
 await activate(previous)
 await expect(field).toHaveValue(String(total-1))
 await activate(next)
 await expect(field).toHaveValue(String(total))
 await field.fill('1');await activate(jump)
 await expect(previous).toBeDisabled()
 await expect(rows.first()).toHaveText(first)
 await field.fill('2');await activate(jump)
 await expect(status).toHaveText('第 2 / '+total+' 頁')
 const search=page.getByRole('textbox',{name:'姓名或選區搜尋'})
 await search.fill('不存在的姓名ABC')
 await expect(field).toHaveCount(0)
 await search.fill('')
 await expect(status).toHaveText('第 1 / '+total+' 頁')
 await expect(field).toHaveValue('1')
 await field.fill('2');await activate(jump)
 await activate(page.getByRole('group',{name:'當選狀態'}).getByRole('button',{name:'當選',exact:true}))
 await expect(field).toHaveValue('1')
 for(const control of [field,jump,previous,next]){
  const box=(await control.boundingBox())!
  expect(box.height).toBeGreaterThanOrEqual(44)
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x+box.width).toBeLessThanOrEqual(page.viewportSize()!.width+1)
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})

test('advanced refresh options open with native activation and remain keyboard accessible',async({page,hasTouch})=>{
 await page.goto('/#/overview')
 const toggle=page.getByTestId('monitor-advanced-toggle')
 const input=page.locator('#custom')
 await expect(toggle).toHaveAttribute('aria-expanded','false')
 await expect(input).toHaveCount(0)
 if(hasTouch)await toggle.tap();else await toggle.press('Enter')
 await expect(input).toBeVisible()
 await expect(toggle).toHaveAttribute('aria-expanded','true')
 await input.fill('60')
 await expect(page.getByRole('button',{name:'套用',exact:true})).toBeEnabled()
 if(hasTouch)await toggle.tap();else await toggle.press('Space')
 await expect(input).toHaveCount(0)
 await expect(toggle).toHaveAttribute('aria-expanded','false')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})

test('directory unavailable source has a retry action instead of an irrelevant clear filter',async({page,hasTouch})=>{
 await page.route('**/data/cec.json',route=>route.fulfill({status:503,body:'unavailable'}))
 await page.goto('/#/people')
 const empty=page.getByTestId('directory-empty')
 await expect(empty).toContainText('尚未取得候選人資料')
 const retry=empty.getByRole('button',{name:'重新載入',exact:true})
 const request=page.waitForRequest('**/data/cec.json')
 if(hasTouch)await retry.tap();else await retry.press('Enter')
 await request
 await expect(empty).toContainText('尚未取得候選人資料')
})
test('chart preference is persistent and legend remains operable without a donut',async({page})=>{
 await page.goto('/#/overview')
 const settings=page.getByRole('button',{name:'顯示設定',exact:true})
 await settings.click()
 const picker=page.getByRole('combobox',{name:'席次圖表檢視'})
 await picker.click()
 await page.getByRole('option',{name:'僅明細',exact:true}).click()
 await page.keyboard.press('Escape')
 const national=page.getByTestId('overview-national')
 await expect(national.getByTestId('chart-selection')).toHaveCount(0)
 const legend=national.getByTestId('overview-series-0')
 await expect(legend).toBeVisible()
 await legend.press('Enter')
 await expect(legend).toHaveAttribute('aria-pressed','true')
 await page.reload()
 await expect(page.getByTestId('overview-national').getByTestId('chart-selection')).toHaveCount(0)
})
test('advanced disclosure remains stable during rapid activation with motion on and off',async({page,hasTouch})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.goto('/#/overview')
 const toggle=page.getByTestId('monitor-advanced-toggle')
 const activate=async()=>{if(hasTouch)await toggle.tap();else await toggle.press('Enter')}
 for(const enabled of [true,false]){
  if(!enabled){
   await page.getByRole('button',{name:'顯示設定',exact:true}).click()
   await page.getByRole('switch',{name:'數據動畫',exact:true}).click()
   await page.keyboard.press('Escape')
  }
  for(let i=0;i<3;i++){await activate();await activate()}
  await expect(toggle).toHaveAttribute('aria-expanded','false')
  await expect(page.locator('#monitor-advanced')).toHaveCount(0)
  await activate()
  await expect(page.locator('#custom')).toBeVisible()
  await activate()
  await expect(toggle).toHaveAttribute('aria-expanded','false')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
 }
})

test('column scale follows the vertical plot and remains readable on every viewport',async({page})=>{
 await page.goto('/#/council')
 const plot=page.getByTestId('seat-columns-plot')
 await plot.scrollIntoViewIfNeeded()
 const ticks=plot.getByTestId('column-scale').locator('span')
 await expect(ticks).toHaveCount(5)
 const boxes=await ticks.evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right}}))
 for(let i=1;i<boxes.length;i++)expect(boxes[i].top).toBeGreaterThan(boxes[i-1].top)
 await expect(ticks.last()).toHaveText('0')
 expect(await plot.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true)
})

test('loaded UI keeps chart controls usable, search focus stable and collapsed controls inaccessible',async({page,hasTouch})=>{
 await page.goto('/#/council')
 await page.getByTestId('map').locator('path.county').first().waitFor()
 const plot=page.getByTestId('seat-columns-plot')
 await plot.scrollIntoViewIfNeeded()
 for(const control of await plot.getByTestId('seat-column').all()){
  const b=(await control.boundingBox())!
  expect(b.width).toBeGreaterThanOrEqual(44)
  expect(b.height).toBeGreaterThanOrEqual(44)
 }
 const nav=page.getByTestId('tab-bar')
 const activate=async(control:import('@playwright/test').Locator)=>{if(hasTouch)await control.tap();else await control.click()}
 await activate(nav.getByRole('link',{name:'名錄',exact:true}))
 await activate(page.locator('#monitor').getByRole('button',{name:'立即更新',exact:true}))
 await expect(page.getByTestId('live-status')).toHaveAttribute('data-refresh-state',/^status\.(updated|checked)$/)
 const search=page.getByRole('textbox',{name:'姓名或選區搜尋'})
 await search.fill('不存在的姓名ABC')
 await activate(page.getByRole('button',{name:'清除搜尋',exact:true}))
 await expect(search).toHaveValue('')
 await expect(search).toBeFocused()
 await expect(page.locator('[data-testid="directory-list"] > li, [data-testid="directory-table"] tbody tr')).toHaveCount(100)
 const toggle=page.getByTestId('monitor-advanced-toggle')
 const region=page.locator('#monitor-advanced-region')
 await expect(region).toHaveAttribute('inert','')
 await activate(toggle)
 await expect(region).not.toHaveAttribute('inert','')
 await expect(page.locator('#custom')).toBeVisible()
 await activate(toggle)
 await expect(region).toHaveAttribute('inert','')
 await expect(page.locator('#custom')).toHaveCount(0)
 for(const [name,path] of [['總覽','overview'],['議員','council'],['縣市長','mayor'],['名錄','people'],['來源','sources']]){
  await activate(nav.getByRole('link',{name,exact:true}))
  await expect(page).toHaveURL(new RegExp('#/'+path+'(?:[?]|$)'))
  if(path==='overview')await expect(page.getByTestId('overview-national')).toBeVisible()
  if(path==='council')await expect(page.getByTestId('seat-columns')).toBeVisible()
  if(path==='mayor')await expect(page.getByTestId('race')).toHaveCount(22)
  if(['overview','council','mayor'].includes(path))await expect(page.getByTestId('map').locator('path.county')).toHaveCount(22)
  if(path==='people')await expect(page.locator('[data-testid="directory-list"] > li, [data-testid="directory-table"] tbody tr')).toHaveCount(100)
  if(path==='sources')await expect(page.getByTestId('sources-article')).toBeVisible()
  await expect(page.getByRole('heading',{level:1})).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name).toBe(true)
  await page.screenshot({path:test.info().outputPath('loaded-'+name+'.png'),animations:'disabled',fullPage:true})
 }
})


test('donut arc hover, native tap and keyboard focus never draw a rectangular outline',async({page,hasTouch})=>{
 for(const route of ['overview','council']){
  await page.goto('/#/'+route)
  const segment=page.locator('.donut-segment[tabindex="0"]').first()
  const svg=segment.locator('xpath=ancestor::*[local-name()="svg"][1]')
  await expect(segment).toBeAttached()
  for(const empty of await svg.locator('.donut-segment[aria-hidden="true"]').all())await expect(empty).toHaveCSS('pointer-events','none')
  await svg.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}))
  // The SVG bounding box includes the empty centre: target the middle of the actual painted arc.
  const point=await segment.evaluate(e=>{
   const circle=e as SVGCircleElement
   const share=Number(circle.getAttribute('stroke-dasharray')!.split(' ')[0])
   const offset=-Number(circle.getAttribute('stroke-dashoffset'))
   const angle=(offset+share/2)*Math.PI/50
   const p=new DOMPoint(110+86*Math.cos(angle),110+86*Math.sin(angle)).matrixTransform(circle.getScreenCTM()!)
   return {x:p.x,y:p.y}
  })
  if(!hasTouch){
   await page.mouse.move(point.x,point.y)
   await expect(segment).toHaveClass(/emphasized/)
   await expect(segment).toHaveCSS('outline-style','none')
   await page.mouse.click(point.x,point.y)
  }else await page.touchscreen.tap(point.x,point.y)
  await expect(segment).toHaveAttribute('aria-pressed','true')
  await expect(segment).toHaveCSS('outline-style','none')
  await expect(segment).toHaveClass(/emphasized/)
  await segment.focus()
  await segment.press('Space')
  await expect(segment).toHaveAttribute('aria-pressed','false')
  await segment.press('Enter')
  await expect(segment).toHaveAttribute('aria-pressed','true')
  await expect(segment).toHaveCSS('outline-style','none')
  await expect(segment).toHaveCSS('stroke-width','29px')
 }
})

test('first actual tap switches lens without scrolling the page',async({page,hasTouch})=>{
 await page.goto('/#/overview?lens=all')
 const tabs=page.getByTestId('lens').filter({visible:true})
 await expect(tabs).toHaveCount(1)
 const mayor=page.getByTestId('overview-mayor-progress'),council=page.getByTestId('overview-council-progress')
 await expect(mayor).toBeVisible()
 await expect(council).toBeVisible()
 const original=(await tabs.boundingBox())!
 for(const [value,label] of [['council','議員'],['mayor','縣市長'],['all','全部']] as const){
  const button=tabs.getByRole('button',{name:label,exact:true})
  await button.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}))
  const beforeScroll=await page.evaluate(()=>scrollY)
  if(hasTouch)await button.tap();else await button.click()
  await expect(button).toHaveAttribute('aria-pressed','true')
  await expect(tabs.getByRole('button',{pressed:true})).toHaveCount(1)
  await expect(tabs.getByTestId('toggle-group-indicator')).toHaveCSS('background-color','rgb(230, 174, 131)')
  await expect(tabs.locator('.atlas-toggle-check')).toHaveCount(0)
  await expect(button).toHaveText(label)
  for(const inactive of await tabs.getByRole('button',{pressed:false}).all()){
   await expect(inactive).not.toHaveCSS('background-color','rgb(230, 174, 131)')
  }
  await expect(page).toHaveURL(new RegExp('lens='+value+'$'))
  if(value==='council')await expect(mayor).toBeHidden();else await expect(mayor).toBeVisible()
  if(value==='mayor')await expect(council).toBeHidden();else await expect(council).toBeVisible()
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(beforeScroll)
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  expect(await page.evaluate(()=>scrollY)).toBe(beforeScroll)
  const box=(await tabs.boundingBox())!
  expect(Math.abs(box.width-original.width)).toBeLessThanOrEqual(1)
  expect(Math.abs(box.height-original.height)).toBeLessThanOrEqual(1)
  for(const item of await tabs.getByRole('button').all()){
   expect((await item.boundingBox())!.height).toBeGreaterThanOrEqual(44)
   expect(await item.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true)
  }
  if(!hasTouch)await expect(button).toBeFocused()
 }
})

test('first actual tap after choosing a county changes data without scrolling to its heading',async({page,hasTouch})=>{
 await page.goto('/#/overview?lens=all')
 const county=page.getByTestId('map').getByRole('button',{name:/^臺中市/})
 await county.focus()
 await county.press('Enter')
 const dialog=page.getByRole('dialog',{name:/^臺中市/})
 await expect(dialog).toBeVisible()
 await page.keyboard.press('Escape')
 await expect(dialog).toBeHidden()
 const tabs=page.getByTestId('lens').filter({visible:true})
 const button=tabs.getByRole('button',{name:'議員',exact:true})
 await button.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}))
  const beforeScroll=await page.evaluate(()=>scrollY)
 if(hasTouch)await button.tap();else await button.click()
 await expect(button).toHaveAttribute('aria-pressed','true')
 const detail=page.locator('[data-county-detail]'),heading=detail.locator('[data-inspector-heading]')
 await expect(heading).toHaveText('臺中市')
 await expect(detail.getByTestId('section-council')).toBeVisible()
 await expect(detail.getByTestId('section-mayor')).toHaveCount(0)
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(beforeScroll)
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  expect(await page.evaluate(()=>scrollY)).toBe(beforeScroll)
 if(!hasTouch)await expect(button).toBeFocused()
})

for(const viewport of [{width:320,height:740},{width:740,height:360}])for(const locale of ['zh-TW','en'])test('English UI and Chinese readable map anchors and labels '+viewport.width+' '+locale,async({page,hasTouch},info)=>{
 test.setTimeout(90_000)
 await page.setViewportSize(viewport)
  await page.goto('/#/overview')
  await page.evaluate(value=>localStorage.setItem('election-ui-locale',value),locale)
  for(const route of ['overview','mayor','council']){
   await page.goto('/?map-readable='+locale+'-'+route+'#/'+route)
   await expect(page.locator('html')).toHaveAttribute('lang',locale)
   const map=page.getByTestId('map')
   await expect(map.locator('path.county')).toHaveCount(22)
   // Force the same readable layout in short landscape, independent of pointer type.
   await expect(map).toHaveAttribute('data-map-layout','readable')
   await expect(map).toHaveAttribute('data-label-mode','full')
   const labels=await map.locator('.map-label text:visible').evaluateAll(nodes=>nodes.map(n=>{
    const e=n as SVGTextElement,m=e.getScreenCTM()!,r=e.getBoundingClientRect()
    return {name:e.textContent,font:parseFloat(getComputedStyle(e).fontSize)*Math.hypot(m.a,m.b),x:r.x,y:r.y,w:r.width,h:r.height}
   }))
   expect(labels).toHaveLength(22)
   const aligned=await map.locator('.map-label[data-map-county]').evaluateAll(groups=>groups.every(group=>{
    const path=(group as SVGElement).ownerSVGElement?.querySelector('path[data-county-path="'+group.getAttribute('data-map-county')+'"]') as SVGGeometryElement|null
    const point=group.querySelector('circle') as SVGCircleElement|null
    const label=group.querySelector('text') as SVGTextElement|null
    if(!path||!label)return false
    const anchor=point?new DOMPoint(point.cx.baseVal.value,point.cy.baseVal.value):new DOMPoint(label.x.baseVal.getItem(0).value,label.y.baseVal.getItem(0).value)
    const p=anchor.matrixTransform(label.getScreenCTM()!).matrixTransform(path.getScreenCTM()!.inverse())
    return path.isPointInFill(p)
   }))
   expect(aligned).toBe(true)
   const bounds=(await map.boundingBox())!
   await expect(map.locator('..')).not.toContainText(/25°N|120°E|122°E|22°N/)
   expect(bounds.height).toBeGreaterThan(0)
   for(const l of labels){
    expect(l.font,l.name??'').toBeGreaterThanOrEqual(11.5)
    expect(l.x,l.name??'').toBeGreaterThanOrEqual(bounds.x-1)
    expect(l.x+l.w,l.name??'').toBeLessThanOrEqual(bounds.x+bounds.width+1)
   }
   for(let i=0;i<labels.length;i++)for(let j=0;j<i;j++){
    const a=labels[i],b=labels[j]
    expect(a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y,a.name+' / '+b.name).toBe(false)
   }
   // Check long English labels in their selected weight as well, including the text halo.
   if(locale==='en'){
    const long=map.locator('[data-county-label="7"]')
    const group=long.locator('..')
    await group.evaluate(el=>el.classList.add('map-label-active'))
    const b=await long.evaluate(el=>el.getBoundingClientRect().toJSON()),m=(await map.boundingBox())!
    expect(b.x).toBeGreaterThanOrEqual(m.x+1)
    expect(b.x+b.width).toBeLessThanOrEqual(m.x+m.width-1)
    await group.evaluate(el=>el.classList.remove('map-label-active'))
   }
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
   const picker=page.getByTestId('map-county-picker').getByRole('combobox')
   if(hasTouch)await picker.tap();else await picker.click()
   const input=page.getByPlaceholder(locale==='en'?'Search options':'搜尋選項')
   await input.fill(locale==='en'?'Taichung':'臺中')
   const option=page.getByRole('option',{name:locale==='en'?'Taichung City':'臺中市',exact:true})
   if(hasTouch)await option.tap();else await option.click()
   const sheet=page.getByTestId('county-sheet')
   await expect(sheet).toBeVisible()
   await expect(sheet).toContainText(locale==='en'?'Taichung City':'臺中市')
   const close=sheet.getByRole('button',{name:locale==='en'?'Close county details':'關閉縣市資訊'})
   if(hasTouch)await close.tap();else await close.click()
   await expect(sheet).toBeHidden()
   const label=map.locator('[data-county-label="3"]')
   const mapScroll=await page.evaluate(()=>scrollY)
   if(hasTouch){
    // WebKit's automation box for SVG text can start at the SVG origin.
    const target=label.locator('..').locator('.map-label-target')
    const point=await target.evaluate(el=>{
     const r=el.getBoundingClientRect()
     return {x:r.left+r.width/2,y:r.top+3}
    })
    await page.touchscreen.tap(point.x,point.y)
   }else await label.click()
   await expect(sheet).toBeVisible()
   await expect(sheet).toContainText(locale==='en'?'Taichung City':'臺中市')
   if(hasTouch)await close.tap();else await close.click()
   await expect(sheet).toBeHidden()
   await expect.poll(()=>page.evaluate(()=>scrollY)).toBeCloseTo(mapScroll,0)
   await info.attach('map-'+viewport.width+'-'+locale+'-'+route+'.png',{body:await map.screenshot(),contentType:'image/png'})
  }
})

for(const viewport of [{width:320,height:740},{width:390,height:844},{width:740,height:360},{width:1280,height:720}])test('English UI and Chinese complete map fits first viewport '+viewport.width,async({page,hasTouch})=>{
 // Six cold navigations each load GeoJSON and start the geometry worker. Its
 // 15-second deadline is longer than Playwright's default 5-second assertion.
 // Allow bounded startup on a loaded CI runner without weakening map checks.
 test.setTimeout(180_000)
 await page.setViewportSize(viewport)
 for(const locale of ['zh-TW','en']){
  await page.goto('/#/overview')
  await page.evaluate(value=>localStorage.setItem('election-ui-locale',value),locale)
  for(const route of ['overview','mayor','council']){
   await page.goto('/?map-fit='+locale+'-'+route+'#/'+route)
   await expect(page.locator('html'),locale+' / '+route+' locale').toHaveAttribute('lang',locale)
   const map=page.getByTestId('map')
   await expect(map.locator('path.county'),locale+' / '+route+' geometry startup').toHaveCount(22,{timeout:20_000})
   await expect(map).toHaveAttribute('data-label-mode','full')
   await expect.poll(()=>map.evaluate(svg=>{
    const r=svg.getBoundingClientRect(),v=(svg as unknown as SVGSVGElement).viewBox.baseVal
    return Math.max(Math.abs(r.width-v.width),Math.abs(r.height-v.height))
   })).toBeLessThan(0.5)
   const visible=await map.evaluate(svg=>{
    const header=document.querySelector('header')!.getBoundingClientRect()
    const nav=document.querySelector('[data-testid="tab-bar"]')!
    const bottom=getComputedStyle(nav).position==='fixed'?nav.getBoundingClientRect().top:innerHeight
    const rects=Array.from(svg.querySelectorAll('path.county,.map-inset rect,.map-label text')).filter(e=>getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0).map(e=>e.getBoundingClientRect())
    let frame=svg.parentElement!
    while(frame.parentElement && !parseFloat(getComputedStyle(frame).borderLeftWidth))frame=frame.parentElement
    const bounds=frame.getBoundingClientRect()
    const land=Array.from(svg.querySelectorAll('path.county:not([data-county-path="16"]):not([data-county-path="20"]):not([data-county-path="21"])'),p=>p.getBoundingClientRect())
    const margins=[Math.min(...land.map(r=>r.left))-bounds.left,bounds.right-Math.max(...land.map(r=>r.right)),Math.min(...land.map(r=>r.top))-bounds.top,bounds.bottom-Math.max(...land.map(r=>r.bottom))]
    return {margins,frameBottom:bounds.bottom,top:Math.min(...rects.map(r=>r.top)),bottom:Math.max(...rects.map(r=>r.bottom)),left:Math.min(...rects.map(r=>r.left)),right:Math.max(...rects.map(r=>r.right)),header:header.bottom,limit:bottom,scroll:scrollY,width:innerWidth}
   })
   expect(visible.scroll).toBeLessThanOrEqual(1)
   expect(visible.top).toBeGreaterThanOrEqual(visible.header-1)
   expect(visible.bottom).toBeLessThanOrEqual(visible.limit+1)
   expect(visible.left).toBeGreaterThanOrEqual(-1)
   expect(visible.right).toBeLessThanOrEqual(visible.width+1)
   const [left,right,top,bottom]=visible.margins
   expect(Math.abs(left-right),'horizontal centering').toBeLessThan(2)
   expect(Math.abs(top-bottom),'vertical centering').toBeLessThan(2)
   expect(Math.min(...visible.margins),'contained land').toBeGreaterThanOrEqual(3)
   // Mainland is centred; the relocated islands reserve space when needed.
   await expect(map.locator('.map-inset rect')).toHaveCount(3)
   expect(Math.min(...visible.margins),'mainland still uses available space').toBeLessThanOrEqual(visible.width*.35)
   expect(Math.abs(visible.limit-visible.frameBottom),'frame reaches the end of the usable viewport').toBeLessThanOrEqual(12)
    const fonts=await map.locator('.map-label text:visible').evaluateAll(nodes=>nodes.map(n=>parseFloat(getComputedStyle(n).fontSize)*Math.hypot((n as SVGTextElement).getScreenCTM()!.a,(n as SVGTextElement).getScreenCTM()!.b)))
    expect(fonts).toHaveLength(22)
    expect(Math.min(...fonts)).toBeGreaterThanOrEqual(11.5)
  }
 }
})

test('desktop county names are printed on their own map regions by default',async({page})=>{
 await page.setViewportSize({width:1700,height:860})
 await page.goto('/#/overview')
 await page.evaluate(()=>localStorage.setItem('election-ui-locale','zh-TW'))
 await page.reload()
 const map=page.getByTestId('map')
 await expect(map.locator('.map-label text')).toHaveCount(22)
 await expect(map).toHaveAttribute('data-label-mode','full')
 await expect(map.locator('.map-inset rect')).toHaveCount(3)
 await expect.poll(async()=>map.locator('.map-label').evaluateAll(groups=>groups.filter(g=>!g.querySelector('polyline')).length)).toBeGreaterThanOrEqual(12)
 const inside=await map.locator('.map-label').evaluateAll(groups=>groups.filter(g=>!g.querySelector('polyline')).every(g=>{
   const text=g.querySelector('text') as SVGTextElement
   const path=(g as SVGElement).ownerSVGElement?.querySelector('path[data-county-path="'+g.getAttribute('data-map-county')+'"]') as SVGGeometryElement|null
   if(!path)return false
   return path.isPointInFill(new DOMPoint(text.x.baseVal.getItem(0).value,text.y.baseVal.getItem(0).value).matrixTransform(text.getScreenCTM()!).matrixTransform(path.getScreenCTM()!.inverse()))
 }))
 expect(inside).toBe(true)
})

test('portrait county targets open all 22 sheets consecutively from the same viewport',async({page,hasTouch})=>{
 test.skip(!hasTouch,'Touch interaction')
 test.setTimeout(90_000)
 await page.setViewportSize({width:390,height:844})
 await page.goto('/#/overview')
 const map=page.getByTestId('map'),sheet=page.getByTestId('county-sheet')
 const targets=map.locator('.map-label-target')
 await expect(targets).toHaveCount(22)
 for(const target of await targets.all()){
  const point=await target.evaluate(el=>{
   const r=el.getBoundingClientRect()
   return {x:r.x+r.width/2,y:r.top+3,width:r.width,height:r.height,county:el.parentElement!.getAttribute('data-map-county')}
  })
  expect(Math.min(point.width,point.height)).toBeGreaterThanOrEqual(43.99)
  await page.touchscreen.tap(point.x,point.y)
  await expect(sheet).toBeVisible()
  await expect(map.locator('[data-county-path="'+point.county+'"]')).toHaveAttribute('aria-pressed','true')
  await sheet.getByRole('button',{name:'關閉縣市資訊'}).tap()
  await expect(sheet).toBeHidden()
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0)
 }
})

test('English UI and Chinese map uses the real frame on cold load, scroll and rotation',async({page})=>{
 test.setTimeout(60_000)
 await page.setViewportSize({width:390,height:844})
 await page.goto('/#/overview')
 for(const locale of ['zh-TW','en']){
  await page.evaluate(value=>localStorage.setItem('election-ui-locale',value),locale)
  await page.reload()
  const map=page.getByTestId('map'),stage=page.getByTestId('map-stage')
  await expect(map.locator('path.county')).toHaveCount(22)
  await expect(map).toHaveAttribute('data-label-mode','full')
  await expect(stage.getByTestId('map-county-picker')).toBeVisible()
  const sample=()=>map.evaluate(svg=>{
   const rect=svg.getBoundingClientRect(),view=(svg as unknown as SVGSVGElement).viewBox.baseVal
   const paths=Array.from(svg.querySelectorAll('path.county:not([data-county-path="16"]):not([data-county-path="20"]):not([data-county-path="21"])'),p=>p.getBoundingClientRect())
   const labels=Array.from(svg.querySelectorAll('.map-label text'),node=>{
    const el=node as SVGTextElement,r=el.getBoundingClientRect()
    return [r.x-rect.x,r.y-rect.y,r.width,r.height]
   })
   return {width:rect.width,height:rect.height,viewWidth:view.width,viewHeight:view.height,
    centerX:(Math.min(...paths.map(r=>r.left))+Math.max(...paths.map(r=>r.right)))/2-rect.left,
    centerY:(Math.min(...paths.map(r=>r.top))+Math.max(...paths.map(r=>r.bottom)))/2-rect.top,labels}
  })
  const assertFit=async()=>{
   await expect.poll(async()=>{
    const g=await sample()
    return Math.max(Math.abs(g.width-g.viewWidth),Math.abs(g.height-g.viewHeight),Math.abs(g.centerX-g.width/2),Math.abs(g.centerY-g.height/2))
   }).toBeLessThan(1)
   const g=await sample()
   expect(g.labels).toHaveLength(22)
   for(const [x,y,w,h] of g.labels){
    expect(x).toBeGreaterThanOrEqual(-1)
    expect(y).toBeGreaterThanOrEqual(-1)
    expect(x+w).toBeLessThanOrEqual(g.width+1)
    expect(y+h).toBeLessThanOrEqual(g.height+1)
   }
  }
  await assertFit()
  expect(await page.evaluate(()=>scrollY)).toBe(0)
  const before=await sample()
  await page.evaluate(()=>window.scrollTo(0,80))
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(0)
  await page.evaluate(()=>window.scrollTo(0,0))
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0)
  await assertFit()
  const after=await sample()
  for(let i=0;i<22;i++)for(let j=0;j<4;j++)expect(Math.abs(after.labels[i][j]-before.labels[i][j])).toBeLessThan(1)
  await page.setViewportSize({width:844,height:390})
  await assertFit()
  await page.setViewportSize({width:390,height:844})
  await assertFit()
 }
})


test('English UI and Chinese island inset blank areas activate their own county',async({page,hasTouch})=>{
 await page.setViewportSize({width:hasTouch?390:1280,height:hasTouch?844:800})
 for(const route of ['overview','mayor','council']){
  await page.goto('/?island-insets='+route+'#/'+route)
  const map=page.getByTestId('map')
  await expect(map.locator('.map-inset rect')).toHaveCount(3)
  for(const id of [16,20,21]){
   const target=map.locator('[data-map-county="'+id+'"] .map-inset-target')
   // A point in the empty corner, not on the tiny island path or its label.
   const position={x:4,y:4}
   const path=map.locator('[data-county-path="'+id+'"]')
   if(hasTouch)await target.tap({position})
   else{
    await target.hover({position})
    await expect(page.getByTestId('county-card')).toBeVisible()
    await expect(map.locator('[data-inset-county="'+id+'"]')).toHaveClass(/map-inset-active/)
    await target.click({position})
   }
   await expect(path).toHaveAttribute('aria-pressed','true')
   const panel=hasTouch?page.getByTestId('county-sheet'):page.getByRole('dialog').filter({has:page.getByRole('button',{name:'關閉縣市資訊'})})
   await expect(panel).toBeVisible()
   await page.keyboard.press('Escape')
   await expect(panel).toBeHidden()
  }
 }
})


test('English UI and Chinese county search opens responsive details and restores search focus',async({page,hasTouch})=>{
 test.setTimeout(90000)
 await page.setViewportSize(hasTouch?{width:390,height:844}:{width:1440,height:900})
 for(const locale of ['zh-TW','en']){
  await page.addInitScript(value=>localStorage.setItem('election-ui-locale',value),locale)
  for(const route of ['overview','mayor','council']){
   await page.goto('/?picker='+locale+'-'+route+'#/'+route)
   const map=page.getByTestId('map'),picker=page.getByTestId('map-county-picker').getByRole('combobox')
   await expect(map.locator('path.county')).toHaveCount(22)
   for(const [id,zh,en] of [[15,'花蓮縣','Hualien County'],[20,'金門縣','Kinmen County']] as const){
    const name=locale==='en'?en:zh
    const before=await page.evaluate(()=>scrollY)
    if(hasTouch)await picker.tap();else await picker.click()
    await page.getByPlaceholder(locale==='en'?'Search options':'搜尋選項').fill(name)
    const option=page.getByRole('option',{name,exact:true})
    if(hasTouch)await option.tap();else await option.click()
    const panel=hasTouch?page.getByTestId('county-sheet'):page.getByTestId('county-card')
    await expect(panel).toHaveAttribute('role','dialog')
    await expect(panel).toContainText(name)
    await expect(map.locator('[data-county-path="'+id+'"]')).toHaveAttribute('aria-pressed','true')
    if(!hasTouch){
     await expect(page.getByTestId('county-sheet')).toHaveCount(0)
     await expect(panel).toBeInViewport()
     await expect(panel).toBeFocused()
     expect(await page.evaluate(()=>scrollY)).toBe(before)
    }
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(picker).toBeFocused()
   }
  }
 }
})


test('English UI and Chinese shared selection indicator slides and obeys settings',async({page,hasTouch})=>{
 test.setTimeout(90000)
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.goto('/#/overview?lens=all')
 const map=page.getByTestId('map')
 await expect(map.locator('path.county')).toHaveCount(22)
 const group=page.getByTestId('lens').filter({visible:true})
 const indicator=group.getByTestId('toggle-group-indicator')
 const getState=()=>group.evaluate(root=>{
  const pill=root.querySelector<HTMLElement>('[data-slot="toggle-group-indicator"]')!
  const current=root.querySelector<HTMLElement>('[data-slot="toggle-group-item"][data-state="on"]')!
  const r=pill.getBoundingClientRect(),b=current.getBoundingClientRect()
  return {distance:Math.max(Math.abs(r.x-b.x),Math.abs(r.y-b.y),Math.abs(r.width-b.width),Math.abs(r.height-b.height)),duration:getComputedStyle(pill).transitionDuration,animations:pill.getAnimations().length}
 })
 const switchMotion=async(on:boolean)=>{
  const settings=page.getByRole('button',{name:'顯示設定',exact:true})
  await settings.click()
  const toggle=page.getByRole('switch',{name:'數據動畫',exact:true})
  if((await toggle.getAttribute('aria-checked'))!==String(on))await toggle.click()
  await expect(toggle).toHaveAttribute('aria-checked',String(on))
  await page.keyboard.press('Escape')
  await expect(toggle).toBeHidden()
 }
 const activate=async(value:string)=>{
  const button=group.locator('[data-slot="toggle-group-item"][value="'+value+'"]')
  if(hasTouch)await button.tap();else await button.click()
  await expect(button).toHaveAttribute('aria-pressed','true')
 }
 await switchMotion(true)
 await expect(indicator).toBeVisible()
 await expect.poll(async()=>(await getState()).distance).toBeLessThanOrEqual(1)
 await activate('council')
 await expect.poll(async()=>(await getState()).duration).not.toBe('0s')
 await expect.poll(async()=>(await getState()).distance).toBeLessThanOrEqual(1)
 await switchMotion(false)
 await activate('mayor')
 await expect.poll(async()=>(await getState()).duration).toBe('0s')
 expect((await getState()).distance).toBeLessThanOrEqual(1)
 expect((await getState()).animations).toBe(0)
 await switchMotion(true)
 await page.emulateMedia({reducedMotion:'reduce'})
 await activate('all')
 expect((await getState()).duration).toBe('0s')
 expect((await getState()).distance).toBeLessThanOrEqual(1)
 for(const [route,groupSelector] of [['council','[data-testid="map-filters"]'],['people','[data-slot="toggle-group"]']] as const){
  await page.goto('/#/'+route)
  const filters=page.locator(groupSelector).first()
  await expect(filters.getByTestId('toggle-group-indicator')).toBeVisible()
  const options=filters.locator('[data-slot="toggle-group-item"]')
  const option=options.nth(1)
  if(hasTouch)await option.tap();else await option.click()
  await expect(option).toHaveAttribute('aria-pressed','true')
  await expect(filters.getByTestId('toggle-group-indicator')).toBeVisible()
 }
})


test('English UI and Chinese map dashboard shares the same map column across routes',async({page})=>{
 await page.setViewportSize({width:1440,height:900})
 const widths:number[]=[],heights:number[]=[]
 for(const route of ['overview','mayor','council']){
  await page.goto('/#/'+route)
  const map=page.getByTestId('map')
  await expect(map.locator('path.county')).toHaveCount(22)
  await expect(map).toBeVisible()
  await expect.poll(async()=>{const b=await map.boundingBox();return b!==null&&b.width>650&&b.height>500}).toBe(true)
  const rect=(await map.boundingBox())!
  widths.push(rect.width);heights.push(rect.height)
  expect(rect.height).toBeGreaterThan(500)
  expect(rect.width).toBeGreaterThan(650)
 }
 expect(Math.max(...widths)-Math.min(...widths)).toBeLessThanOrEqual(2)
 expect(Math.max(...heights)-Math.min(...heights)).toBeLessThanOrEqual(80)
})

test('English UI and Chinese county details bottom fade reflects actual remaining content',async({page,hasTouch})=>{
 await page.setViewportSize(hasTouch?{width:390,height:844}:{width:1440,height:900})
 await page.goto('/#/overview?lens=all')
 const map=page.getByTestId('map')
 await expect(map.locator('path.county')).toHaveCount(22)
 const picker=page.getByTestId('map-county-picker').getByRole('combobox')
 if(hasTouch)await picker.tap();else await picker.click()
 await page.getByPlaceholder('搜尋選項').fill('臺北')
 const option=page.getByRole('option',{name:'臺北市',exact:true})
 if(hasTouch)await option.tap();else await option.click()
 const panel=hasTouch?page.getByTestId('county-sheet'):page.getByTestId('county-card')
 const scroll=panel.locator('.atlas-county-scroll'),edge=panel.getByTestId('scroll-region-bottom-edge')
 await expect(scroll).toBeVisible()
 const hasMore=()=>scroll.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop>1)
 await expect.poll(hasMore).toBe(true)
 await expect(edge).toBeVisible()
 await expect(edge).toHaveCSS('pointer-events','none')
 await expect(edge).toHaveAttribute('aria-hidden','true')
 // The trailing viewport padding is not hidden content. A small WebKit scroll
 // position adjustment near the end must not make the fade reappear.
 await scroll.evaluate(el=>el.scrollTop=el.scrollHeight-el.clientHeight-3)
 await expect(edge).toBeHidden()
 await scroll.evaluate(el=>el.scrollTop=el.scrollHeight)
 await expect(edge).toBeHidden()
 await scroll.evaluate(el=>el.scrollTop=0)
 await expect(edge).toBeVisible()
})


test('English UI and Chinese explicit lens selection replays charts and counters without settings replay',async({page,hasTouch})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.goto('/#/overview?lens=all')
 const tabs=page.getByTestId('lens').filter({visible:true}),summary=page.getByTestId('overview-national')
 const change=async(value:string)=>{const button=tabs.locator('button[value="'+value+'"]');if(hasTouch)await button.tap();else await button.click();await expect(button).toHaveAttribute('aria-pressed','true')}
 const marker=async()=>summary.evaluate(el=>el.setAttribute('data-previous-lens','true'))
 await marker()
 await change('council')
 await expect(summary).not.toHaveAttribute('data-previous-lens','true')
 await summary.getByTestId('donut-reveal').scrollIntoViewIfNeeded()
 await expect(summary.locator('[data-reveal-started]').first()).toBeAttached()
 await marker()
 await change('all')
 await expect(summary).not.toHaveAttribute('data-previous-lens','true')
 await summary.getByTestId('overview-mayor-progress').scrollIntoViewIfNeeded()
 const bar=summary.locator('[data-reveal]').first()
 await bar.scrollIntoViewIfNeeded()
 await expect(bar).toHaveAttribute('data-reveal-started','')
 const settings=page.getByRole('button',{name:'顯示設定',exact:true})
 await settings.click()
 const motion=page.getByRole('switch',{name:'數據動畫',exact:true})
 if(await motion.getAttribute('aria-checked')==='true')await motion.click()
 await page.keyboard.press('Escape')
 await expect(motion).toBeHidden()
 await change('mayor')
 await expect(summary.locator('[data-count-phase="running"],[data-reveal-started]')).toHaveCount(0)
 await marker()
 await settings.click()
 await motion.click()
 await page.keyboard.press('Escape')
 await expect(summary).toHaveAttribute('data-previous-lens','true')
 await expect(summary.locator('[data-count-phase="running"],[data-reveal-started]')).toHaveCount(0)
})


test('desktop candidate directory hover highlights only the current row in both views',async({page,hasTouch})=>{
 test.skip(hasTouch,'fine pointer hover')
 await page.emulateMedia({reducedMotion:'reduce'})
 // Directory data is not bundled. Use a validated official-format district with two rows.
 await page.route('**/data/cec.json',r=>r.fulfill({json:fixtureSnapshot('<b>臺中市 直轄市議員選舉 第2選舉區 候選人得票數</b>應選人數: 5 已送投票所數/總投票所數: 20/20 <table><tbody><tr><td class="electmark">◎</td><td>1</td><td>測試甲</td><td>女</td><td>1200</td><td>60.00</td><td>中國國民黨</td></tr><tr><td class="electmark">◎</td><td>2</td><td>測試乙</td><td>男</td><td>800</td><td>40.00</td><td>民主進步黨</td></tr></tbody></table>')}))
 for(const view of ['table','list']){
  await page.goto('/#/people')
  await page.evaluate(v=>localStorage.setItem('election-directory-view',v),view)
  await page.reload()
  const rows=page.getByTestId('directory-'+view).locator('.atlas-directory-row')
  await page.locator('#monitor').getByRole('button',{name:'立即更新',exact:true}).click()
  await expect(rows.first()).toBeVisible()
  const first=rows.nth(0),second=rows.nth(1)
  await expect(second).toBeVisible()
  await page.mouse.move(0,0)
  const firstNormal=await first.evaluate(el=>getComputedStyle(el).backgroundColor)
  const secondNormal=await second.evaluate(el=>getComputedStyle(el).backgroundColor)
  await first.hover()
  await expect(first).not.toHaveCSS('background-color',firstNormal)
  await expect(first).not.toHaveCSS('box-shadow','none')
  const highlighted=await first.evaluate(el=>getComputedStyle(el).backgroundColor)
  await second.hover()
  await expect(first).toHaveCSS('background-color',firstNormal)
  await expect(first).toHaveCSS('box-shadow','none')
  await expect(second).toHaveCSS('background-color',highlighted)
  await expect(second).not.toHaveCSS('background-color',secondNormal)
  await expect(second).not.toHaveCSS('box-shadow','none')
  await page.mouse.move(0,0)
  await expect(second).toHaveCSS('background-color',secondNormal)
 }
})


test('English UI and Chinese toggle labels remain centered in every selection state',async({page,hasTouch})=>{
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:900})
  await page.goto('/#/overview?lens=all')
  const group=page.getByTestId('lens').filter({visible:true})
  for(const value of ['mayor','council','all']){
   const button=group.locator('button[value="'+value+'"]')
   if(hasTouch)await button.tap();else await button.click()
   await expect(button).toHaveAttribute('aria-pressed','true')
   await expect.poll(()=>group.evaluate(root=>Math.max(...Array.from(root.querySelectorAll('[data-slot="toggle-group-item"]')).map(item=>{
    const box=item.getBoundingClientRect(),label=item.querySelector('.atlas-control-label')!.getBoundingClientRect()
    return Math.max(Math.abs(box.left+box.width/2-label.left-label.width/2),Math.abs(box.top+box.height/2-label.top-label.height/2))
   })))).toBeLessThanOrEqual(1)
  }
 }
})


test('desktop county hover preview stays below the header and inside the visible map',async({page,hasTouch})=>{
 test.skip(hasTouch,'fine pointer hover')
 test.setTimeout(90000)
 for(const viewport of [{width:1680,height:850},{width:1280,height:480}]){
  await page.setViewportSize(viewport)
  for(const route of ['overview?lens=all','mayor','council']){
   await page.goto('/#/'+route)
   const map=page.getByTestId('map'),tip=page.getByTestId('county-card')
   await expect(map.locator('path.county')).toHaveCount(22)
   for(const county of ['臺北市','苗栗縣','嘉義縣','屏東縣']){
    const path=map.getByRole('button',{name:new RegExp('^'+county)})
    await interactWithCounty(path,'hover')
    await expect(tip).toHaveAttribute('role','tooltip')
    await expect(tip).toContainText(county)
    await expect.poll(()=>tip.evaluate(el=>{
     const r=el.getBoundingClientRect(),m=document.querySelector('[data-testid="map"]')!.getBoundingClientRect(),h=document.querySelector('header')!.getBoundingClientRect()
     const nav=document.querySelector('[data-testid="tab-bar"]')!
     const bottom=getComputedStyle(nav).position==='fixed'?nav.getBoundingClientRect().top:innerHeight
     return r.top>=Math.max(h.bottom,m.top,0)+6&&r.bottom<=Math.min(bottom,m.bottom)+1&&r.left>=Math.max(m.left,0)-1&&r.right<=Math.min(innerWidth,m.right)+1
    })).toBe(true)
    await page.mouse.move(0,0)
    await expect(tip).toBeHidden()
   }
  }
 }
})


test('English UI and Chinese compact map selectors have matching readable heights on phones',async({page,hasTouch})=>{
 test.setTimeout(90000)
 for(const width of [320,390]){
  await page.setViewportSize({width,height:844})
  await page.goto('/#/overview')
  await page.evaluate(()=>localStorage.setItem('election-ui-locale','en'))
  await page.reload()
  for(const route of ['overview','mayor','council']){
   await page.goto('/#/'+route)
   const controls=page.getByTestId('map-stage').locator('.atlas-map-stage-actions [data-slot="select-trigger"]')
   await expect(controls.first()).toBeVisible()
   await expect(controls).not.toHaveCount(1)
   await expect.poll(()=>controls.evaluateAll(items=>items.map(e=>Math.round(e.getBoundingClientRect().height)))).toEqual(Array(await controls.count()).fill(44))
   for(const control of await controls.all())expect(await control.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true)
   if(route==='overview'){
    const mode=controls.filter({hasText:'Mayor party'})
    await expect(mode).toHaveAttribute('aria-description','Leading mayoral party')
    if(hasTouch)await mode.tap();else await mode.click()
    await expect(page.getByRole('option',{name:'Leading mayoral party',exact:true})).toBeVisible()
    const option=page.getByRole('option',{name:'Largest council party',exact:true})
    if(hasTouch)await option.tap();else await option.click()
    await expect(controls.filter({hasText:'Council party'})).toBeVisible()
   }
  }
 }
})


test('county scrollbars stay hidden on mobile and desktop lens changes do not activate scroll feedback',async({page,hasTouch})=>{
 await page.setViewportSize(hasTouch?{width:390,height:844}:{width:1440,height:900})
 await page.goto('/#/overview?lens=all')
 const map=page.getByTestId('map')
 await expect(map.locator('path.county')).toHaveCount(22)
 await map.locator('[data-county-path="0"]').press('Enter')
 const panel=page.getByRole('dialog'),scroll=panel.locator('.atlas-county-scroll'),tabs=panel.getByTestId('lens')
 await expect(scroll).toBeVisible()
 if(hasTouch){
  await expect(scroll).toHaveCSS('scrollbar-width','none')
  await expect(page.locator('html')).toHaveCSS('scrollbar-width','none')
 }
 await scroll.evaluate(el=>{el.setAttribute('data-scroll-instance','same');el.scrollTop=0})
 await expect(scroll).not.toHaveAttribute('data-scroll-active','')
 for(const value of ['mayor','council','all']){
  const button=tabs.locator('button[value="'+value+'"]')
  if(hasTouch)await button.tap();else await button.click()
  await expect(button).toHaveAttribute('aria-pressed','true')
  await expect(scroll).toHaveAttribute('data-scroll-instance','same')
  await expect(scroll).not.toHaveAttribute('data-scroll-active','')
 }
 await expect.poll(()=>scroll.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeGreaterThan(2)
 // Observe the short-lived feedback before triggering the native scroll so a slow CI worker cannot miss it.
 await scroll.evaluate(el=>{
  const observer=new MutationObserver(()=>{if(el.hasAttribute('data-scroll-active')){el.setAttribute('data-test-scroll-feedback','seen');observer.disconnect()}})
  observer.observe(el,{attributes:true,attributeFilter:['data-scroll-active']})
  setTimeout(()=>observer.disconnect(),3000)
  el.scrollTop=40
 })
 await expect.poll(()=>scroll.evaluate(el=>el.scrollTop)).toBeGreaterThan(0)
 if(hasTouch)await expect(scroll).toHaveCSS('scrollbar-width','none')
 else {await expect(scroll).toHaveAttribute('data-test-scroll-feedback','seen');await expect(scroll).not.toHaveAttribute('data-scroll-active','',{timeout:2000})}
})

test('loaded UI keeps map geometry stable through delayed geography on all three map pages',async({page})=>{
 for(const routeName of ['overview','mayor','council']){
  await page.goto('about:blank')
  let release!:()=>void
  const gate=new Promise<void>(resolve=>{release=resolve})
  const pattern='**/maps/tw-counties.geojson'
  await page.route(pattern,async route=>{await gate;await route.continue()})
  try{
   await page.goto('/#/'+routeName)
   const stage=page.getByTestId('map-stage')
   const skeleton=stage.getByTestId('map-skeleton')
   await expect(skeleton).toBeVisible()
   await expect(skeleton.locator('clipPath path')).toHaveCount(22)
   await expect(stage.getByTestId('map')).toHaveCount(0)
   await expect(stage.getByText('行政區圖資尚未載入',{exact:true})).toHaveCount(0)
   await expect(stage.locator('button').filter({hasText:'匯入 GeoJSON'})).toHaveCount(0)
   await expect(stage.locator('path[role="button"]')).toHaveCount(0)
   const before=await skeleton.boundingBox()
   expect(before?.width).toBeGreaterThan(0)
   expect(before?.height).toBeGreaterThan(0)
   release()
   const map=stage.getByTestId('map')
   await expect(map.locator('path.county')).toHaveCount(22)
   await expect(skeleton).toHaveCount(0)
   await expect.poll(async()=>{
    const after=await map.boundingBox()
    return !!before&&!!after&&(['x','y','width','height'] as const).every(key=>Math.abs(before[key]-after[key])<=1)
   },{message:routeName+' keeps the same map frame'}).toBe(true)
  }finally{
   release()
   await page.unroute(pattern)
  }
 }
})

test('loaded UI switches loading appearance globally without reloading geography',async({page,hasTouch})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(()=>{localStorage.setItem('election-loading-mode','shimmer');localStorage.setItem('election-data-motion','true')})
 let release!:()=>void
 const gate=new Promise<void>(resolve=>{release=resolve})
 let calls=0
 await page.route('**/maps/tw-counties.geojson',async route=>{calls++;await gate;await route.continue()})
 try{
  await page.goto('/#/overview')
  const root=page.locator('html'),skeleton=page.getByTestId('map-skeleton'),shine=skeleton.locator('.atlas-map-shimmer')
  await expect(skeleton).toBeVisible()
  await expect(root).toHaveAttribute('data-loading-mode','shimmer')
  await expect(shine).toHaveCSS('animation-name','atlas-map-shimmer')
  const frame=page.getByTestId('map-stage').locator('.atlas-map-stage-visual')
  const before=await frame.boundingBox()
  const settings=page.getByRole('button',{name:'顯示設定',exact:true})
  const tap=async (locator:ReturnType<typeof page.locator>)=>{if(hasTouch)await locator.tap();else await locator.click()}
  await tap(settings)
  for(const [name,mode] of [['靜態骨架','static'],['關閉骨架','none']] as const){
   const chooser=page.getByRole('combobox',{name:'載入畫面樣式'})
   await tap(chooser)
   await tap(page.getByRole('option',{name,exact:true}))
   await expect(root).toHaveAttribute('data-loading-mode',mode)
   await expect(shine).toHaveCSS('animation-name','none')
   if(mode==='none')await expect(skeleton).not.toBeVisible()
   else await expect(skeleton).toBeVisible()
   expect(await page.evaluate(()=>localStorage.getItem('election-loading-mode'))).toBe(mode)
  }
  await page.keyboard.press('Escape')
  expect(await frame.boundingBox()).toEqual(before)
  expect(calls).toBe(1)
  release()
  await expect(page.getByTestId('map').locator('path.county')).toHaveCount(22)
  await expect(skeleton).toHaveCount(0)
  await expect(root).toHaveAttribute('data-data-motion','on')
 }finally{release()}
})

for(const view of ['list','table'] as const)test('loaded UI directory '+view+' uses bounded real rows only on initial missing data',async({page,hasTouch})=>{
 await page.addInitScript(value=>{localStorage.setItem('election-directory-view',value);localStorage.setItem('election-loading-mode','none')},view)
 let release!:()=>void
 const gate=new Promise<void>(resolve=>{release=resolve})
 await page.route('**/data/cec.json',async route=>{await gate;await route.continue()})
 try{
  await page.goto('/#/people')
  const retry=page.getByTestId('directory-empty').getByRole('button',{name:'重新載入',exact:true})
  await expect(retry).toBeVisible()
  if(hasTouch)await retry.tap();else await retry.click()
  const directory=page.getByTestId('directory-'+view)
  await expect(directory).toHaveAttribute('aria-busy','true')
  const rows=directory.locator('[data-loading-row]')
  await expect(rows).toHaveCount(4)
  await expect(rows.first().locator('[data-loading-part]').first()).toHaveCSS('visibility','hidden')
  await expect(page.locator('html')).toHaveAttribute('data-loading-animation','off')
  release()
  await expect(directory).toHaveAttribute('aria-busy','false')
  await expect(rows).toHaveCount(0)
  const search=page.getByRole('textbox',{name:'姓名或選區搜尋'})
  await search.fill('no-match-zzzz9999')
  await expect(page.getByTestId('directory-empty')).toBeVisible()
  await expect(page.locator('[data-loading-row]')).toHaveCount(0)
 }finally{release()}
})

// Exercise the real navigation on desktop, touch and short landscape projects.
for(const locale of ['zh-TW','en-US'] as const)test.describe('header navigation '+locale,()=>{
 test.use({locale})
 test('all route tabs keep a clear selected state without changing their hit areas',async({page,hasTouch})=>{
  await page.addInitScript(()=>localStorage.setItem('election-ui-locale','system'))
  await page.goto('/#/overview')
  const nav=page.getByTestId('tab-bar'),bar=nav.getByTestId('header-nav-indicator')
  const links=nav.getByRole('link')
  await expect(links).toHaveCount(5)
  const top=await nav.evaluate(el=>getComputedStyle(el).position!=='fixed')
  for(const route of ['overview','mayor','council','people','sources']){
   const link=nav.locator('a[href="#/'+route+'"]')
   if(hasTouch)await link.tap();else await link.click()
   await expect(page).toHaveURL(new RegExp('#/'+route+'(?:\\?|$)'))
   await expect(nav.locator('[aria-current="page"]')).toHaveCount(1)
   await expect(link).toHaveAttribute('aria-current','page')
   if(top)await expect(bar).toBeVisible()
   const state=await link.evaluate(el=>{
    const css=getComputedStyle(el),marker=getComputedStyle(el,'::after')
    const box=el.getBoundingClientRect()
    const icon=el.querySelector('svg')!.getBoundingClientRect(),label=el.querySelector('span')!.getBoundingClientRect()
    return {background:css.backgroundColor,marker:marker.content,height:box.height,
     center:Math.abs((Math.min(icon.left,label.left)+Math.max(icon.right,label.right)-box.left-box.right)/2)}
   })
   expect(state.height).toBeGreaterThanOrEqual(44)
   expect(state.center).toBeLessThanOrEqual(2)
   expect(state.background).toBe('rgba(0, 0, 0, 0)')
   if(top){
    await expect(bar).toHaveAttribute('aria-hidden','true')
    expect(state.marker).toBe('none')
    await expect.poll(async()=>{
     const [a,b]=await Promise.all([link.boundingBox(),bar.boundingBox()])
     return !!a&&!!b&&Math.abs(b.x-a.x-6)<=1&&Math.abs(b.width-a.width+12)<=1&&Math.abs(b.y+b.height-a.y-a.height)<=1&&b.height===2
    }).toBe(true)
   }else{
    await expect(bar).toBeHidden()
    expect(state.marker).not.toBe('none')
    // The marker fades in and out, so wait for the settled opacity.
    await expect.poll(()=>link.evaluate(el=>getComputedStyle(el,'::after').opacity)).toBe('1')
   }
   for(const inactive of await nav.locator('a:not([aria-current="page"])').all()){
    await expect(inactive).toHaveCSS('background-color','rgba(0, 0, 0, 0)')
    if(!top)await expect.poll(()=>inactive.evaluate(el=>getComputedStyle(el,'::after').opacity)).toBe('0')
   }
  }
  if(!hasTouch){
   const first=links.first()
   await first.focus()
   await expect(first).toBeFocused()
   await first.press('Enter')
   await expect(first).toHaveAttribute('aria-current','page')
  }
 })
})

test('all route tabs slide one indicator between routes and resize without moving the links',async({page,hasTouch})=>{
 await page.setViewportSize({width:1100,height:650})
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(()=>{localStorage.setItem('election-data-motion','true');localStorage.setItem('election-ui-locale','en')})
 await page.goto('/#/sources')
 const nav=page.getByTestId('tab-bar'),html=page.locator('html'),bar=nav.getByTestId('header-nav-indicator')
 const overview=nav.locator('a[href="#/overview"]'),sources=nav.locator('a[href="#/sources"]')
 const activate=async(link:typeof overview)=>{if(hasTouch)await link.tap();else await link.click()}
 const assertPosition=async(link:typeof overview)=>{
  await expect.poll(async()=>{
   const [a,b]=await Promise.all([link.boundingBox(),bar.boundingBox()])
   return !!a&&!!b&&Math.abs(b.x-a.x-6)<=1&&Math.abs(b.width-a.width+12)<=1&&Math.abs(b.y+b.height-a.y-a.height)<=1
  }).toBe(true)
 }
 await expect(html).toHaveAttribute('data-data-motion','on')
 await expect(sources).toHaveAttribute('aria-current','page')
 await assertPosition(sources)
 const before=await overview.boundingBox()
 await bar.evaluate(el=>{
  el.addEventListener('transitionrun',event=>{if((event as TransitionEvent).propertyName==='transform')el.setAttribute('data-test-slid','true')})
 })
 await activate(overview)
 await expect(overview).toHaveAttribute('aria-current','page')
 await expect(bar).toHaveAttribute('data-test-slid','true')
 await assertPosition(overview)
 await expect.poll(()=>overview.locator('svg').evaluate(el=>new DOMMatrixReadOnly(getComputedStyle(el).transform).m42)).toBeCloseTo(-1,1)
 expect(await overview.boundingBox()).toEqual(before)
 await expect(bar).toHaveCSS('pointer-events','none')
 await page.goBack()
 await expect(sources).toHaveAttribute('aria-current','page')
 await assertPosition(sources)
 await page.setViewportSize({width:750,height:390})
 await assertPosition(sources)
 await page.emulateMedia({reducedMotion:'reduce'})
 await expect(html).toHaveAttribute('data-data-motion','off')
 await activate(overview)
 await expect(overview).toHaveAttribute('aria-current','page')
 await expect(bar).toHaveCSS('transition-property','none')
 await expect(overview.locator('svg')).toHaveCSS('transform','none')
 await assertPosition(overview)
 await page.setViewportSize({width:390,height:844})
 await expect(bar).toBeHidden()
 await expect.poll(()=>overview.evaluate(el=>getComputedStyle(el,'::after').opacity)).toBe('1')
})


test('loaded UI: shared controls use internal keyboard feedback without enclosing focus rings',async({page,hasTouch})=>{
 await page.goto('/#/overview')
 const nav=page.getByTestId('tab-bar').locator('a')
 const first=nav.first(),second=nav.nth(1)
 await expect(first).toBeVisible()
 if(!hasTouch){
  await first.focus()
  await page.keyboard.press('Tab')
  await expect(second).toBeFocused()
  await expect(second).toHaveCSS('outline-style','none')
  await expect(second).toHaveCSS('box-shadow',/inset/)
  await page.keyboard.press('Shift+Tab')
  await expect(first).toBeFocused()
  await expect(first).toHaveCSS('outline-style','none')
 }
 const trigger=page.locator('[data-slot="select-trigger"]').first()
 await expect(trigger).toBeVisible()
 if(hasTouch)await trigger.tap();else await trigger.click()
 await expect(trigger).toHaveCSS('outline-style','none')
 await page.keyboard.press('Escape')
 await expect(trigger).toHaveCSS('outline-style','none')
})
