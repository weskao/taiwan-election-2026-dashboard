import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadingState,loadingStrategy} from '../src/lib/loadingPolicy.ts'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('valid data always wins over loading and error; zero is not missing',()=>{
 assert.equal(loadingState({hasData:true,pending:true,failed:true}),'ready')
 assert.equal(loadingState({hasData:false,pending:true,failed:true}),'loading')
 assert.equal(loadingState({hasData:false,pending:false,failed:true}),'error')
 assert.equal(loadingState({hasData:false,pending:false}),'empty')
})
test('loading presentation switches centrally and unknown preferences default safely',()=>{
 assert.equal(loadingStrategy('shimmer').mode,'shimmer')
 assert.equal(loadingStrategy('static').mode,'static')
 assert.equal(loadingStrategy('none').mode,'none')
 assert.equal(loadingStrategy('unknown').mode,'shimmer')
})
test('global loading mode covers HTML and SVG and is separate from data motion',()=>{
 const app=read('src/App.vue'),css=read('src/styles/main.css')
 assert.match(app,/dataset\.loadingMode/)
 assert.match(css,/data-loading-mode="none"/)
 assert.match(css,/data-loading-mode="shimmer"/)
 assert.match(css,/atlas-map-shimmer/)
 assert.match(css,/atlas-loading-shape/)
 assert.match(css,/data-reveal="entered"/)
 assert.match(read('src/components/ui/skeleton/Skeleton.vue'),/atlas-loading-shape/)
})
test('directory uses the same responsive rows for loading and ready states',()=>{
 const dir=read('src/views/PeopleView.vue')
 assert.match(dir,/loadingState\(/)
 assert.match(dir,/directoryRows/)
 assert.match(dir,/atlas-loading-shape/)
 assert.match(dir,/v-for="\(p,i\) in directoryRows"/)
})
