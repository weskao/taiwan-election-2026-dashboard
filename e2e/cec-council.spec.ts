import {councilDistricts,cecCodes} from './fixtures/sources'
import {parseCecCouncil} from '../src/services/cecMayor'
import {test,expect} from '@playwright/test'
test('official council directory expands district details, distinguishes markers and retains results on failure',async({page,hasTouch})=>{
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.addInitScript(()=>{localStorage.setItem('election-refresh-seconds','0');localStorage.setItem('election-data-motion','true')})
 let fail=false
 await page.route('**/data/cec.json',r=>{
  if(fail)return r.fulfill({status:503,body:'unavailable'})
  const collectedAt='2026-11-28T21:00:00Z'
  const council=Object.fromEntries(councilDistricts.filter(d=>d.county===3).map(d=>{
   const n=d.district
   const html=`<b>臺中市 直轄市議員選舉 第${n}選舉區 候選人得票數</b>應選人數: ${d.seats} 已送投票所數/總投票所數: 20/20 <table><tbody><tr><td class="electmark">◎</td><td>1</td><td>測試候選人${n}</td><td>女</td><td>1,200</td><td>60.00</td><td>中國國民黨</td></tr><tr><td class="electmark"></td><td>2</td><td>待確認候選人${n}</td><td>男</td><td>800</td><td>40.00</td><td>民主進步黨</td></tr></tbody></table>`
   return [cecCodes[3]+'-'+n,{collectedAt,result:parseCecCouncil(html,'臺中市',n)}]
  }))
  return r.fulfill({json:{schemaVersion:1,collectedAt,mayors:{},council,failedKeys:[],history:[]}})
 })
 await page.addInitScript(()=>localStorage.setItem('election-directory-view','table'))
 await page.goto('/#/people?county=臺中市')
 await page.getByRole('button',{name:'載入中選會資料',exact:true}).click()
 const district=page.getByTestId('official-district-3-2')
 await expect(district).toBeVisible()
 const trigger=district.getByRole('button',{name:'第2選舉區',exact:true})
 await expect(trigger).toHaveAttribute('aria-expanded','false')
 const panel=district.locator('[data-district-panel]')
 await expect(panel).toHaveAttribute('inert','')
 await expect(district.getByTestId('council-candidate-row')).toHaveCount(0)
 await page.getByRole('button',{name:'全部展開',exact:true}).click()
 await expect(trigger).toHaveAttribute('aria-expanded','true')
 await expect(panel.locator('.atlas-party-panel')).toHaveCSS('transition-duration','0.26s, 0.2s')
 await expect(district).toContainText('測試候選人2')
 await district.getByTestId('council-candidate-row').filter({hasText:'測試候選人2'}).scrollIntoViewIfNeeded()
 await expect(district).toContainText('1,200')
 await expect(district).toContainText('60%')
 await expect(district).toContainText('當選')
 await expect(district.getByTestId('council-candidate-row').filter({hasText:'測試候選人2'}).getByTestId('elected-badge')).toHaveText('當選')
 await expect(district.getByTestId('council-candidate-row').filter({hasText:'待確認候選人2'}).getByTestId('elected-badge')).toHaveCount(0)
 const electedRow=page.getByRole('row').filter({hasText:'測試候選人2'})
 await expect(electedRow.getByTestId('elected-badge')).toBeVisible()
 await expect(page.getByTestId('official-results-status')).toContainText('17 / 17')
 await expect(page.getByRole('region',{name:'議員名錄，可水平捲動'}).getByText('測試候選人2',{exact:true})).toBeVisible()
 await expect(district).toContainText('待確認')
 await page.getByRole('button',{name:'全部收合',exact:true}).click()
 await expect(trigger).toHaveAttribute('aria-expanded','false')
 await expect(panel).toHaveAttribute('inert','')
 await expect(district.getByTestId('council-candidate-row')).toHaveCount(0)
 fail=true
 await page.getByRole('button',{name:'重新載入中選會資料',exact:true}).click()
 await expect(page.getByTestId('official-results-status')).toContainText('保留')
 if(hasTouch)await trigger.tap();else await trigger.press('Enter')
 await expect(district).toContainText('測試候選人2')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
})

test('district preview replaces third-place candidate without crossing districts',async({page,hasTouch})=>{
 await page.addInitScript(()=>{localStorage.setItem('election-refresh-seconds','30');localStorage.setItem('election-data-motion','false')})
 let round=0
 await page.route('**/data/cec.json',r=>{
  const collectedAt=round?'2026-11-30T12:10:00Z':'2026-11-30T12:00:00Z'
  const council=Object.fromEntries(councilDistricts.filter(d=>d.county===3).map(d=>{
   const n=d.district
   const people=[['甲',1200,50],['乙',600,25],['丙',round?900:400,round?35:17]]
   const html='<b>臺中市 直轄市議員選舉 第'+n+'選舉區 候選人得票數</b>應選人數: '+d.seats+' 已送投票所數/總投票所數: 10/20 <table><tbody>'+people.map(([name,votes,rate],i)=>'<tr><td class="electmark"></td><td>'+(i+1)+'</td><td>測試'+name+n+'</td><td>男</td><td>'+votes+'</td><td>'+rate+'</td><td>中國國民黨</td></tr>').join('')+'</tbody></table>'
   return [cecCodes[3]+'-'+n,{collectedAt,result:parseCecCouncil(html,'臺中市',n)}]
  }))
  return r.fulfill({json:{schemaVersion:1,collectedAt,mayors:{},council,failedKeys:[],history:[]}})
 })
 await page.clock.install()
 await page.goto('/#/council')
 await expect(page.getByTestId('live-status')).toContainText('已更新')
 const county=page.getByTestId('map').getByRole('button',{name:/^臺中市/})
 if(hasTouch)await county.tap();else await county.hover()
 const panel=hasTouch?page.getByTestId('county-sheet'):page.getByTestId('county-card')
 const preview=panel.getByTestId('district-vote-leaders')
 await expect(preview).toContainText('測試乙1')
 round=1
 await page.clock.fastForward(31_000)
 await expect(preview).toContainText('測試丙1',{timeout:40000})
 await expect(preview).not.toContainText('測試乙1')
 await expect(preview).toContainText('900')
 await expect(panel).toBeVisible()
})
