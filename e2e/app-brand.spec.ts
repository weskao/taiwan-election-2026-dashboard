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
   // The served HTML must link a manifest before any script runs.
   const html=await (await request.get('/')).text()
   expect(html).toMatch(/<link\b(?=[^>]*rel="manifest")(?=[^>]*href="\.?\/manifest\.webmanifest")[^>]*>/)
   await page.goto('/#/people')
   const link=page.locator('head link[rel="manifest"]')
   await expect(link).toHaveAttribute('href',new RegExp('/?'+manifest.replaceAll('.','\\.')+'$'))
   await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute('content',shortName)
   const url=await link.evaluate(el=>(el as HTMLLinkElement).href)
   const response=await request.get(url)
   expect(response.ok()).toBeTruthy()
   const data=await response.json()
   expect(data).toMatchObject({id:'./',start_url:'./',name,short_name:shortName})
   expect(data.icons).toEqual([
    {src:'icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
    {src:'icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
    {src:'icon-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'},
    {src:'icon-192.webp',sizes:'192x192',type:'image/webp',purpose:'any'},
    {src:'icon-512.webp',sizes:'512x512',type:'image/webp',purpose:'any'},
    {src:'icon-maskable-512.webp',sizes:'512x512',type:'image/webp',purpose:'maskable'}
   ])
   const apple=await page.locator('head link[rel="apple-touch-icon"]').evaluate(el=>(el as HTMLLinkElement).href)
   const images=[...data.icons.map((icon:{src:string,sizes:string,purpose:string})=>({url:new URL(icon.src,url).href,size:Number(icon.sizes.split('x')[0]),opaque:icon.purpose==='maskable'})),{url:apple,size:180,opaque:true}]
   for(const icon of images){
    const res=await request.get(icon.url)
    expect(res.ok(),icon.url).toBeTruthy()
    expect(res.headers()['content-type']).toContain(icon.url.endsWith('.png')?'image/png':'image/webp')
    const decoded=await page.evaluate(async ({url,size,opaque})=>{
     const image=new Image(); image.src=url; await image.decode()
     const canvas=document.createElement('canvas');canvas.width=size;canvas.height=size
     const ctx=canvas.getContext('2d')!;ctx.drawImage(image,0,0)
     const pixels=ctx.getImageData(0,0,size,size).data
     let transparent=false
     if(opaque)for(let i=3;i<pixels.length;i+=4)if(pixels[i]!==255){transparent=true;break}
     return {width:image.naturalWidth,height:image.naturalHeight,transparent}
    },icon)
    expect(decoded).toEqual({width:icon.size,height:icon.size,transparent:false})
   }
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
