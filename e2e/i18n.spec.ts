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
    return {text:el.textContent,width:box.width,labelWidth:label.width,rects:range.getClientRects().length,fit:label.left>=box.left+parseFloat(css.paddingLeft)-1&&label.right<=box.right-parseFloat(css.paddingRight)+1&&range.getClientRects().length===1,height:box.height,center:Math.abs((label.left+label.right-box.left-box.right)/2) }
   }))
   for(const m of measurements){
    expect(m.fit,JSON.stringify(m)).toBe(true)
    expect(m.height).toBeGreaterThanOrEqual(44)
    expect(m.center).toBeLessThanOrEqual(1)
   }
  }
  for(const maxWidth of [null,198,240]){
   if(maxWidth!==null)await tabs.evaluate((el,w)=>el.style.maxWidth=w+'px',maxWidth)
   for(const label of ['Council','Mayor','All']){
    const button=tabs.getByRole('button',{name:label,exact:true})
    if(hasTouch)await button.tap();else await button.click()
    await expect(button).toHaveAttribute('aria-pressed','true')
    await expect(tabs.getByTestId('toggle-group-indicator')).toHaveCSS('background-color','rgb(230, 174, 131)')
    await expect(tabs.locator('.atlas-toggle-check')).toHaveCount(0)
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

for(const locale of ['zh-TW','en-US'] as const)test.describe('shared filters '+locale,()=>{
 test.use({locale})
 test('first actual tap shared filters keep full labels and one selected item',async({page,hasTouch})=>{
  await page.addInitScript(()=>{localStorage.setItem('election-refresh-seconds','0');localStorage.setItem('election-ui-locale','system')})
  const en=locale==='en-US'
  for(const [route,group,options,reset] of [
   ['council',en?'Map party filter':'地圖政黨篩選',en?['Democratic Progressive Party','Kuomintang','Taiwan People\'s Party','Others & independents']:['民主進步黨','中國國民黨','台灣民眾黨','其他及無黨籍'],true],
   ['people',en?'Election status':'當選狀態',en?['Elected','Not elected','Pending']:['當選','未當選','待確認'],false]
  ] as const){
   await page.goto('/#/'+route)
   const tabs=page.getByRole('group',{name:group,exact:true})
   await expect(tabs).toHaveAttribute('data-layout','wrap')
   const activate=async(label:string)=>{
    const button=tabs.getByRole('button',{name:label,exact:true})
    await button.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}))
    if(hasTouch)await button.tap();else await button.click()
    return button
   }
   for(const label of options){
    const active=await activate(label)
    await expect(active).toHaveAttribute('aria-pressed','true')
    const indicator=tabs.getByTestId('toggle-group-indicator')
    await expect(indicator).toHaveCSS('background-color','rgb(230, 174, 131)')
    await expect.poll(async()=>{
     const [a,b]=await Promise.all([active.boundingBox(),indicator.boundingBox()])
     return a&&b?Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y),Math.abs(a.width-b.width),Math.abs(a.height-b.height)):Infinity
    }).toBeLessThanOrEqual(2)
    await expect(tabs.getByRole('button',{pressed:true})).toHaveCount(1)
    const bounds=await tabs.getByRole('button').evaluateAll(items=>items.map(el=>{
     const b=el.getBoundingClientRect(),s=getComputedStyle(el),range=document.createRange()
     range.selectNodeContents(el.querySelector('.atlas-control-label')!)
     return b.height>=44&&b.left>=-1&&b.right<=innerWidth+1&&[...range.getClientRects()].every(r=>r.left>=b.left+parseFloat(s.paddingLeft)-1&&r.right<=b.right-parseFloat(s.paddingRight)+1)
    }))
    expect(bounds.every(Boolean)).toBe(true)
    await activate(label)
    await expect(reset?tabs.getByRole('button',{name:en?'All':'全部',exact:true}):active).toHaveAttribute('aria-pressed','true')
   }
   await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
  }
 })
})
