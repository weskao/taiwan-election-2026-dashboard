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
