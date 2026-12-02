import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {indexPeople,filterPeople} from '../src/domain/peopleSearch.ts'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const people=[['A','1','Winner',0,100,50,'',undefined,'elected'],['A','1','Reserved',1,90,45,'',undefined,'reserved'],['A','1','Lost',0,3,1,'',undefined,'notElected'],['B','2','Tie',0,5,2,'',undefined,'tie'],['B','2','Pending',0,null,null,'',undefined,'pending'],['B','2','Unknown',0,null,null,'當選'],['B','2','Displaced',1,2,1,'',undefined,'displaced'],['B','2','Below',1,1,1,'',undefined,'belowMinimum']]
test('directory filters official status, never translated labels or inferred winners',()=>{
 const indexed=indexPeople(people,'region','zh-TW')
 const names=(status,county='all',party='all',query='')=>filterPeople(indexed,query,county,party,status).map(p=>p[2])
 assert.deepEqual(names('elected'),['Winner','Reserved'])
 assert.deepEqual(names('unsuccessful'),['Lost','Displaced','Below'])
 assert.deepEqual(names('pending'),['Tie','Pending','Unknown'])
 assert.deepEqual(names('elected','A','0','Win'),['Winner'])
 assert.equal(names('all').length,8)
})
test('editorial labels are readable and navigation reflects all candidates',()=>{
 const j=JSON.parse(read('src/i18n/zh-TW.json'))
 assert.equal(j.nav.people,'議員名錄')
 assert.equal(j.common.csv,'匯出 CSV')
 assert.equal(j.sort.region,'依縣市')
 assert.equal(j.settings.dataMotion,'數據動畫')
 assert.equal(j.error.geo.empty,'{county} 缺少行政區界線')
})
test('map has one accessible tooltip implementation and a single color control',()=>{
 assert.doesNotMatch(read('src/components/map/TaiwanMap.vue'),/<title>\{\{ describe\(p\.i\) \}\}<\/title>/)
 const overview=read('src/views/OverviewView.vue')
 assert.equal((overview.match(/v-model="colorBy"/g)||[]).length,1)
})

import {parsePageNumber} from '../src/domain/peopleSearch.ts'
test('direct page input rejects invalid numbers and accepts any existing page',()=>{
 for(const value of ['', '0','-1','16','2.5','1e1','abc','Infinity'])assert.equal(parsePageNumber(value,15),null)
 assert.equal(parsePageNumber(' 8 ',15),8)
 assert.equal(parsePageNumber('15',15),15)
 assert.equal(parsePageNumber('1',1),1)
})

test('identical council and mayor counts are not repeated in visible summaries',()=>{
 assert.match(read('src/components/council/CountyPartySeats.vue'),/v-if="confirmed&&confirmed\[i\]!==n"/)
 assert.match(read('src/components/overview/NationalSummary.vue'),/v-if="confirmed\[i\]!==leading\[i\]"/)
})
test('candidate comparisons keep vote data in the same right-aligned group',()=>{
 const row=read('src/components/charts/CandidateVoteRow.vue')
 assert.match(row,/class="[^"]*\batlas-live-candidate-values\b[^"]*\bshrink-0 text-right tabular-nums"/)
 assert.match(row,/background:PARTY_COLORS\[party\]/)
 assert.match(row,/t\('unit.vote'\)/)
})
test('equivalent council seat modes do not require a redundant selector',()=>{
 assert.match(read('src/views/CouncilView.vue'),/v-if="distinctModes" v-model="mode"/)
})

test('page input preserves raw text for strict validation and requests a numeric mobile keyboard',()=>{
 assert.match(read('src/views/PeopleView.vue'),/<Input\b[^>]*\btype="text"[^>]*\binputmode="numeric"[^>]*t\('people\.pageInput'\)/)
 assert.equal(parsePageNumber('1e1',15),null)
 assert.equal(parsePageNumber('2.0',15),null)
 assert.equal(parsePageNumber('10',15),10)
})

