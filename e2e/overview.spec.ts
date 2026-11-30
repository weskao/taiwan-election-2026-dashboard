import {test,expect,type Page} from '@playwright/test'

const noOverflow=(page:Page)=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)
const tabBar=(page:Page)=>page.getByRole('navigation',{name:'分析分類'})
const lens=(page:Page)=>page.getByTestId('lens').locator('visible=true')
const detail=(page:Page)=>page.locator('[data-county-detail]')
const county=(page:Page,name:string)=>page.getByTestId('map').getByRole('button',{name:new RegExp('^'+name)})
// Keyboard select works in both modes: Enter pins the card (fine pointer) or opens the sheet (touch); Esc closes either.
async function choose(page:Page,name:string){
 const c=county(page,name)
 await c.focus()
 await c.press('Enter')
 const dialog=page.getByRole('dialog',{name:new RegExp('^'+name)})
 await expect(dialog).toBeVisible()
 await page.keyboard.press('Escape')
 await expect(dialog).toBeHidden()
}

test.beforeEach(async ({page})=>{
 await page.addInitScript(()=>localStorage.setItem('election-refresh-seconds','0'))
})

test('/ lands on 總覽 with an empty detail prompt',async({page})=>{
 await page.goto('/')
 await expect(page).toHaveURL(/#\/overview\?lens=all$/)
 await expect(tabBar(page).getByRole('link',{name:'總覽',exact:true})).toHaveAttribute('aria-current','page')
 await expect(page.getByTestId('map').locator('path.county')).toHaveCount(22)
 await expect(page.getByTestId('overview-national')).toContainText('全國議員席次')
 await expect(page.getByTestId('overview-national')).toContainText('全國縣市長')
 await expect(detail(page)).toContainText('點選地圖上的縣市')
 expect(await noOverflow(page)).toBe(true)
})

test('lens switches the detail sections and syncs ?lens=',async({page})=>{
 await page.goto('/#/overview')
 await choose(page,'臺中市')
 await expect(detail(page)).toContainText('臺中市')
 await expect(detail(page).getByTestId('section-council')).toBeVisible()
 await expect(detail(page).getByTestId('section-mayor')).toBeVisible()
 await lens(page).getByRole('button',{name:'議員',exact:true}).click()
 await expect(page).toHaveURL(/lens=council/)
 await expect(detail(page).getByTestId('section-council')).toBeVisible()
 await expect(detail(page).getByTestId('section-mayor')).toHaveCount(0)
 await lens(page).getByRole('button',{name:'縣市長',exact:true}).click()
 await expect(page).toHaveURL(/lens=mayor/)
 await expect(detail(page).getByTestId('section-mayor')).toBeVisible()
 await expect(detail(page).getByTestId('section-council')).toHaveCount(0)
 await expect(detail(page)).toBeInViewport()
 expect(await noOverflow(page)).toBe(true)
})

test('?lens=mayor deep link selects the mayor lens',async({page})=>{
 await page.goto('/#/overview?lens=mayor')
 await expect(lens(page).getByRole('button',{name:'縣市長',exact:true})).toHaveAttribute('aria-pressed','true')
 await choose(page,'高雄市')
 await expect(detail(page).getByTestId('section-mayor')).toBeVisible()
 await expect(detail(page).getByTestId('section-council')).toHaveCount(0)
})

test('desktop hover previews both categories; click pins the full card',async({page,hasTouch})=>{
 test.skip(hasTouch,'touch devices get the bottom sheet')
 await page.goto('/#/overview')
 const c=county(page,'臺中市')
 await c.hover()
 const tip=page.getByRole('tooltip')
 await expect(tip).toContainText('臺中市')
 await expect(tip).toContainText('議員')
 await expect(tip).toContainText('縣市長')
 await c.click()
 const card=page.getByRole('dialog',{name:'臺中市 縣市資訊'})
 await expect(card.getByTestId('section-council')).toBeVisible()
 await expect(card.getByTestId('section-mayor')).toBeVisible()
 await card.getByTestId('lens').getByRole('button',{name:'縣市長',exact:true}).click()
 await expect(card.getByTestId('section-council')).toHaveCount(0)
 await expect(page).toHaveURL(/lens=mayor/)
})

test('touch tap opens the bottom sheet; Esc closes it and returns focus',async({page,hasTouch})=>{
 test.skip(!hasTouch,'fine pointers get the floating card')
 await page.goto('/#/overview')
 const c=county(page,'臺中市')
 await c.tap()
 const sheet=page.getByRole('dialog',{name:'臺中市'})
 await expect(sheet).toBeVisible()
 await expect(sheet.getByTestId('section-council')).toBeVisible()
 await expect(sheet.getByRole('button',{name:'關閉縣市資訊'})).toBeVisible()
 const vw=page.viewportSize()!.width,box=(await sheet.boundingBox())!
 expect(box.x).toBeGreaterThanOrEqual(0)
 expect(box.x+box.width).toBeLessThanOrEqual(vw+1)
 await page.keyboard.press('Escape')
 await expect(sheet).toBeHidden()
 await expect(c).toBeFocused()
})

test('sheet 查看詳情 closes the sheet and brings the detail card into view',async({page,hasTouch})=>{
 test.skip(!hasTouch,'fine pointers get the floating card')
 await page.goto('/#/overview')
 await county(page,'屏東縣').tap()
 const sheet=page.getByRole('dialog',{name:'屏東縣'})
 await sheet.getByRole('button',{name:'查看詳情'}).click()
 await expect(sheet).toBeHidden()
 const heading=detail(page).locator('[data-inspector-heading]')
 await expect(heading).toHaveText('屏東縣')
 await expect(heading).toBeInViewport()
 await expect(heading).toBeFocused()
})

test('tab bar labels fit, the bar never covers content or the map at rest',async({page})=>{
 await page.goto('/#/overview')
 await expect(page.getByTestId('map').locator('path.county')).toHaveCount(22)
 const bar=tabBar(page)
 await expect(bar).toBeVisible()
 const vw=page.viewportSize()!.width
 for(const label of await bar.getByRole('link').locator('span').all()){
  const b=(await label.boundingBox())!
  expect(b.x).toBeGreaterThanOrEqual(0)
  expect(b.x+b.width).toBeLessThanOrEqual(vw)
  expect(await label.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true)
 }
 if(await bar.evaluate(el=>getComputedStyle(el).position)!=='fixed')return
 const top=(await bar.boundingBox())!.y
 if(test.info().project.name==='phone portrait'){
  const map=(await page.getByTestId('map').boundingBox())!
  expect(map.y+map.height).toBeLessThanOrEqual(top+1)
 }
 await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight))
 const footer=(await page.locator('footer').boundingBox())!
 expect(footer.y+footer.height).toBeLessThanOrEqual((await bar.boundingBox())!.y+1)
})

