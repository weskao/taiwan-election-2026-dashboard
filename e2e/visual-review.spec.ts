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
  expect(m!.height).toBeGreaterThanOrEqual(350)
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
  await expect(page.getByTestId('seat-column').first()).not.toHaveCSS('cursor','pointer')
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