test('editorial labels distinguish source time, last check and loaded districts',()=>{
 const j=JSON.parse(read('src/i18n/zh-TW.json'))
 assert.equal(j.party.name.pending,'待確認')
 assert.equal(j.map.selected,'選取中')
 assert.equal(j.popover.lastSuccess,'資料更新時間')
 assert.equal(j.monitor.lastAttempt,'上次檢查')
 assert.equal(j.people.officialReady,'已載入 {n} / {total} 選區')
 assert.equal(j.mayor.status.done,'開票完成')
 assert.equal(j.result.description.complete,'開票完成且得票最高，尚無官方當選註記')
})
test('county mayor detail shares the candidate comparison hierarchy and both gaps',()=>{
 const s=read('src/components/mayor/CountyMayorCard.vue')
 assert.match(s,/result:mayorCandidateResult\(race\)/)
 assert.match(s,/<CandidateVoteRow\b[^>]*v-for="\(c,j\) in candidates"[^>]*v-bind="c"/)
 assert.match(s,/<VoteGap\b[^>]*:candidates="candidates"[^>]*show-points/)
 const gap=read('src/components/common/VoteGap.vue')
 assert.match(gap,/t\('section.rateGap'\)/)
 assert.match(gap,/:value="gap\.votes"/)
 assert.match(gap,/:value="gap\.points"/)
})
test('directory regional headings preserve a single row per candidate',()=>{
 const s=read('src/views/PeopleView.vue')
 assert.match(s,/data-testid="directory-district-heading"/)
 assert.match(s,/sort\.value==='region'/)
 assert.match(s,/v-if="districtStart\(p,i\)"/)
 assert.match(s,/t\('common.clearSearch'\)/)
})
test('overview presents both national progress ratios from the source counts',()=>{
 const s=read('src/components/overview/NationalSummary.vue')
 assert.match(s,/data-testid="overview-mayor-progress"/)
 assert.match(s,/data-testid="overview-council-progress"/)
 assert.match(s,/<I18nT\b[^>]*keypath="national\.pending"[^>]*>[\s\S]*?<template #n><CountUp :value="seatTotal-confirmedSeats"/)
})
test('trend uses the full official observation date in the selected time label',()=>{
 const s=read('src/components/charts/TrendChart.vue')
 assert.match(s,/dateTimeOf\(point.t\)/)
})
test('display settings exposes the persisted directory preference',()=>{
 const s=read('src/components/layout/DisplaySettings.vue')
 assert.match(s,/v-model="settings.directoryView"/)
})

test('monitor keeps advanced refresh controls behind a motion-aware disclosure',()=>{
 const s=read('src/components/layout/MonitorBar.vue')
 assert.match(s,/data-testid="monitor-advanced-toggle"/)
 assert.match(s,/v-if="advanced"/)
 assert.match(s,/display.effectiveMotion/)
 assert.match(s,/store.councilLast/)
})
test('seat column scale and persisted summary chart preference are explicit',()=>{
 assert.match(read('src/components/charts/SeatColumns.vue'),/data-testid="column-scale"/)
 assert.match(read('src/stores/display.ts'),/election-seat-chart-view/)
 assert.match(read('src/components/layout/DisplaySettings.vue'),/v-model="settings.seatChartView"/)
 assert.match(read('src/components/charts/NationalPanel.vue'),/v-if="display.seatChartView==='chart'"/)
 assert.match(read('src/components/overview/NationalSummary.vue'),/v-if="display.seatChartView==='chart'"/)
})
test('shared skeleton animation is finite and follows the common motion gate',()=>{
 assert.doesNotMatch(read('src/components/ui/skeleton/Skeleton.vue'),/animate-pulse/)
 assert.match(read('src/styles/main.css'),/html\[data-data-motion="on"\][^\n]*atlas-shared-skeleton/)
})

test('continuous stacked bars reveal as a single visual rather than separate gaps',()=>{
 const county=read('src/components/council/CountyPartySeats.vue')
 const ranks=read('src/components/council/CountyRanks.vue')
 const css=read('src/styles/main.css')
 assert.match(county,/atlas-county-seat-bar atlas-stacked-reveal/)
 assert.match(ranks,/atlas-stacked-reveal/)
 assert.match(css,/\.atlas-stacked-reveal\[data-reveal="entered"\]/)
 assert.doesNotMatch(county,/atlas-county-seat-fill atlas-bar-fill/)
})
test('directory distinguishes unavailable source data from an empty filtered result',()=>{
 const s=read('src/views/PeopleView.vue')
 assert.match(s,/data-testid="directory-empty"/)
 assert.match(s,/<RefreshButton\b[^>]*v-else/)
 assert.match(read('src/components/common/RefreshButton.vue'),/store\.refreshManually\(/)
 assert.match(s,/data\.people\.length/)
 assert.match(s,/aria-describedby="directory-page-hint"/)
})
test('explicit scrolling follows the shared effective motion switch',()=>{
 assert.match(read('src/lib/reveal.ts'),/document\.documentElement\.dataset\.dataMotion/)
})
test('footer groups traffic metrics and attribution without a separate raised panel',()=>{
 assert.match(read('src/App.vue'),/<footer[\s\S]*<TrafficMetrics[\s\S]*<\/footer>/)
})

test('column axis is vertical and legend-only mode retains shares',()=>{
 assert.match(read('src/components/charts/SeatColumns.vue'),/data-testid="column-scale" class="atlas-column-axis/)
 assert.match(read('src/components/overview/NationalSummary.vue'),/:show-share="display.seatChartView==='legend'"/)
})
test('trend supports pointer capture while keeping native range input',()=>{
 const s=read('src/components/charts/TrendChart.vue')
 assert.match(s,/setPointerCapture/)
 assert.match(s,/@pointermove="moveInspect"/)
 assert.match(s,/@pointercancel="stopInspect"/)
 assert.match(s,/type="range"/)
})
test('warm theme text and party palette have readable contrast without changing data colors',()=>{
 const css=read('src/styles/main.css')
 const color=name=>css.match(new RegExp('--'+name+':\\s*(#[a-f0-9]{6})','i'))[1]
 const lum=hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)
 const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05)
 for(const fg of ['foreground','muted-foreground','primary','destructive'])for(const bg of ['background','card','popover'])assert.ok(ratio(color(fg),color(bg))>=4.5,fg+' on '+bg)
 assert.ok(ratio(color('primary-foreground'),color('primary'))>=4.5)
 const parties=read('src/domain/parties.ts').match(/PARTY_COLORS=\[([^\]]+)\]/)[1].match(/#[a-f0-9]{6}/gi)
 assert.equal(parties.length,5)
 for(const party of parties)assert.ok(ratio(party,color('card'))>=4.5,party+' on card')
})

test('official district and preview expansion share the motion-gated disclosure and accessible controls',()=>{
 const s=read('src/components/council/OfficialCouncilResults.vue')
 assert.match(s,/aria-expanded="expanded.has\(d.key\)"/)
 assert.match(s,/aria-controls/)
 const transition=/<Transition\b(?=[^>]*\bname="atlas-party-fold")(?=[^>]*:css="display\.effectiveMotion")[^>]*>/
 assert.match(s,transition)
 assert.match(s,/:inert="!expanded.has\(d.key\)"/)
 const preview=read('src/components/council/CouncilCandidatePreview.vue')
 assert.match(preview,transition)
 assert.match(preview,/@after-enter="expanded&&reveal\(/)
 assert.match(preview,/aria-controls/)
 const css=read('src/styles/main.css')
 assert.match(css,/html\[data-data-motion="off"\][^\n]*\[data-slot="popover-content"\]/)
})

test('compact chart, search and disclosure preserve usable targets and focus',()=>{
 assert.match(read('src/components/charts/SeatColumns.vue'),/atlas-seat-columns/)
 assert.match(read('src/styles/main.css'),/\.atlas-columns[^{]*\{[^}]*repeat\(5,minmax\(44px,1fr\)\)/)
 assert.match(read('src/views/PeopleView.vue'),/function clearSearch/)
 assert.match(read('src/components/layout/MonitorBar.vue'),/:inert="!advanced"/)
 assert.match(read('src/components/layout/MonitorBar.vue'),/aria-controls="monitor-advanced-region"/)
})

test('SVG donut uses its arc emphasis instead of rectangular focus or tap feedback',()=>{
 const css=read('src/styles/main.css')
 assert.match(css,/\.donut-segment\s*\{[^}]*outline:\s*none\b[^}]*-webkit-tap-highlight-color:\s*transparent\b/)
 assert.match(css,/\.donut-segment:focus-visible\s*\{[^}]*stroke-width:\s*29\b[^}]*filter:\s*brightness/)
 const chart=read('src/components/charts/SeatDonut.vue')
 assert.match(chart,/@keydown.enter.prevent/)
 assert.match(chart,/@keydown.space.prevent/)
 assert.match(chart,/:aria-pressed=/)
})

test('mayor count status is one semantic badge across all presentation contexts',()=>{
 const sections=read('src/components/county/CountySections.vue')
 assert.equal((sections.match(/<MayorCountStatus\b/g)||[]).length,2)
 for(const path of ['src/components/mayor/CountyMayorCard.vue','src/components/mayor/MayorRaces.vue','src/views/MayorView.vue'])assert.match(read(path),/<MayorCountStatus\b/)
 const badge=read('src/components/mayor/MayorCountStatus.vue')
 assert.match(badge,/mayorStatus\(complete\)/)
 assert.match(badge,/data-count-status/)
 assert.match(badge,/v-live-cue/)
 assert.doesNotMatch(badge,/elected-badge|result\.label\.elected/)
})

test('counting progress labels do not describe candidate rank in either locale',()=>{
 for(const [locale,counting,leading] of [['zh-TW','開票中','領先'],['en','Counting in progress','Leading']]){
  const j=JSON.parse(read('src/i18n/'+locale+'.json'))
  assert.equal(j.mayor.status.leading,counting)
  assert.equal(j.result.label.leading,leading)
 }
})

test('refresh geometry keeps the seat bar clipped to one continuous rounded track',()=>{
 const css=read('src/styles/main.css')
 assert.match(css,/\.atlas-county-seat-bar\s*\{[^}]*overflow:\s*hidden/)
 assert.match(css,/\.atlas-county-seat-fill\s*\{[^}]*clip-path:\s*inset\(/)
 assert.match(read('src/components/council/CountyPartySeats.vue'),/v-live-geometry/)
})
test('district preview keeps a selected district during new data arrival',()=>{
 const s=read('src/components/council/DistrictVoteLeaders.vue')
 assert.match(s,/watch\(district,[\s\S]*picked\.value=/)
})

test('all CSS motion is disabled by a single root gate, including portal and pseudo-element transitions',()=>{
 const css=read('src/styles/main.css')
 assert.match(css,/html\[data-data-motion="off"\]\s+\*,\s*html\[data-data-motion="off"\]\s+\*::before,\s*html\[data-data-motion="off"\]\s+\*::after\s*\{[^}]*animation:\s*none\s*!important[^}]*transition:\s*none\s*!important/)
 for(const file of ['src/lib/liveCue.ts','src/lib/liveRank.ts','src/lib/dataReveal.ts','src/components/common/CountUp.vue']){
  const s=read(file)
  assert.doesNotMatch(s,/watch\(\(\)=>settings\.effectiveMotion/)
  assert.match(s,/observeDataMotion|createMotionEffect/)
 }
})

test('unchanged rows skip rendering while preserving rank, grouping, locale and loading dependencies',()=>{
 const races=read('src/components/mayor/MayorRaces.vue')
 assert.match(races,/v-memo="\[x\.m,rank,counties\[x\.i\],currentLocale\(\),store\.mayorLoading\(x\.i\)\]"/)
 const people=read('src/views/PeopleView.vue')
 assert.match(people,/v-memo="\[p,i,sort,districtStart\(p,i\),currentLocale\(\),directoryLoading\]"/)
 assert.match(people,/v-memo="\[p,i,currentLocale\(\),directoryLoading\]"/)
})

test('mayor and council comparison names use the same compact typography contract',()=>{
 const mayor=read('src/components/charts/CandidateVoteRow.vue'),council=read('src/components/council/CouncilCandidateRow.vue')
 for(const row of [mayor,council]){
  assert.match(row,/:data-compact="compact\?'true':'false'"/)
  assert.match(row,/<CandidateName\b[^>]*class="atlas-comparison-name"/)
 }
 const css=read('src/styles/main.css')
 assert.match(css,/\.atlas-live-candidate\[data-compact="true"\] \.atlas-comparison-name\s*\{[^}]*font-size:\s*\.875rem/)
})

test('maps use available space without decorative coordinate captions or a short landscape cap',()=>{
 const map=read('src/components/map/TaiwanMap.vue'),css=read('src/styles/main.css')
 assert.doesNotMatch(map,/25°N|120°E|122°E|22°N/)
 assert.match(map,/:viewBox="viewBox"/)
 assert.doesNotMatch(css,/\.atlas-map-svg\[data-map-layout="readable"\]\s*\{\s*max-width:440px/)
 assert.doesNotMatch(css,/\.atlas-map-svg\[data-map-layout="standard"\]\s*\{\s*max-height:78vh/)
})

test('all map routes use one bounded viewport stage and measured label readability',()=>{
 const map=read('src/components/map/TaiwanMap.vue'),stage=read('src/components/map/MapStage.vue'),css=read('src/styles/main.css')
 for(const file of ['src/views/OverviewView.vue','src/components/map/MapPanel.vue'])assert.match(read(file),/<MapStage>/)
 assert.match(stage,/data-testid="map-stage"/)
 assert.match(map,/layoutFittedMap\(/)
 assert.match(map,/:data-label-mode=/)
 assert.match(css,/\.atlas-map-stage\s*\{[^}]*height:[^;]*100dvh/)
})

test('county map never hides labels based on scale and measures in CSS pixel coordinates',()=>{
 const map=read('src/components/map/TaiwanMap.vue')
 assert.match(map,/layoutFittedMap\(/)
 assert.doesNotMatch(map,/v-show="labelMode==='full'"/)
 assert.doesNotMatch(map,/fit\.value\.showLabels/)
})

test('map geometry is measured from its independent HTML surface before drawing county names',()=>{
 const map=read('src/components/map/TaiwanMap.vue'),css=read('src/styles/main.css')
 assert.match(map,/useResizeObserver\(box,measureMap\)/)
 assert.match(map,/watchPostEffect\(measureMap\)/)
 assert.doesNotMatch(map,/useResizeObserver\(mapSvg/)
 assert.doesNotMatch(map,/mapSize\.value\.width\|\|320/)
 assert.match(css,/\.atlas-map-svg\s*\{[^}]*position:absolute/)
})
test('map search and display controls share the header before the visual on every map route',()=>{
 const stage=read('src/components/map/MapStage.vue'),panel=read('src/components/map/MapPanel.vue'),overview=read('src/views/OverviewView.vue')
 assert.ok(stage.indexOf('name="filters"')<stage.indexOf('class="atlas-map-stage-visual'))
 assert.match(stage,/class="atlas-map-stage-actions/)
 assert.match(panel,/<template #filters>/)
 assert.match(overview,/<template #filters>/)
})


test('county search and map activation use the same device-aware details flow',()=>{
 const map=read('src/components/map/TaiwanMap.vue')
 assert.match(map,/async function activateCounty\(/)
 assert.match(map,/function chooseCounty[\s\S]*?activateCounty\(/)
 assert.match(map,/function pin[\s\S]*?activateCounty\(/)
 assert.match(map,/placeDesktopCountyCard\(/)
 assert.doesNotMatch(map,/async function chooseCounty[\s\S]*?await openSheet\(i,false\)/)
})


test('mobile county sheet never programmatically scrolls the background on open or close',()=>{
 const map=read('src/components/map/TaiwanMap.vue')
 assert.doesNotMatch(map,/scrollBeforeSheet|keepCountyVisible/)
 const body=map.slice(map.indexOf('function openSheet'),map.indexOf('useResizeObserver(box,()=>{',map.indexOf('function openSheet')))
 assert.doesNotMatch(body,/scrollBy\(|scrollTo\(/)
})


test('single-choice toggle groups share a sliding selection indicator governed by data motion',()=>{
 const group=read('src/components/ui/toggle-group/ToggleGroup.vue'),css=read('src/styles/main.css')
 assert.match(group,/data-slot="toggle-group-indicator"/)
 assert.match(group,/useResizeObserver\(/)
 assert.match(css,/\.atlas-toggle-indicator[^}]*pointer-events:\s*none/)
 assert.match(css,/html\[data-data-motion="on"\][^{}]*\.atlas-toggle-indicator[^{}]*\{[^}]*transition:[^}]*transform/)
 assert.match(css,/html\[data-data-motion="off"\][^{}]*\.atlas-toggle-indicator[^{}]*\{[^}]*transition:\s*none/)
})


test('county overlays reuse a scroll region with a decorative conditional bottom edge',()=>{
 const scroll=read('src/components/common/ScrollRegion.vue')
 assert.match(scroll,/scrollHeight\s*-\s*el.clientHeight/)
 assert.match(scroll,/scrollTop/)
 assert.match(scroll,/aria-hidden="true"/)
 assert.match(scroll,/@scroll.passive="measure"/)
 for(const path of ['src/components/map/CountyFloatCard.vue','src/components/map/CountySheet.vue'])assert.match(read(path),/<ScrollRegion\b/)
})
test('all three map routes use the same shared dashboard grid',()=>{
 for(const path of ['src/views/OverviewView.vue','src/views/MayorView.vue','src/views/CouncilView.vue'])assert.match(read(path),/class="[^"]*atlas-map-dashboard/)
 const css=read('src/styles/main.css')
 assert.match(css,/\.atlas-map-dashboard\s*\{[^}]*grid-template-columns/)
})


test('explicit lens changes remount reveal content without keying it to live data',()=>{
 const summary=read('src/components/overview/NationalSummary.vue'),view=read('src/views/OverviewView.vue')
 assert.match(summary,/:key="lens"[^>]*data-testid="overview-national"|data-testid="overview-national"[^>]*:key="lens"/)
 assert.match(view,/<CountySections[^>]*:key="[^"]*store.lens/)
 assert.doesNotMatch(summary,/:key="[^"]*(dataRevision|effectiveMotion)/)
})


test('official candidate directory rows share a discernible hover style in table and list',()=>{
 const view=read('src/views/PeopleView.vue'),css=read('src/styles/main.css')
 assert.match(view,/<li v-for="\(p,i\)[^>]*atlas-directory-row/)
 assert.match(view,/<TableRow v-for="\(p,i\)[^>]*atlas-directory-row/)
 assert.match(css,/\.atlas-directory-row:hover[^}]*background/)
 assert.match(read('src/components/council/CouncilCandidateRow.vue'),/atlas-directory-row/)
})


test('shared toggle labels are centered without decorative checks or reserved tracks',()=>{
 const item=read('src/components/ui/toggle-group/ToggleGroupItem.vue'),css=read('src/styles/main.css')
 assert.doesNotMatch(item,/<Check\b|atlas-toggle-check/)
 assert.doesNotMatch(css,/atlas-toggle-check/)
 assert.match(item,/items-center justify-center[^'"]*text-center/)
 assert.match(item,/<span class="atlas-control-label"><slot/)
})


test('candidate hover overrides even table row stripes with the shared hover surface',()=>{
 const css=read('src/styles/main.css')
 assert.match(css,/\.atlas-directory-row:hover,\s*\[data-slot="table"\] tbody tr\.atlas-directory-row:hover\s*\{[^}]*background:[^}]*var\(--primary\)/)
})


test('county hover preview avoids fixed viewport chrome on both axes and bounds its height',()=>{
 const map=read('src/components/map/TaiwanMap.vue')
 assert.match(map,/rootBoundary:\s*visibleViewport\(\)/)
 assert.match(map,/shift\([^\n]*crossAxis:\s*true/)
 assert.match(map,/size\(/)
 assert.match(map,/whileElementsMounted:\s*autoUpdate/)
})


test('map and directory controls support compact selected labels without losing full options',()=>{
 const select=read('src/components/common/AppSelect.vue')
 assert.match(select,/shortLabel\?:string/)
 assert.match(select,/shortLabel\s*\?\?\s*current/)
 assert.match(select,/:aria-description="current"/)
 assert.match(select,/v-for="\[value,name\] in filtered"/)
 for(const file of ['OverviewView','MayorView','CouncilView','PeopleView'])assert.match(read('src/views/'+file+'.vue'),/:short-label=/)
})


test('overview uses a single county detail panel below the map on desktop',()=>{
 const view=read('src/views/OverviewView.vue'),css=read('src/styles/main.css')
 assert.match(view,/<\/div>\s*<Card data-county-detail class="atlas-overview-detail/)
 assert.equal((view.match(/<Card data-county-detail/g)||[]).length,1)
 assert.match(css,/grid-template-areas:\s*"map stats"\s*"detail stats"/)
 assert.match(css,/\.atlas-overview-detail\s*\{[^}]*grid-area:\s*detail/)
})


test('mobile scrollbars are hidden without disabling native scrolling and desktop feedback follows scroll events',()=>{
 const css=read('src/styles/main.css'),app=read('src/App.vue')
 assert.match(css,/@media \(pointer:coarse\), \(max-width:767px\)[\s\S]*?scrollbar-width:none/)
 assert.match(css,/::-webkit-scrollbar\s*\{[^}]*display:none/)
 assert.match(css,/scrollbar-color:transparent transparent/)
 assert.match(css,/\[data-scroll-active\][^}]*scrollbar-color:/)
 assert.match(app,/useEventListener\(document,'scroll',/)
 assert.match(app,/onScopeDispose\(/)
})
