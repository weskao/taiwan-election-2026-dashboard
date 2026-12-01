import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('one page-level lens precedes the filtered national summary',()=>{
 const overview=read('src/views/OverviewView.vue')
 assert.equal((overview.match(/<LensToggle\b/g)||[]).length,1)
 assert.match(overview,/<LensToggle[\s\S]*?<NationalSummary :lens="store\.lens" \/>/)
})
test('national summary replays visible chart entrances on explicit lens changes',()=>{
 const summary=read('src/components/overview/NationalSummary.vue')
 assert.match(summary,/<div :key="lens" data-testid="overview-national"/)
 assert.match(summary,/<Card v-if="lens!=='council'"/)
 assert.match(summary,/<Card v-if="lens!=='mayor'"/)
})
test('shared lens has a visible selected fill without checks and uses touch-safe hover',()=>{
 assert.doesNotMatch(read('src/components/ui/toggle-group/ToggleGroupItem.vue'),/<Check\b|atlas-toggle-check/)
 const css=read('src/styles/main.css')
 assert.match(css,/\.atlas-toggle-item\[data-state="on"\]\s*\{[^}]*background-color:\s*var\(--primary\)/)
 assert.match(css,/@media \(hover: hover\) and \(pointer: fine\)\s*\{\s*\.atlas-toggle-item:not\(\[data-state="on"\]\):not\(:disabled\):hover/)
})
test('lens selection changes data without programmatic scroll or focus movement',()=>{
 const overview=read('src/views/OverviewView.vue'),map=read('src/components/map/TaiwanMap.vue')
 const selection=overview.slice(overview.indexOf('function setLens'),overview.indexOf('</script>'))
 assert.match(selection,/store\.lens=l/)
 assert.doesNotMatch(selection,/reveal\(|scroll(?:To|By|IntoView)\(|\.focus\(/)
 assert.doesNotMatch(map,/watch\(lens,[\s\S]*?scrollBy\(/)
 for(const path of ['src/components/map/CountyFloatCard.vue','src/components/map/CountySheet.vue']){
  const panel=read(path)
  assert.doesNotMatch(panel,/<ScrollRegion[^>]*:key="lens"/)
  assert.match(panel,/<CountySections :key="lens"/)
 }
})

test('lens padding responds to container rather than viewport width',()=>{
 assert.match(read('src/components/ui/toggle-group/ToggleGroup.vue'),/atlas-toggle-group/)
 assert.doesNotMatch(read('src/components/ui/toggle-group/ToggleGroupItem.vue'),/sm:px-/)
 const css=read('src/styles/main.css')
 assert.match(css,/\.atlas-toggle-group\[data-layout="segmented"\]\s*\{[^}]*container:\s*segmented\s*\/\s*inline-size/)
 assert.match(css,/@container segmented \(max-width: 18rem\)\s*\{[\s\S]*?\.atlas-toggle-item\s*\{[^}]*padding-inline:/)
})

test('all ordinary segmented filters use the shared primitives and the wrap layout when labels are long',()=>{
 const lens=read('src/components/common/LensToggle.vue')
 assert.doesNotMatch(lens,/atlas-toggle-|<Check|<span/)
 for(const path of ['src/views/CouncilView.vue','src/views/PeopleView.vue']){
  const page=read(path)
  assert.match(page,/<ToggleGroup type="single" layout="wrap"/)
  assert.match(page,/<ToggleGroupItem/)
  assert.doesNotMatch(page,/aria-pressed:bg-primary/)
 }
 const root=read('src/components/ui/toggle-group/ToggleGroup.vue')
 assert.match(root,/layout\?: "segmented" \| "wrap"/)
 const css=read('src/styles/main.css')
 assert.match(css,/\.atlas-toggle-group\[data-layout="wrap"\] \.atlas-toggle-item/)
 assert.match(css,/\.atlas-control-label\s*\{[^}]*overflow-wrap:\s*anywhere/)
 assert.match(read('src/components/layout/AppHeader.vue'),/class="atlas-control-label/)
})

test('party tile preview has independent pointer and keyboard state and no fading selection',()=>{
 const preview=read('src/components/council/CouncilCandidatePreview.vue')
 assert.match(preview,/const active=computed\(\(\)=>hover\.value\?\?focused\.value\?\?selected\.value\)/)
 assert.match(preview,/<div[^>]*@pointerleave="[^"]*hover=null[^"]*"/)
 assert.doesNotMatch(preview,/<button[^>]*@pointerleave=/)
 assert.match(preview,/@blur="clearFocus\(i\)"/)
 assert.match(preview,/function clearFocus\(i:number\)\{if\(focused\.value===i\)focused\.value=null\}/)
 assert.match(preview,/selected\.value=i;hover\.value=null;focused\.value=null/)
 assert.match(read('src/styles/main.css'),/\.atlas-inspector-tile\s*\{[^}]*transition:\s*none/)
})
