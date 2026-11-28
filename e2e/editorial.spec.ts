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
  const total=await chart.innerText()
  await legend.focus()
  await legend.press('Enter')
  await expect(legend).toHaveAttribute('aria-pressed','true')
  await expect(chart).not.toHaveText(total)
  await legend.press('Space')
  await legend.blur()
  await expect(legend).toHaveAttribute('aria-pressed','false')
  await expect(chart).toHaveText(total)
})

test('numeric glyphs have a dedicated monospace stack and a stable final value',async({page})=>{
  await page.goto('/#/council')
  const count=page.getByTestId('national-total').locator('.count')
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
