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
function webp(path,n){
  const b=read(path);assert.equal(b.toString('ascii',0,4),'RIFF',path);assert.equal(b.toString('ascii',8,12),'WEBP',path)
  let w,h
  for(let p=12;p+8<=b.length;){
    const tag=b.toString('ascii',p,p+4),len=b.readUInt32LE(p+4),q=p+8
    if(tag==='VP8X'&&len>=10){w=1+b.readUIntLE(q+4,3);h=1+b.readUIntLE(q+7,3);break}
    if(tag==='VP8L'&&len>=5){assert.equal(b[q],0x2f);const bits=b.readUInt32LE(q+1);w=1+(bits&0x3fff);h=1+((bits>>>14)&0x3fff);break}
    if(tag==='VP8 '&&len>=10){assert.equal(b.subarray(q+3,q+6).toString('hex'),'9d012a');w=b.readUInt16LE(q+6)&0x3fff;h=b.readUInt16LE(q+8)&0x3fff;break}
    p=q+len+(len%2)
  }
  assert.equal(w,n,path);assert.equal(h,n,path)
}
test('header has DPR-aware WebP and stable geometry',()=>{
  const header=read('src/components/layout/AppHeader.vue').toString()
  for(const n of [32,64,96]){assert.ok(header.includes(`brand-${n}.webp`));webp(`public/brand-${n}.webp`,n)}
  assert.match(header,/:srcset="brandIconSrcset"/);assert.match(header,/width="32"/);assert.match(header,/height="32"/);assert.ok(header.includes('import.meta.env.BASE_URL'))
})
test('browser favicons and PWA references resolve to matching files',()=>{
  const html=read('index.html').toString();assert.ok(html.includes('/favicon.ico'));assert.ok(html.includes('/apple-touch-icon.png'));assert.ok(!html.includes('favicon.svg'))
  const ico=read('public/favicon.ico');assert.equal(ico.readUInt16LE(2),1);assert.equal(ico.readUInt16LE(4),3)
  for(const n of [16,32,48]){for(const fmt of ['png','webp'])assert.ok(html.includes(`/favicon-${n}.${fmt}`));png(`public/favicon-${n}.png`,n);webp(`public/favicon-${n}.webp`,n)}
  png('public/apple-touch-icon.png',180,true)
  const manifest=JSON.parse(read('public/manifest.webmanifest'));assert.equal(manifest.icons.length,6)
  for(const fmt of ['png','webp'])for(const [name,n,purpose] of [['icon-192',192,'any'],['icon-512',512,'any'],['icon-maskable-512',512,'maskable']]){
    const src=`${name}.${fmt}`;assert.ok(manifest.icons.some(i=>i.src===src&&i.sizes===`${n}x${n}`&&i.type===`image/${fmt}`&&i.purpose===purpose),src)
    if(fmt==='png')png('public/'+src,n,purpose==='maskable');else webp('public/'+src,n)
  }
  assert.equal(existsSync(new URL('public/favicon.svg',root)),false)
})
test('native launchers cover iOS and all Android densities',()=>{
  png('assets/branding/master.png',1024,true);const base='assets/native/'
  png(base+'ios/AppIcon.appiconset/AppIcon-1024.png',1024,true)
  const catalog=JSON.parse(read(base+'ios/AppIcon.appiconset/Contents.json'));assert.ok(catalog.images.some(i=>i.filename==='AppIcon-1024.png'&&i.size==='1024x1024'))
  for(const [d,n,f] of [['mdpi',48,108],['hdpi',72,162],['xhdpi',96,216],['xxhdpi',144,324],['xxxhdpi',192,432]]){
    const p=base+'android/res/mipmap-'+d+'/';png(p+'ic_launcher.png',n);png(p+'ic_launcher_round.png',n);png(p+'ic_launcher_foreground.png',f)
  }
  for(const name of ['ic_launcher','ic_launcher_round']){const xml=read(base+`android/res/mipmap-anydpi-v26/${name}.xml`).toString();assert.match(xml,/@mipmap\/ic_launcher_foreground/);assert.match(xml,/@color\/atlas_launcher_background/)}
})
