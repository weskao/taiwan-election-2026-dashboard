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
async function capture(kind,options,locale,record){
 const suffix=locale==='en'?'-en':''
 const context=await browser.newContext({...options,locale,reducedMotion:'reduce',...(record?{recordVideo:{dir:temp,size:options.viewport}}:{})})
 await setup(context,locale)
 const page=await context.newPage()
 let video
 try{
  await overview(page,locale)
  await page.screenshot({path:'docs/screenshots/'+kind+suffix+'.jpeg',type:'jpeg',quality:90,animations:'disabled',scale:'css'})
  if(record){
   video=page.video()
   await wait(1000)
   for(const route of ['mayor','council','people','sources','overview']){
    await page.getByTestId('tab-bar').locator('a[href="#/'+route+'"]').click()
    await page.waitForFunction(r=>location.hash.startsWith('#/'+r),route)
    if(['overview','mayor','council'].includes(route))await page.getByTestId('map').waitFor({state:'visible'})
    await wait(1300)
    if(route==='people'||route==='sources'){
     await page.evaluate(()=>window.scrollBy({top:Math.min(innerHeight,650),behavior:'instant'}))
     await wait(700)
    }
   }
   await wait(700)
  }
 }finally{await context.close()}
 if(video){
  const path=await video.path()
  const out='docs/videos/'+kind+'-demo'
  ffmpeg(['-i',path,'-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-preset','fast','-crf','23','-pix_fmt','yuv420p','-movflags','+faststart','-an',out+'.mp4'])
  const width=kind==='desktop'?720:320
  ffmpeg(['-i',out+'.mp4','-vf','fps=6,scale='+width+':-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse','-loop','0',out+'.gif'])
 }
}
try{
 await ready()
 await mkdir('docs/screenshots',{recursive:true});await mkdir('docs/videos',{recursive:true})
 await rm(temp,{recursive:true,force:true});await mkdir(temp,{recursive:true})
 browser=await chromium.launch({headless:true})
 const desktop={viewport:{width:1440,height:900},deviceScaleFactor:1}
 const mobile={...devices['iPhone 13'],viewport:{width:390,height:844},deviceScaleFactor:1}
 for(const locale of ['zh-TW','en']){
  await capture('desktop',desktop,locale,locale==='zh-TW')
  await capture('mobile',mobile,locale,locale==='zh-TW')
 }
 const og=await browser.newContext({viewport:{width:1200,height:630},deviceScaleFactor:1,locale:'zh-TW',reducedMotion:'reduce'})
 try{
  await setup(og,'zh-TW')
  const page=await og.newPage()
  await overview(page,'zh-TW')
  await page.screenshot({path:'public/og-image.png',animations:'disabled',scale:'css'})
 }finally{await og.close()}
 for(const path of ['public/og-image.png','docs/screenshots/desktop.jpeg','docs/screenshots/mobile.jpeg','docs/screenshots/desktop-en.jpeg','docs/screenshots/mobile-en.jpeg','docs/videos/desktop-demo.mp4','docs/videos/mobile-demo.mp4','docs/videos/desktop-demo.gif','docs/videos/mobile-demo.gif']){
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
