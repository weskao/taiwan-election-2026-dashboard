import {expect,test} from '@playwright/test'

const policyRoutes=['disclaimer','privacy','terms','editorial','corrections'] as const
const titles={
 'zh-TW':['免責聲明','隱私權說明','使用條款','編輯方針','資料更正'],
 en:['Disclaimer','Privacy Notice','Terms of Use','Editorial Policy','Data Corrections'],
}

for(const locale of ['zh-TW','en'] as const)test('transparency: footer, direct routes and navigation in '+locale,async({page,hasTouch})=>{
 await page.addInitScript(language=>{
  localStorage.setItem('election-refresh-seconds','0')
  localStorage.setItem('election-ui-locale',language)
 },locale)
 for(const route of ['overview','mayor','council','people','sources']){
  await page.goto('/#/'+route)
  await expect(page.getByTestId('tab-bar').locator('a')).toHaveCount(5)
  await expect(page.getByTestId('transparency-footer').locator('a')).toHaveCount(6)
  if(route!=='sources')await expect(page.getByTestId('source-notice')).toBeVisible()
 }
 const footer=page.getByTestId('transparency-footer')
 for(const [index,route] of policyRoutes.entries()){
  await page.goto('/#/'+route)
  await expect(page.getByRole('heading',{name:titles[locale][index],exact:true,level:1})).toBeVisible()
  await expect(footer.locator('[aria-current="page"]')).toHaveCount(1)
  await expect(page.getByTestId('live-status')).toHaveCount(0)
  expect(await footer.locator('a').evaluateAll(links=>links.every(link=>link.getBoundingClientRect().height>=44))).toBe(true)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true)
 }
 const privacy=footer.getByRole('link',{name:titles[locale][1],exact:true})
 if(hasTouch)await privacy.tap();else {await privacy.focus();await page.keyboard.press('Enter')}
 await expect(page).toHaveURL(/#\/privacy$/)
 await page.goBack()
 await expect(page).toHaveURL(/#\/corrections$/)
 await page.goForward()
 await expect(page).toHaveURL(/#\/privacy$/)
})

test('transparency: switching language keeps the legal route',async({page,hasTouch})=>{
 await page.addInitScript(()=>localStorage.setItem('election-ui-locale','zh-TW'))
 await page.goto('/#/privacy')
 await expect(page.getByRole('heading',{name:'隱私權說明',exact:true})).toBeVisible()
 const settings=page.getByRole('button',{name:'顯示設定'})
 if(hasTouch)await settings.tap();else await settings.click()
 const language=page.getByRole('combobox',{name:'語言'})
 if(hasTouch)await language.tap();else await language.click()
 const option=page.getByRole('option',{name:'English',exact:true})
 if(hasTouch)await option.tap();else await option.click()
 await expect(page.getByRole('heading',{name:'Privacy Notice',exact:true})).toBeVisible()
 await expect(page).toHaveURL(/#\/privacy$/)
 await expect(page.locator('html')).toHaveAttribute('lang','en')
})

test('transparency: legal navigation loads no third-party resources',async({page,context,baseURL})=>{
 const external:string[]=[]
 await context.route('**/*',route=>{
  const {origin,hostname}=new URL(route.request().url())
  if(origin===new URL(baseURL!).origin)return route.continue()
  external.push(hostname)
  return route.abort()
 })
 await page.addInitScript(()=>localStorage.setItem('election-refresh-seconds','0'))
 await page.goto('/#/privacy')
 await expect(page.getByRole('heading',{level:1})).toBeVisible()
 await expect(page.locator('meta[name="referrer"]')).toHaveAttribute('content','no-referrer')
 await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute('content',/object-src 'none'/)
 await page.getByTestId('transparency-footer').locator('a[href="#/corrections"]').click()
 await expect(page).toHaveURL(/#\/corrections$/)
 await page.waitForLoadState('networkidle')
 expect(await context.cookies()).toEqual([])
 expect(external).toEqual([])
})
