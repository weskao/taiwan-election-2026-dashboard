import {councilDistricts} from '../relay/upstreams'
import {test,expect} from '@playwright/test'
test('official council directory expands district details, distinguishes markers and retains results on failure',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('election-refresh-seconds','0'))
 let fail=false
 await page.route('**/api/source/council-3-*',r=>{
  const n=Number(r.request().url().split('-').at(-1))
  return r.fulfill(fail?{status:503,body:'unavailable'}:{status:200,contentType:'text/html',body:`<b>臺中市 直轄市議員選舉 第${n}選舉區 候選人得票數</b>應選人數: ${councilDistricts.find(d=>d.county===3&&d.district===n)!.seats} 已送投票所數/總投票所數: 20/20 <table><tbody><tr><td class="electmark">◎</td><td>1</td><td>測試候選人${n}</td><td>女</td><td>1,200</td><td>60.00</td><td>中國國民黨</td></tr><tr><td class="electmark"></td><td>2</td><td>待確認候選人${n}</td><td>男</td><td>800</td><td>40.00</td><td>民主進步黨</td></tr></tbody></table>`})
 })
 await page.goto('/#/people?county=臺中市')
 await page.getByRole('button',{name:'載入中選會資料',exact:true}).click()
 const district=page.getByTestId('official-district-3-2')
 await expect(district).toBeVisible()
 await expect(district.locator('summary')).toHaveAttribute('aria-label',/第2選舉區/)
 await expect(district).not.toHaveAttribute('open','')
 await page.getByRole('button',{name:'全部展開',exact:true}).click()
 await expect(district).toHaveAttribute('open','')
 await expect(district).toContainText('測試候選人2')
 await expect(district).toContainText('1,200')
 await expect(district).toContainText('60%')
 await expect(district).toContainText('中選會註記當選')
 await expect(page.getByTestId('official-results-status')).toContainText('17 / 17')
 await expect(page.getByRole('region',{name:'議員名錄，可水平捲動'}).getByText('測試候選人2',{exact:true})).toBeVisible()
 await expect(district).toContainText('待確認')
 await page.getByRole('button',{name:'全部收合',exact:true}).click()
 await expect(district).not.toHaveAttribute('open','')
 fail=true
 await page.getByRole('button',{name:'重新載入中選會資料',exact:true}).click()
 await expect(page.getByTestId('official-results-status')).toContainText('保留')
 await district.locator('summary').click()
 await expect(district).toContainText('測試候選人2')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})
