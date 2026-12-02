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
 assert.match(css,/data-loading-shapes="off"/)
 assert.match(css,/data-loading-animation="on"/)
 assert.match(css,/atlas-map-shimmer/)
 assert.match(css,/atlas-loading-shape/)
 assert.match(css,/data-reveal="entered"/)
 assert.match(read('src/components/ui/skeleton/Skeleton.vue'),/atlas-loading-shape/)
})
test('directory uses the same responsive rows for loading and ready states',()=>{
 const dir=read('src/views/PeopleView.vue')
 assert.match(dir,/loadingState\(/)
 assert.match(dir,/directoryRows/)
 assert.match(dir,/data-loading-part/)
 assert.match(dir,/v-for="\(p,i\) in directoryRows"/)
})

test('strategies own visual capabilities so features never branch on presentation mode',()=>{
 assert.deepEqual(loadingStrategy('shimmer'),{mode:'shimmer',placeholder:true,animate:true})
 assert.deepEqual(loadingStrategy('static'),{mode:'static',placeholder:true,animate:false})
 assert.deepEqual(loadingStrategy('none'),{mode:'none',placeholder:false,animate:false})
 const app=read('src/App.vue')
 assert.match(app,/dataset\.loadingShapes/)
 assert.match(app,/dataset\.loadingAnimation/)
 for(const p of ['src/views/PeopleView.vue','src/components/charts/SeatDonut.vue','src/components/charts/SeatColumns.vue','src/components/council/CountyRanks.vue','src/components/charts/CandidateVoteRow.vue','src/components/council/CouncilCandidatePreview.vue']){
  assert.doesNotMatch(read(p),/loadingMode|loadingPresentation|election-loading-mode/)
 }
})
test('async select keeps the real trigger and disables it only while options are pending',()=>{
 const select=read('src/components/common/AppSelect.vue')
 assert.match(select,/loading\?:boolean/)
 assert.match(select,/v-loading-reveal/)
 assert.match(select,/:disabled="pending"/)
 assert.match(select,/hasData:props.options.length>0/)
})
test('loading observation registers only while pending and disposes when ready',()=>{
 const reveal=read('src/lib/dataReveal.ts')
 assert.match(reveal,/function updateLoading/)
 assert.match(reveal,/if\(pending\)/)
 assert.match(reveal,/beforeUnmount/)
 assert.match(read('src/styles/main.css'),/atlas-loading-sweep 1\.4s ease-in-out 2/)
 assert.doesNotMatch(read('src/styles/main.css'),/atlas-preview-pulse/)
})

test('chart skeletons share geometry constants with the real chart',()=>{
 const donut=read('src/components/charts/SeatDonut.vue'),trend=read('src/components/charts/TrendChart.vue')
 assert.match(donut,/class="donut-segment"[^>]*v-bind="ring"/)
 assert.match(trend,/:viewBox="trendViewBox"/)
 assert.match(trend,/:style="\{aspectRatio:trendAspect\}"/)
})

test('ready mayor rows do not subscribe to global refresh busy state',()=>{
 const store=read('src/stores/election.ts')
 assert.match(store,/const mayorLoading=\(index:number\)=>!mayorHasData\(index\)&&busy\.value/)
})
