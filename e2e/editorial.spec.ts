import {test,expect} from '@playwright/test'

test.beforeEach(async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('election-refresh-seconds','0'))
})

test('overview party legend supports keyboard selection and keeps the chart in sync',async({page})=>{
  await page.goto('/#/overview')
  const national=page.getByTestId('overview-national')
  const legend=national.getByTestId('overview-series-0')
  const chart=national.getByTestId('chart-selection')
  await expect(chart).toBeVisible()
  await chart.locator('.count').first().scrollIntoViewIfNeeded()
  await expect(chart.locator('.count').first()).toHaveText('919')
  const partyCount=legend.locator('.count').first()
  await partyCount.scrollIntoViewIfNeeded()
  await expect(partyCount).toHaveText(await partyCount.getAttribute('aria-label')??'')
  const partySeats=await partyCount.innerText()
  await legend.focus()
  await legend.press('Enter')
  await expect(legend).toHaveAttribute('aria-pressed','true')
  await expect(chart.locator('.count').first()).toHaveText(partySeats)
  await expect(chart).not.toContainText('總席次')
  await legend.press('Space')
  await legend.blur()
  await expect(legend).toHaveAttribute('aria-pressed','false')
  await expect(chart).toContainText('總席次')
  await expect(chart.locator('.count').first()).toHaveText('919')
})

test('numeric glyphs have a dedicated monospace stack and a stable final value',async({page})=>{
  await page.goto('/#/council')
  const count=page.getByTestId('national-total').locator('.count')
  await count.scrollIntoViewIfNeeded()
  await expect(count).toHaveText('919')
  expect(await count.evaluate(el=>getComputedStyle(el).fontFamily)).toContain('JetBrains Mono')
})

test('overview summary reflows at narrow widths without page overflow',async({page})=>{
  await page.setViewportSize({width:320,height:740})
  await page.goto('/#/overview')
  const national=page.getByTestId('overview-national')
  await expect(national).toBeVisible()
  const items=await national.locator(':scope > [data-slot=card]').all()
  expect(items).toHaveLength(2)
  const [first,second]=await Promise.all(items.map(el=>el.boundingBox()))
  expect(first&&second&&second.y>=first.y+first.height-1).toBeTruthy()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})

test('phone navigation remains attached to the viewport while scrolling',async({page})=>{
  await page.setViewportSize({width:390,height:740})
  await page.goto('/#/overview')
  const bar=page.getByTestId('tab-bar')
  await expect(bar).toBeVisible()
  for(const scroll of [0,400]){
    await page.evaluate(y=>window.scrollTo(0,y),scroll)
    await expect.poll(async()=>{
      const b=await bar.boundingBox()
      return b?Math.round(b.y+b.height):-1
    }).toBe(740)
  }
})

test('overview county picker selects a county without relying on the map hit area',async({page})=>{
  await page.goto('/#/overview')
  await page.getByRole('combobox',{name:'選擇縣市',exact:true}).click()
  await page.getByRole('option',{name:'連江縣',exact:true}).click()
  await expect(page.locator('[data-county-detail] [data-inspector-heading]')).toHaveText('連江縣')
  await expect(page.getByTestId('map').getByRole('button',{name:/^連江縣/})).toHaveAttribute('aria-pressed','true')
})

test('county dropdown filters Taiwan spelling variants and resets after closing',async({page})=>{
  await page.goto('/#/overview')
  const trigger=page.getByRole('combobox',{name:'選擇縣市',exact:true})
  await trigger.click()
  const search=page.getByPlaceholder('搜尋選項')
  await expect(search).toBeVisible()
  await search.fill('台中')
  await expect(page.getByRole('option',{name:'臺中市',exact:true})).toBeVisible()
  await expect(page.getByRole('option',{name:'臺北市',exact:true})).toHaveCount(0)
  await page.getByRole('option',{name:'臺中市',exact:true}).click()
  await expect(trigger).toContainText('臺中市')
  await trigger.click()
  await expect(search).toHaveValue('')
  await search.fill('找不到的縣市')
  await expect(page.getByText('沒有符合的選項',{exact:true})).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(trigger).toContainText('臺中市')
})

test('overview returns to all seats after pointer leaves a clicked party',async({page,hasTouch})=>{
 test.skip(hasTouch,'touch uses explicit selection')
 await page.goto('/#/overview')
 const national=page.getByTestId('overview-national')
 const legend=national.getByTestId('overview-series-0')
 const chart=national.getByTestId('chart-selection')
 await legend.hover()
 await expect(chart).not.toContainText('總席次')
 await legend.click()
 await national.getByRole('heading',{name:'全國議員席次',exact:true}).hover()
 await expect(chart.locator('.count').first().first()).toHaveText('919')
 await expect(chart).toContainText('總席次')
 await expect(legend).toHaveAttribute('aria-pressed','false')
})