test('switching tabs with animations disabled shows final numbers on the first frame',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(()=>localStorage.setItem('election-data-motion','false'))
 await page.goto('/#/sources')
 await expect(page.getByRole('main')).toContainText('政府資料開放授權條款')
 await page.evaluate(()=>{
  const w=window as unknown as {first:Promise<string|null>}
  w.first=new Promise(res=>{
   const mo=new MutationObserver(()=>{const el=document.querySelector('[data-testid="national-total"] .count');if(el){mo.disconnect();res(el.textContent)}})
   mo.observe(document.body,{childList:true,subtree:true,characterData:true})
  })
 })
 await tabBar(page).getByRole('link',{name:'議員',exact:true}).click()
 expect(await page.evaluate(()=>(window as unknown as {first:Promise<string|null>}).first)).toBe('919')
})

test('hover, pinned and touch county panels share the same count status badge',async({page,hasTouch})=>{
 await page.goto('/#/overview?lens=mayor')
 const c=county(page,'苗栗縣')
 let style:string|null=null
 if(!hasTouch){
  await c.hover()
  const badge=page.getByRole('tooltip').getByTestId('mayor-count-status')
  await expect(badge).toBeVisible()
  style=await badge.getAttribute('class')
  await c.click()
 }else await c.tap()
 const badge=page.getByRole('dialog').getByTestId('mayor-count-status')
 await expect(badge).toBeVisible()
 if(style!==null)await expect(badge).toHaveClass(style)
 await page.keyboard.press('Escape')
 await expect(detail(page).getByTestId('mayor-count-status')).toBeVisible()
 expect(await noOverflow(page)).toBe(true)
})
