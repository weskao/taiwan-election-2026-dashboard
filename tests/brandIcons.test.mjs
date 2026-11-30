import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
const root=new URL('../',import.meta.url)
const read=p=>readFileSync(new URL(p,root))
function png(path,n,opaque=false){
  const b=read(path); assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a',path)
  assert.equal(b.readUInt32BE(16),n,path); assert.equal(b.readUInt32BE(20),n,path)
  if(opaque)assert.equal(b[25],2,path+' must be RGB')
}
function webp(path,n,alpha){
  const b=read(path);assert.equal(b.toString('ascii',0,4),'RIFF',path);assert.equal(b.toString('ascii',8,12),'WEBP',path)
  let w,h,hasAlpha=false
  for(let p=12;p+8<=b.length;){
    const tag=b.toString('ascii',p,p+4),len=b.readUInt32LE(p+4),q=p+8
    if(tag==='VP8X'&&len>=10){hasAlpha=Boolean(b[q]&16);w=1+b.readUIntLE(q+4,3);h=1+b.readUIntLE(q+7,3);break}
    if(tag==='VP8L'&&len>=5){assert.equal(b[q],0x2f);const bits=b.readUInt32LE(q+1);hasAlpha=Boolean((bits>>>28)&1);w=1+(bits&0x3fff);h=1+((bits>>>14)&0x3fff);break}
    if(tag==='VP8 '&&len>=10){assert.equal(b.subarray(q+3,q+6).toString('hex'),'9d012a');w=b.readUInt16LE(q+6)&0x3fff;h=b.readUInt16LE(q+8)&0x3fff;break}
    p=q+len+(len%2)
  }
  assert.equal(w,n,path);assert.equal(h,n,path)
  if(alpha!==undefined)assert.equal(hasAlpha,alpha,path+' alpha flag')
}
test('header and browser share the 192px WebP with stable 32px layout',()=>{
  const header=read('src/components/layout/AppHeader.vue').toString()
  assert.match(header,/import\.meta\.env\.BASE_URL\s*\+\s*['"]icon-192\.webp['"]/)
  assert.match(header,/width="32"/);assert.match(header,/height="32"/)
  const html=read('index.html').toString()
  assert.match(html,/rel="icon"[^>]*href="\/icon-192\.webp"/)
  assert.ok(html.includes('/favicon.ico'));assert.ok(html.includes('/apple-touch-icon.png'))
  assert.ok(!html.includes('favicon.svg'))
  // Manifest discovery must not depend on a script setting href.
  assert.match(html,/<link\b(?=[^>]*rel="manifest")(?=[^>]*href="\/manifest\.webmanifest")[^>]*>/)
  webp('public/icon-192.webp',192)
})
test('PWA lists PNG install icons before shared WebP icons, with Apple/ICO fallback',()=>{
  const m=JSON.parse(read('public/manifest.webmanifest'))
  assert.deepEqual(m.icons.map(i=>[i.src,i.sizes,i.type,i.purpose]),[
    ['icon-192.png','192x192','image/png','any'],
    ['icon-512.png','512x512','image/png','any'],
    ['icon-maskable-512.png','512x512','image/png','maskable'],
    ['icon-192.webp','192x192','image/webp','any'],
    ['icon-512.webp','512x512','image/webp','any'],
    ['icon-maskable-512.webp','512x512','image/webp','maskable']
  ])
  webp('public/icon-512.webp',512);webp('public/icon-maskable-512.webp',512,false)
  png('public/apple-touch-icon.png',180,true)
  png('public/icon-192.png',192);png('public/icon-512.png',512);png('public/icon-maskable-512.png',512,true)
  const ico=read('public/favicon.ico');assert.equal(ico.readUInt16LE(2),1);assert.equal(ico.readUInt16LE(4),3)
  for(const path of ['public/favicon.svg','public/brand-32.webp','public/brand-64.webp','public/brand-96.webp','scripts/install-icon-wiring.py']) assert.equal(existsSync(new URL(path,root)),false,path)
})
test('single master and minimal native exports are present',()=>{
  webp('assets/branding/master.webp',1024)
  const base='assets/native/'
  png(base+'ios/AppIcon.appiconset/AppIcon-1024.png',1024,true)
  const catalog=JSON.parse(read(base+'ios/AppIcon.appiconset/Contents.json'));assert.ok(catalog.images.some(i=>i.filename==='AppIcon-1024.png'&&i.size==='1024x1024'))
  for(const name of ['ic_launcher','ic_launcher_round']) {
    webp(base+'android/res/mipmap-xxxhdpi/'+name+'.webp',192,true)
    assert.equal(existsSync(new URL(base+'android/res/mipmap-xxxhdpi/'+name+'.png',root)),false)
    const xml=read(base+'android/res/mipmap-anydpi-v26/'+name+'.xml').toString()
    assert.match(xml,/@mipmap\/ic_launcher_foreground/);assert.match(xml,/@color\/atlas_launcher_background/)
  }
  webp(base+'android/res/mipmap-xxxhdpi/ic_launcher_foreground.webp',432,true)
  assert.equal(existsSync(new URL(base+'android/res/mipmap-xxxhdpi/ic_launcher_foreground.png',root)),false)
  assert.match(read('Makefile').toString(),/^icons:/m)
})

test('localized manifests and canonical manifest config agree on WebP maskable icon',()=>{
  const base=JSON.parse(read('config/manifest-base.json'))
  assert.ok(base.icons.some(i=>i.src==='icon-maskable-512.webp'&&i.type==='image/webp'&&i.purpose==='maskable'))
  for(const path of ['public/manifest.webmanifest','public/manifest.zh-TW.webmanifest'])assert.deepEqual(JSON.parse(read(path)).icons,base.icons)
})
