import {readFile} from 'node:fs/promises'
import {test,expect} from '@playwright/test'
import {cecCodes,councilDistricts} from './fixtures/sources'

const collectedAt='2026-11-28T19:45:30Z'
const expectedTaipei='2026-11-29T03:45:30+08:00'
const district=councilDistricts.find(d=>d.county===0)!
const snapshot={
 schemaVersion:1,collectedAt,failedKeys:[],history:[],
 mayors:{[cecCodes[0]]:{collectedAt,result:['甲候選人',1,100,100,'乙候選人',0,0,0,1]}},
 council:{[cecCodes[0]+'-'+district.district]:{collectedAt,result:{
  seats:district.seats,sent:5,total:10,marked:false,
  people:[{number:1,name:'測試議員',party:1,partyLabel:'中國國民黨',votes:0,rate:0,status:'pending'}]
 }}}
}

for(const locale of ['zh-TW','en-US'] as const)test.describe('CSV '+locale,()=>{
 test.use({locale})
 test('downloads localized provenance without inventing winners or filling missing counts with zero',async({page,hasTouch})=>{
  const en=locale==='en-US'
  await page.addInitScript(()=>{
   localStorage.setItem('election-refresh-seconds','0')
   localStorage.setItem('election-ui-locale','system')
  })
  let fail=false
  await page.route('**/data/cec.json',route=>fail?route.fulfill({status:503}):route.fulfill({json:snapshot}))
  await page.goto('/#/people?county=臺北市')
  await page.getByRole('button',{name:en?'Load CEC data':'載入中選會資料',exact:true}).click()
  await expect(page.getByText('測試議員',{exact:true})).toBeVisible()
  async function csv(name:string){
   const button=page.getByRole('button',{name:en?'Export CSV':'匯出 CSV',exact:true})
   const [file]=await Promise.all([page.waitForEvent('download'),hasTouch?button.tap():button.click()])
   expect(file.suggestedFilename()).toBe('election-'+name+'.csv')
   const path=await file.path()
   expect(path).toBeTruthy()
   return (await readFile(path!,'utf8')).split('\r\n')
  }

  const provenance=page.getByTestId('result-provenance')
  await expect(provenance).toContainText(en?'Council data: 1/221 districts':'議員資料：1/221 選區')
  await expect(provenance.locator('time')).toHaveAttribute('datetime','2026-11-28T19:45:30.000Z')
  await expect(provenance.locator('time')).toContainText('03:45:30')
  const people=await csv('people')
  expect(people[0]).toContain(en?'Latest observation (Taiwan time)':'最新觀測時間（臺灣時間）')
  expect(people[1]).toContain('"測試議員"')
  expect(people[1]).toContain('"0","0",'+(en?'"Pending"':'"待確認"'))
  expect(people[1]).toContain(expectedTaipei)
  expect(people[1]).toContain('https://vote.cec.gov.tw/2026-local/zh-TW/T1/63000010000000000.html')
  expect(people[1]).not.toContain('"1","測試議員"')

  fail=true
  await page.getByRole('button',{name:en?'Reload CEC data':'重新載入中選會資料',exact:true}).click()
  await expect(page.getByTestId('official-results-status')).toContainText(en?/retained/i:/保留/)
  await expect(provenance).toContainText(en?'Retained data':'使用保留資料')
  await expect(provenance.locator('time')).toHaveAttribute('datetime','2026-11-28T19:45:30.000Z')
  const retained=await csv('people')
  expect(retained[1]).toContain(expectedTaipei)
  expect(retained[1]).toContain(en?'Retained after failed or partial refresh':'更新失敗或不完整，保留既有資料')

  const navigation=page.getByTestId('tab-bar')
  await navigation.getByRole('link',{name:en?'Mayors':'縣市長',exact:true}).click()
  await expect(page.getByTestId('race').first()).toContainText('甲候選人')
  const mayor=await csv('mayor')
  expect(mayor[1]).toContain('"甲候選人"')
  expect(mayor[1]).toContain(en?'Count complete; no official elected mark':'開票完成，未見官方當選標記')
  expect(mayor[1]).toContain(expectedTaipei)
  expect(mayor[1]).toContain('https://vote.cec.gov.tw/2026-local/zh-TW/TC/63000000000000000.html')
  expect(mayor[2]).toContain(',"","","","","","","","",')
  expect(mayor[2]).not.toContain(expectedTaipei)

  await navigation.getByRole('link',{name:en?'Council':'議員',exact:true}).click()
  const unobservedCounty=page.getByTestId('map').locator('[data-county-path="1"]')
  await expect(unobservedCounty).toHaveAttribute('aria-label',en?/No data/:/缺少資料/)
  const council=await csv('council')
  expect(council[0]).toContain(en?'Districts observed':'已取得選區數')
  expect(council[1]).toContain(expectedTaipei)
  expect(council[2]).toContain(',"","","","","",')
  expect(council[2]).not.toContain(expectedTaipei)

 })
})

test('cold local preview keeps unavailable mayor data out of results and map styling',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('election-refresh-seconds','0'))
 await page.route('**/data/cec.json',route=>route.fulfill({status:503}))
 await page.goto('/#/mayor')
 const provenance=page.getByTestId('result-provenance')
 await expect(provenance).toContainText('尚無已驗證的觀測資料')
 await expect(provenance.locator('time')).toHaveCount(0)
 const firstRace=page.getByTestId('race').first()
 await expect(firstRace.getByTestId('mayor-count-status')).toHaveAttribute('data-count-status','unavailable')
 await expect(firstRace).toContainText('尚無候選人資料')
 await expect(firstRace).not.toContainText('蔣萬安')
 await expect(firstRace).not.toContainText(/780,883|開票中/)
 const counties=page.getByTestId('map').locator('path.county')
 await expect(counties).toHaveCount(22)
 expect(await counties.evaluateAll(paths=>paths.every(path=>path.getAttribute('fill')==='#a69b90'))).toBe(true)
})
