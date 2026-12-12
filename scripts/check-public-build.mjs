import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {parseSnapshot} from '../src/domain/snapshotValidation.ts'

const publishedFiles=new Set([
 'index.html','legacy.html','favicon.ico','apple-touch-icon.png','og-image.png',
 'icon-192.png','icon-192.webp','icon-512.png','icon-512.webp','icon-maskable-512.png','icon-maskable-512.webp',
 'manifest.webmanifest','manifest.zh-TW.webmanifest',
 'data/cec.json','maps/tw-counties.geojson','maps/README.md',
 'fonts/OFL.txt','fonts/JetBrainsMono-Regular.woff2','fonts/JetBrainsMono-SemiBold.woff2','fonts/JetBrainsMono-Bold.woff2',
])
const requiredFiles=['index.html','legacy.html','data/cec.json','fonts/OFL.txt']
const minimumCsp=new Set(["base-uri 'none'","object-src 'none'","form-action 'self'"])
const buildAsset=/^assets\/[\w.-]+-[\w-]+\.(?:js|css)$/
const devAsset=/(?:fixture|mock|synthetic|playwright|test[-_]?results)/i
const loadingLinks=new Set(['stylesheet','preload','modulepreload','prefetch','preconnect','dns-prefetch','manifest','icon','apple-touch-icon'])
const localReference=/^(?:\.\/)?[a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)*$/i

function htmlAttributes(tag){
 const attributes=new Map()
 for(const match of tag.matchAll(/([^\s=<>/'"]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s<>]+))/g)){
  attributes.set(match[1].toLowerCase(),match[2]??match[3]??match[4])
 }
 return attributes
}

export function inspectPublicBuild(files,baseline){
 const errors=[]
 for(const name of files.keys()){
  if(!publishedFiles.has(name)&&(!buildAsset.test(name)||devAsset.test(name)))errors.push('Unexpected public file: '+name)
 }
 for(const name of requiredFiles)if(!files.has(name))errors.push('Missing required public file: '+name)
 const snapshot=files.get('data/cec.json')
 if(snapshot!==undefined&&(snapshot!==baseline||!hasObservedSchema(snapshot)))errors.push('The public snapshot must exactly match the validated bundled source and observation schema.')
 for(const name of ['index.html','legacy.html']){
  const html=files.get(name)
  if(!html)continue
  let privateReferrer=false
  let minimumPolicy=false
  for(const match of html.matchAll(/<(script|img|iframe|audio|video|source|link|meta)\b(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi)){
   const tag=match[1].toLowerCase()
   const attrs=htmlAttributes(match[0])
   if(tag==='meta'){
    if(attrs.get('name')?.toLowerCase()==='referrer'&&attrs.get('content')==='no-referrer')privateReferrer=true
    if(attrs.get('http-equiv')?.toLowerCase()==='content-security-policy'){
     const directives=new Set(attrs.get('content')?.split(';').map(s=>s.trim()))
     minimumPolicy ||= [...minimumCsp].every(rule=>directives.has(rule))
    }
   }
   if(tag==='meta'&&attrs.get('http-equiv')?.toLowerCase()==='refresh'&&attrs.get('content')!=='0; url=./#/overview'){
    errors.push(name+': unreviewed automatic redirect.')
   }
   if(tag==='link'&&attrs.get('rel')?.toLowerCase().split(/\s+/).some(value=>loadingLinks.has(value)))check(attrs.get('href'))
   for(const key of ['src','poster'])check(attrs.get(key))
   for(const entry of attrs.get('srcset')?.split(',')??[])check(entry.trim().split(/\s+/)[0])

   function check(raw){
    if(raw==null)return
    const ref=raw.trim()
    if(!localReference.test(ref)){
     errors.push(name+': external resource or unsupported loading reference.')
    }else if(!files.has(ref.replace(/^\.\//,''))){
     errors.push(name+': referenced local file is missing: '+ref)
    }
   }
  }
  if(!privateReferrer)errors.push(name+': missing no-referrer metadata.')
  if(!minimumPolicy)errors.push(name+': missing minimum content security policy.')
 }
 return errors
}

function hasObservedSchema(text){
 try{return parseSnapshot(text).collectedAt!==null}catch{return false}
}

function loadBuild(root,dir='',files=new Map()){
 for(const entry of readdirSync(join(root,dir),{withFileTypes:true})){
  const name=dir?dir+'/'+entry.name:entry.name
  if(entry.isDirectory())loadBuild(root,name,files)
  else if(!entry.isFile())throw new Error('Unexpected non-regular public entry: '+name)
  else if(name.endsWith('.html')||name==='data/cec.json')files.set(name,readFileSync(join(root,name),'utf8'))
  else files.set(name,null)
 }
 return files
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const dist=fileURLToPath(new URL('../dist/',import.meta.url))
 if(!existsSync(dist))throw new Error('Missing dist; run npm run build first.')
 const files=loadBuild(dist)
 const baseline=readFileSync(new URL('../public/data/cec.json',import.meta.url),'utf8')
 const errors=inspectPublicBuild(files,baseline)
 if(errors.length){console.error(errors.join('\n'));process.exitCode=1}
 else console.log('Public build verified: '+files.size+' reviewed files; only the bundled snapshot under data/.')
}
