import {test,expect} from '@playwright/test'

test('large candidate directory limits visible rows without limiting search',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('election-refresh-seconds','0'))
 await page.goto('/#/people')
 await page.getByRole('button',{name:'立即更新',exact:true}).click()
 await expect(page.getByTestId('live-status')).toContainText('已更新')
 const rows=page.locator('tbody tr')
 await expect(rows).toHaveCount(100)
 // Capture the same DOM text representation used by Playwright's text matcher.
 const first=await rows.first().textContent()
 expect(first?.trim()).toBeTruthy()
 await page.getByRole('button',{name:'下一頁',exact:true}).click()
 await expect(rows).toHaveCount(100)
 await expect(rows.first()).not.toHaveText(first!)
 await page.getByRole('textbox',{name:'姓名或選區搜尋'}).fill('不存在的姓名ABC')
 await expect(rows).toHaveCount(0)
 await page.getByRole('textbox',{name:'姓名或選區搜尋'}).fill('')
 await expect(rows).toHaveCount(100)
 await expect(rows.first()).toHaveText(first)
})

test('map projection uses a worker and reuses the resulting paths across tabs',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('election-refresh-seconds','0'))
 const workers:string[]=[]
 page.on('worker',worker=>workers.push(worker.url()))
 await page.goto('/#/overview')
 await expect(page.getByTestId('map').locator('path.county')).toHaveCount(22)
 expect(workers.filter(url=>url.includes('geometry.worker'))).toHaveLength(1)
 const navigation=page.getByRole('navigation',{name:'分析分類'})
 await navigation.getByRole('link',{name:'名錄',exact:true}).click()
 await navigation.getByRole('link',{name:'議員',exact:true}).click()
 await expect(page.getByTestId('map').locator('path.county')).toHaveCount(22)
 expect(workers.filter(url=>url.includes('geometry.worker'))).toHaveLength(1)
})

test('remote snapshot parsing runs in a worker and manual refresh releases it',async({page,hasTouch})=>{
 await page.addInitScript(()=>localStorage.setItem('election-refresh-seconds','0'))
 const workers:string[]=[]
 page.on('worker',worker=>workers.push(worker.url()))
 await page.goto('/#/people')
 const refresh=page.getByRole('button',{name:'立即更新',exact:true})
 if(hasTouch)await refresh.tap();else await refresh.click()
 await expect(page.getByTestId('live-status')).toContainText('已更新')
 await expect(page.locator('tbody tr')).toHaveCount(100)
 expect(workers.filter(url=>url.includes('snapshot.worker'))).toHaveLength(1)
 await expect.poll(()=>page.workers().filter(w=>w.url().includes('snapshot.worker')).length).toBe(0)
})
test('offscreen donut waits for entry and does not replay on return',async({page})=>{
 await page.setViewportSize({width:390,height:740})
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(()=>localStorage.setItem('election-data-motion','true'))
 await page.goto('/#/overview')
 const ring=page.getByTestId('overview-national').getByTestId('donut-reveal')
 const group=ring.locator('xpath=ancestor::*[@data-reveal][1]')
 await expect(group).toBeAttached()
 // The first viewport can vary by browser chrome and layout; push the chart out of view before mounting the route.
 if(await group.evaluate(e=>e.getBoundingClientRect().top>=innerHeight)){
  await expect(group).toHaveAttribute('data-reveal','waiting')
  await expect(ring).toHaveCSS('animation-name','none')
 }
 await group.scrollIntoViewIfNeeded()
 await expect(group).toHaveAttribute('data-reveal','entered')
 await expect(ring).toHaveCSS('animation-name','atlas-donut-reveal')
 await ring.evaluate(e=>Promise.all(e.getAnimations().map(a=>a.finished)))
 await page.evaluate(()=>scrollTo(0,0))
 await group.scrollIntoViewIfNeeded()
 expect(await ring.evaluate(e=>e.getAnimations().length)).toBe(0)
})

test('offscreen counters keep real values and only animate on actual entry',async({page})=>{
 await page.setViewportSize({width:390,height:740})
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(()=>{
  localStorage.setItem('election-data-motion','true')
  const w=window as Window&{__entryZero?:string}
  new MutationObserver(()=>{
   const count=document.querySelector('[data-testid="national-total"] .count')
   if(count?.getAttribute('data-count-phase')==='running'&&w.__entryZero===undefined)w.__entryZero=count.textContent??''
  }).observe(document,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['data-count-phase']})
 })
 await page.goto('/#/council')
 const counter=page.getByTestId('national-total').locator('.count')
 await expect(counter).not.toBeInViewport()
 await expect(counter).toHaveAttribute('data-count-phase','waiting')
 await expect(counter).toHaveText('919')
 await counter.scrollIntoViewIfNeeded()
 await expect.poll(()=>page.evaluate(()=>(window as Window&{__entryZero?:string}).__entryZero)).toBe('0')
 await expect(counter).toHaveAttribute('data-count-phase','settled')
 await expect(counter).toHaveText('919')
 await page.evaluate(()=>scrollTo(0,0))
 await counter.scrollIntoViewIfNeeded()
 await expect(counter).toHaveAttribute('data-count-phase','settled')
 await expect(counter).toHaveText('919')
})
