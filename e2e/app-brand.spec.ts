import {test,expect} from '@playwright/test'

for(const [locale,manifest,name,shortName] of [
 ['zh-TW','manifest.zh-TW.webmanifest','選舉觀測站','選舉觀測站'],
 ['zh-CN','manifest.zh-TW.webmanifest','選舉觀測站','選舉觀測站'],
 ['zh-HK','manifest.zh-TW.webmanifest','選舉觀測站','選舉觀測站'],
 ['en-HK','manifest.webmanifest','Election Watch','VoteWatch'],
 ['ja-JP','manifest.webmanifest','Election Watch','VoteWatch'],
] as const){
 test.describe('install branding: '+locale,()=>{
  test.use({locale})
  test('manifest and Apple home-screen name follow preferred locale',async({page,request})=>{
   await page.addInitScript(()=>localStorage.setItem('election-refresh-seconds','0'))
   await page.goto('/#/people')
   const link=page.locator('head link[rel="manifest"]')
   await expect(link).toHaveAttribute('href',new RegExp('/?'+manifest.replaceAll('.','\\.')+'$'))
   await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute('content',shortName)
   const url=await link.evaluate(el=>(el as HTMLLinkElement).href)
   const response=await request.get(url)
   expect(response.ok()).toBeTruthy()
   expect(await response.json()).toMatchObject({id:'./',start_url:'./',name,short_name:shortName})
  })
 })
}

test('all route tabs keep the same brand and update browser titles',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('election-refresh-seconds','0'))
 await page.goto('/#/overview')
 const nav=page.getByTestId('tab-bar')
 const routes=[['overview','總覽'],['mayor','縣市長'],['council','議員席次'],['people','議員名錄'],['sources','資料來源']]
 for(const [path,label] of routes){
  await nav.locator('a[href="#/'+path+'"]').click()
  await expect(page).toHaveTitle(label+'｜選舉觀測站')
  await expect(page.locator('header a').first()).toHaveAttribute('aria-label','選舉觀測站 首頁')
 }
 await expect(page.locator('footer')).toContainText('選舉觀測站 · 非官方')
})
