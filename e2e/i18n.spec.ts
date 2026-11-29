import {test,expect} from '@playwright/test'
test.describe('English UI',()=>{
 test.use({locale:'en-US'})
 test('all five pages are localized and fit the viewport',async({page})=>{
  await page.addInitScript(()=>{localStorage.setItem('election-refresh-seconds','0');localStorage.setItem('election-ui-locale','system')})
  for(const [route,title] of [['overview','Overview'],['mayor','Mayors'],['council','Council seats'],['people','Candidates'],['sources','Sources']] as const){
   await page.goto('/#/'+route)
   await expect(page).toHaveTitle(title+' | Election Watch')
   await expect(page.locator('html')).toHaveAttribute('lang','en')
   await expect(page.getByRole('link',{name:'Election Watch home'})).toBeVisible()
   await expect(page.getByTestId('tab-bar')).toContainText('Overview')
   await expect(page.locator('footer')).toContainText('Election Watch')
   if(route==='people'){await expect(page.getByRole('heading',{name:'Council candidates'})).toBeVisible();await expect(page.getByRole('combobox',{name:'County / city'})).toBeVisible()}
   await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true)
   const clipped=await page.getByTestId('tab-bar').locator('a span').evaluateAll(els=>els.filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent))
   expect(clipped).toEqual([])
  }
 })
 test('English UI lens buttons fit and switch national summaries on first interaction',async({page,hasTouch})=>{
  await page.addInitScript(()=>{localStorage.setItem('election-refresh-seconds','0');localStorage.setItem('election-ui-locale','system')})
  await page.goto('/#/overview?lens=all')
  const tabs=page.getByTestId('lens').filter({visible:true})
  for(const [label,target] of [['Council','council'],['Mayor','mayor'],['All','mayor']] as const){
   const button=tabs.getByRole('button',{name:label,exact:true})
   await button.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}))
   if(hasTouch)await button.tap();else await button.click()
   await expect(button).toHaveAttribute('aria-pressed','true')
   await expect(page.locator('[data-summary-heading="'+target+'"]')).toBeVisible()
   for(const item of await tabs.getByRole('button').all())expect(await item.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true)
  }
 })
 test('English UI county lens keeps all labels centered inside narrow pills',async({page,hasTouch})=>{
  await page.addInitScript(()=>{localStorage.setItem('election-refresh-seconds','0');localStorage.setItem('election-ui-locale','system')})
  await page.goto('/#/overview?lens=all')
  const county=page.getByTestId('map').getByRole('button',{name:/^Taichung City/})
  await county.press('Enter')
  const dialog=page.getByRole('dialog',{name:/^Taichung City/})
  await expect(dialog).toBeVisible()
  const tabs=dialog.getByTestId('lens')
  const assertFit=async()=>{
   const measurements=await tabs.getByRole('button').evaluateAll(items=>items.map(el=>{
    const box=el.getBoundingClientRect(),css=getComputedStyle(el),range=document.createRange()
    range.selectNodeContents(el.querySelector('span')!)
    const label=range.getBoundingClientRect()
    const compact=getComputedStyle(el.querySelector('.atlas-lens-check')!).display==='none'
    return {text:el.textContent,fit:label.left>=box.left+parseFloat(css.paddingLeft)-1&&label.right<=box.right-parseFloat(css.paddingRight)+1&&range.getClientRects().length===1,height:box.height,center:Math.abs((label.left+label.right-box.left-box.right)/2),compact}
   }))
   for(const m of measurements){
    expect(m.fit,m.text??'label').toBe(true)
    expect(m.height).toBeGreaterThanOrEqual(44)
    if(m.compact)expect(m.center).toBeLessThanOrEqual(1)
   }
  }
  for(const maxWidth of [null,198,240]){
   if(maxWidth!==null)await tabs.evaluate((el,w)=>el.style.maxWidth=w+'px',maxWidth)
   for(const label of ['Council','Mayor','All']){
    const button=tabs.getByRole('button',{name:label,exact:true})
    if(hasTouch)await button.tap();else await button.click()
    await expect(button).toHaveAttribute('aria-pressed','true')
    await expect(button).toHaveCSS('background-color','rgb(230, 174, 131)')
    await assertFit()
   }
  }
 })
 test('language preference persists without replacing the current route',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('election-refresh-seconds','0'))
  await page.goto('/#/people')
  await page.getByRole('button',{name:'Display settings'}).click()
  await page.getByRole('combobox',{name:'Language'}).click()
  await page.getByRole('option',{name:'繁體中文'}).click()
  await expect(page).toHaveTitle('議員名錄｜選舉觀測站')
  await expect(page).toHaveURL(/#\/people/)
  await expect(page.locator('html')).toHaveAttribute('lang','zh-TW')
  await expect(page.getByTestId('tab-bar')).toContainText('總覽')
  await page.reload()
  await expect(page).toHaveTitle('議員名錄｜選舉觀測站')
 })
})
