import {chromium,devices} from '@playwright/test'
import {mkdir,rm,stat} from 'node:fs/promises'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {join} from 'node:path'

const origin='http://127.0.0.1:4191'
const temp='test-results/media-capture'
const server=spawn('npm',['run','preview','--','--host','127.0.0.1','--port','4191','--strictPort'],{stdio:'inherit',detached:process.platform!=='win32'})
let browser
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function ready(){
 for(let i=0;i<100;i++){
  if(server.exitCode!==null)throw new Error('Preview server exited')
  try{if((await fetch(origin)).ok)return}catch{}
  await wait(200)
 }
 throw new Error('Preview server did not start')
}
async function setup(context,locale){
 await context.addInitScript(value=>{
  localStorage.setItem('election-ui-locale',value)
  localStorage.setItem('election-refresh-seconds','0')
  localStorage.setItem('election-data-motion','false')
 },locale)
 // Record only the bundled, verified election snapshot. Prevent tracking and external font requests.
 await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort())
}
async function overview(page,locale){
 await page.goto(origin+'/#/overview')
 await page.getByTestId('map').waitFor({state:'visible',timeout:30000})
 await page.getByTestId('tab-bar').waitFor({state:'visible'})
 await page.waitForFunction(()=>{const img=document.querySelector('header img');return img instanceof HTMLImageElement&&img.complete&&img.naturalWidth>0})
 await page.waitForFunction(value=>document.documentElement.lang===value,locale)
 await page.evaluate(()=>document.fonts.ready)
}
const ffmpeg=(args)=>execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{stdio:'inherit'})
async function capture(kind,options,locale){
 const suffix=locale==='en'?'-en':''
 const context=await browser.newContext({...options,locale,reducedMotion:'reduce'})
 await setup(context,locale)
 const page=await context.newPage()
 try{
  await overview(page,locale)
  await page.screenshot({path:'docs/screenshots/'+kind+suffix+'.jpeg',type:'jpeg',quality:90,animations:'disabled',scale:'css'})
 }finally{await context.close()}
}
// Recording-only pointer: the mouse dot follows moves and every press (mouse or touch) flashes a ring.
function pointerOverlay(){
 const dot=document.createElement('div')
 dot.style.cssText='position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;background:rgba(245,158,11,.5);border:2px solid #92400e;display:none'
 const place=(e,el)=>{el.style.left=e.clientX+'px';el.style.top=e.clientY+'px'}
 addEventListener('DOMContentLoaded',()=>document.documentElement.append(dot))
 addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){dot.style.display='block';place(e,dot)}},true)
 addEventListener('pointerdown',e=>{
  const ring=document.createElement('div')
  ring.style.cssText='position:fixed;z-index:2147483647;pointer-events:none;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:3px solid #f59e0b;background:rgba(245,158,11,.25)'
  place(e,ring);document.documentElement.append(ring)
  ring.animate([{transform:'scale(.4)',opacity:1},{transform:'scale(1.6)',opacity:0}],{duration:600,easing:'ease-out'}).finished.then(()=>ring.remove())
 },true)
}
const smoothScroll=(page,by,ms)=>page.evaluate(([by,ms])=>new Promise(done=>{
 const y0=scrollY,t0=performance.now()
 const step=t=>{const p=Math.min(1,(t-t0)/ms);scrollTo(0,y0+by*(p<.5?2*p*p:1-2*(1-p)**2));p<1?requestAnimationFrame(step):done()}
 requestAnimationFrame(step)
}),[by,ms])
const scrollRoom=page=>page.evaluate(()=>document.documentElement.scrollHeight-innerHeight)
async function glide(page,locator){
 const b=await locator.boundingBox()
 await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:30})
}
// Real input: locator.tap() on touch; on desktop the mouse glides to the target, then clicks.
async function press(page,locator,touch){
 if(touch)return locator.tap()
 await glide(page,locator)
 await wait(250)
 await locator.click()
}
const county=(page,name)=>page.getByTestId('map').getByRole('button',{name:new RegExp('^'+name)})
// Records the zh-TW production build with data motion ON: count-ups, hover previews, taps, scrolling and tab changes.
async function record(kind,options){
 const touch=kind==='mobile'
 const context=await browser.newContext({...options,locale:'zh-TW',reducedMotion:'no-preference',recordVideo:{dir:temp,size:options.viewport}})
 await context.addInitScript(pointerOverlay)
 await context.addInitScript(()=>{localStorage.setItem('election-ui-locale','zh-TW');localStorage.setItem('election-refresh-seconds','0');localStorage.setItem('election-data-motion','true')})
 await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort())
 const page=await context.newPage()
 const video=page.video()
 const trim=0.3 // drop the blank page-creation frames
 try{
  await page.goto(origin+'/#/overview')
  await page.getByTestId('map').waitFor({state:'visible',timeout:30000})
  await wait(2200)
  const tab=route=>press(page,page.getByTestId('tab-bar').locator('a[href="#/'+route+'"]'),touch)
  if(touch){
   await press(page,county(page,'臺中市'),true)
   await wait(2200)
   await page.getByRole('button',{name:'關閉縣市資訊'}).tap()
   await wait(800)
   await press(page,county(page,'屏東縣'),true)
   await wait(2000)
   await page.getByRole('dialog',{name:/^屏東縣/}).getByRole('button',{name:'查看詳情'}).tap()
   await wait(1500)
  }else{
   for(const name of ['臺中市','高雄市']){await glide(page,county(page,name));await wait(1400)}
   await press(page,county(page,'屏東縣'),false)
   const card=page.getByRole('dialog',{name:/^屏東縣/})
   await card.waitFor({state:'visible'})
   await wait(1800)
   await press(page,card.getByTestId('lens').getByRole('button',{name:'縣市長',exact:true}),false)
   await wait(1500)
   await page.keyboard.press('Escape')
   await wait(600)
  }
  await smoothScroll(page,Math.min(1400,await scrollRoom(page)),2200)
  await wait(1200)
  await smoothScroll(page,-5000,1500)
  await wait(500)
  for(const route of ['mayor','council','people','sources']){
   await tab(route)
   await page.waitForFunction(r=>location.hash.startsWith('#/'+r),route)
   await wait(1500)
   await smoothScroll(page,Math.min(900,await scrollRoom(page)),1800)
   await wait(900)
   await smoothScroll(page,-5000,1000)
  }
  await tab('overview')
  await page.getByTestId('map').waitFor({state:'visible'})
  await wait(1500)
 }finally{await context.close()}
 await video.saveAs(temp+'/'+kind+'.webm')
 ffmpeg(['-ss',String(trim),'-i',temp+'/'+kind+'.webm','-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-preset','slow','-crf','23','-pix_fmt','yuv420p','-movflags','+faststart','-an','docs/videos/'+kind+'-demo.mp4'])
}
try{
 await ready()
 await mkdir('docs/screenshots',{recursive:true});await mkdir('docs/videos',{recursive:true})
 await rm(temp,{recursive:true,force:true});await mkdir(temp,{recursive:true})
 browser=await chromium.launch({headless:true})
 const desktop={viewport:{width:1440,height:900},deviceScaleFactor:1}
 const mobile={...devices['iPhone 13'],viewport:{width:390,height:844},deviceScaleFactor:1}
 for(const locale of ['zh-TW','en']){
  await capture('desktop',desktop,locale)
  await capture('mobile',mobile,locale)
 }
 await record('desktop',desktop)
 await record('mobile',mobile)
 const og=await browser.newContext({viewport:{width:1200,height:630},deviceScaleFactor:1,locale:'zh-TW',reducedMotion:'reduce'})
 try{
  await setup(og,'zh-TW')
  const page=await og.newPage()
  await overview(page,'zh-TW')
  await page.screenshot({path:'public/og-image.png',animations:'disabled',scale:'css'})
 }finally{await og.close()}
 for(const path of ['public/og-image.png','docs/screenshots/desktop.jpeg','docs/screenshots/mobile.jpeg','docs/screenshots/desktop-en.jpeg','docs/screenshots/mobile-en.jpeg','docs/videos/desktop-demo.mp4','docs/videos/mobile-demo.mp4']){
  const info=await stat(path)
  if(info.size<1024)throw new Error('Invalid captured asset: '+path)
  console.log(path,info.size,'bytes')
 }
}finally{
 await browser?.close()
 if(server.exitCode===null){
  const done=once(server,'exit')
  try{if(process.platform==='win32')server.kill();else process.kill(-server.pid,'SIGTERM')}catch{}
  await Promise.race([done,wait(2000)])
 }
}
