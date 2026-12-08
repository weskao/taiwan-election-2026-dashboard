import assert from 'node:assert/strict'
import test from 'node:test'
import {inspectPublicBuild} from '../scripts/check-public-build.mjs'

const snapshot=JSON.stringify({schemaVersion:1,collectedAt:'2026-11-28T10:00:00Z',mayors:{},council:{},history:[],failedKeys:[]})
const protections=`<meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="base-uri 'none'; object-src 'none'; form-action 'self'">`
const production=new Map([
 ['index.html',protections+'<link rel="stylesheet" href="./assets/index-a2.css"><script type="module" src="./assets/index-a2.js"></script><meta property="og:image" content="https://example.test/og-image.png">'],
 ['legacy.html',protections+'<meta http-equiv="refresh" content="0; url=./#/overview">'],
 ['data/cec.json',snapshot],
 ['assets/index-a2.css','body { color: white }'],
 ['assets/index-a2.js','console.log("site")'],
 ['maps/tw-counties.geojson','{}'],
 ['manifest.webmanifest','{}'],
 ['fonts/OFL.txt','SIL Open Font License'],
 ['fonts/JetBrainsMono-Regular.woff2','font bytes'],
 ['og-image.png','image bytes'],
])
const audit=(files=production,baseline=snapshot)=>inspectPublicBuild(files,baseline)

test('accept the observed-only static build without disallowing inert Open Graph URLs',()=>{
 assert.deepEqual(audit(),[])
})
test('reject unreviewed public paths, fixture contents, source maps and sample media',()=>{
 const files=new Map([...production,['data/other.json','{}'],['fixtures/result.json','{}'],['docs/example.mp4','video'],['assets/index-a2.js.map','{}'],['.env','secret'],['assets/fixture-abc.js','export const a = 1']])
 const errors=audit(files)
 for(const filename of ['data/other.json','fixtures/result.json','docs/example.mp4','assets/index-a2.js.map','.env','assets/fixture-abc.js'])assert.ok(errors.some(message=>message.includes(filename)),filename)
 assert.ok(audit(new Map(production).set('data/cec.json','{}')).some(x=>x.includes('snapshot')))
 assert.ok(audit(new Map(production).set('data/cec.json','{}'),'{}').some(x=>x.includes('snapshot')))
})
test('flag implicit third-party resource loads but not clicked links or share metadata',()=>{
 const files=new Map(production).set('index.html', `<img src="//example.test/pixel"><script src=https://example.test/widget.js></script><link href='https://example.test/font' rel='preconnect'><a href="https://example.test/">Source</a><meta property="og:image" content="https://example.test/card.png">`)
 const errors=audit(files)
 assert.equal(errors.filter(x=>x.includes('external resource')).length,3)
 assert.ok(audit(new Map(production).set('legacy.html','<meta http-equiv="refresh" content="0; URL=https://example.test/">')).some(x=>x.includes('redirect')))
})
test('reject extra HTML entrypoints and missing snapshot or font license',()=>{
 assert.ok(audit(new Map(production).set('test.html','preview')).some(x=>x.includes('test.html')))
 const files=new Map(production)
 files.delete('data/cec.json')
 files.delete('fonts/OFL.txt')
 assert.ok(audit(files).some(x=>x.includes('data/cec.json')))
 assert.ok(audit(files).some(x=>x.includes('fonts/OFL.txt')))
})

test('require metadata protections on both public HTML entry points',()=>{
 for(const entry of ['index.html','legacy.html']){
  const failures=audit(new Map(production).set(entry,'<!doctype html><html></html>'))
  assert.ok(failures.some(x=>x.startsWith(entry)&&x.includes('referrer')))
  assert.ok(failures.some(x=>x.startsWith(entry)&&x.includes('content security policy')))
 }
})
