import {chromium,devices} from '@playwright/test'
import {mkdir,readFile,rm,stat} from 'node:fs/promises'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {mediaNotice,mediaStrip,mediaStripHeight,shareCard} from './media-provenance.mjs'
import sourceConfig from '../config/sources.json' with {type:'json'}

const origin='http://127.0.0.1:4191'
const screenshotsOnly=process.argv.includes('--screenshots-only')
const captureSnapshot=JSON.parse(await readFile(new URL('../dist/'+sourceConfig.publication.localPath,import.meta.url),'utf8'))
if(captureSnapshot.schemaVersion!==1)throw new Error('Expected the published CEC snapshot')
const captureNotices=Object.fromEntries(['zh-TW','en'].map(locale=>[locale,mediaNotice(locale,'official',captureSnapshot.collectedAt)]))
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
async function setup(context,locale,motion){
 await context.addInitScript(({locale,motion})=>{
  localStorage.setItem('election-ui-locale',locale)
  localStorage.setItem('election-refresh-seconds','0')
  localStorage.setItem('election-data-motion',String(motion))
 },{locale,motion})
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
const padAndStamp=(width=0)=>`[0:v]${width?`scale=${width}:-2,`:''}pad=iw:ih+${mediaStripHeight}:0:0[canvas];[canvas][1:v]overlay=0:H-h`
const stamps=new Map()
async function stampFor(width,locale){
 const path=`${temp}/stamp-${width}-${locale}.png`
 if(stamps.has(path))return path
 const page=await browser.newPage({viewport:{width,height:mediaStripHeight},deviceScaleFactor:1})
 try{
  await page.setContent(mediaStrip(locale,captureNotices[locale]))
  await page.evaluate(()=>document.fonts.ready)
  await page.screenshot({path})
  stamps.set(path,true)
  return path
 }finally{await page.close()}
}
async function capture(kind,options,locale){
 const suffix=locale==='en'?'-en':''
 const context=await browser.newContext({...options,locale,reducedMotion:'reduce'})
 await setup(context,locale,false)
 const page=await context.newPage()
 try{
  await overview(page,locale)
  const still=temp+'/'+kind+suffix+'.png'
  await page.screenshot({path:still,animations:'disabled',scale:'css'})
  const stamp=await stampFor(options.viewport.width,locale)
  ffmpeg(['-i',still,'-i',stamp,'-filter_complex',padAndStamp(),'-frames:v','1','-q:v','2','docs/screenshots/'+kind+suffix+'.jpeg'])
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
// Short zh-TW recordings use native input and preserve the full map and navigation in the original viewport.
async function record(kind,options){
 const touch=kind==='mobile'
 const context=await browser.newContext({...options,locale:'zh-TW',reducedMotion:'no-preference',recordVideo:{dir:temp,size:options.viewport}})
 await context.addInitScript(pointerOverlay)
 await setup(context,'zh-TW',true)
 const page=await context.newPage()
 const video=page.video()
 const trim=0.3 // drop the blank page-creation frames
 try{
  await overview(page,'zh-TW')
  await wait(1800)
  if(touch){
   await press(page,county(page,'屏東縣'),true)
   await wait(2500)
   await page.getByRole('button',{name:'關閉縣市資訊'}).tap()
  }else{
   await glide(page,county(page,'臺中市'))
   await wait(1700)
   await press(page,county(page,'屏東縣'),false)
   await page.getByRole('dialog',{name:/^屏東縣/}).waitFor({state:'visible'})
   await wait(1200)
   await page.keyboard.press('Escape')
  }
  await wait(700)
  await press(page,page.getByTestId('tab-bar').locator('a[href="#/mayor"]'),touch)
  await page.waitForFunction(()=>location.hash.startsWith('#/mayor'))
  await wait(2600)
 }finally{await context.close()}
 await video.saveAs(temp+'/'+kind+'.webm')
 const width=touch?options.viewport.width:864
 const stamp=await stampFor(width,'zh-TW')
 ffmpeg(['-ss',String(trim),'-i',temp+'/'+kind+'.webm','-i',stamp,'-filter_complex',padAndStamp(width),'-t','12','-r','12','-c:v','libx264','-preset','slow','-crf','28','-maxrate','235k','-bufsize','235k','-pix_fmt','yuv420p','-movflags','+faststart','-an','docs/videos/'+kind+'-demo.mp4'])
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
 if(!screenshotsOnly){await record('desktop',desktop);await record('mobile',mobile)}
 const og=await browser.newContext({viewport:{width:1200,height:630},deviceScaleFactor:1,locale:'zh-TW',reducedMotion:'reduce'})
 try{
  const page=await og.newPage()
  const logo=await readFile(new URL('../public/icon-192.webp',import.meta.url),'base64')
  await page.setContent(shareCard('data:image/webp;base64,'+logo))
  await page.evaluate(()=>document.fonts.ready)
  await page.screenshot({path:'public/og-image.png',animations:'disabled',scale:'css'})
 }finally{await og.close()}
 for(const path of ['public/og-image.png','docs/screenshots/desktop.jpeg','docs/screenshots/mobile.jpeg','docs/screenshots/desktop-en.jpeg','docs/screenshots/mobile-en.jpeg',...(screenshotsOnly?[]:['docs/videos/desktop-demo.mp4','docs/videos/mobile-demo.mp4'])]){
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
