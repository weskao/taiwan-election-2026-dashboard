<script setup lang="ts">
import {useElectionStore} from '@/stores/election'
import {countyLabel} from '@/domain/localizedElection'
import {t} from '@/i18n'
import {computed,inject,nextTick,ref,shallowRef,watch,watchPostEffect,type Ref} from 'vue'
import {useFloating,autoUpdate,offset,flip,shift,size} from '@floating-ui/vue'
import {onClickOutside,onKeyStroke,useMediaQuery,useResizeObserver} from '@vueuse/core'
import {MapPinned,Upload} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {layoutFittedMap,type MapPath} from '@/domain/geo'
import AppSelect from '@/components/common/AppSelect.vue'
import type {Lens} from '@/domain/model'
import {reveal} from '@/lib/reveal'
import {placeDesktopCountyCard,type Rect} from '@/domain/countyCardPosition'
import CountyFloatCard from './CountyFloatCard.vue'
import CountySheet from './CountySheet.vue'
// lensControl shows the lens inside the pinned card / sheet (overview); /council and /mayor pass a fixed lens.
// detailsTarget is the normal-flow detail card that 查看詳情 reveals.
const liveStore=useElectionStore()
const props=withDefaults(defineProps<{paths:MapPath[];fill:(i:number)=>string;opacity?:(i:number)=>number;describe:(i:number)=>string;selected:number;counties:string[];lensControl?:boolean;detailsTarget?:string}>(),{detailsTarget:'[data-testid="map-inspector"]'})
const lens=defineModel<Lens>('lens',{required:true})
const emit=defineEmits<{select:[number];hover:[number|null];retry:[];import:[File]}>()
// Touch or phone width: a tap opens the bottom sheet instead of the floating card.
const sheetMode=useMediaQuery('(pointer: coarse), (max-width: 639px), (max-width: 1023px) and (max-height: 500px)')
const sheetOpen=ref(false),sheetIndex=ref<number|null>(null)
let toDetails=false
const pickerTarget=inject<Ref<HTMLElement|undefined>>('map-picker-target')
const picker=ref<HTMLElement>()
const box=ref<HTMLElement>()
const mapSize=shallowRef({width:0,height:0})
// Measure the independent HTML frame, never SVG content bounds. The SVG cannot
// affect its own viewport size, including the first layout on mobile WebKit.
function measureMap(){
 if(!box.value)return
 const {width,height}=box.value.getBoundingClientRect()
 if(width!==mapSize.value.width||height!==mapSize.value.height)mapSize.value={width,height}
}
watchPostEffect(measureMap)
// Teleporting the county picker can reflow the stage after the first geometry load.
watch([picker,()=>props.paths.length],measureMap,{flush:'post'})
useResizeObserver(box,measureMap)
const coarsePointer=useMediaQuery('(pointer: coarse)')
const fontSize=computed(()=>mapSize.value.height>=300?14:12)
const names=computed(()=>props.counties.map(name=>countyLabel(name,true)))
const measure=document.createElement('canvas').getContext('2d')
const textWidths=computed(()=>{
 const size=fontSize.value
 if(measure)measure.font=`700 ${size}px system-ui,sans-serif`
 return Object.fromEntries(names.value.map((name,i)=>[i,Math.ceil(measure?.measureText(name).width??name.length*size)+8]))
})
const measured=computed(()=>mapSize.value.width>0&&mapSize.value.height>0)
const layout=computed(()=>layoutFittedMap(measured.value?props.paths:[],mapSize.value.width||1,mapSize.value.height||1,textWidths.value,fontSize.value,coarsePointer.value?44:0))
const labels=computed(()=>layout.value.labels.map(p=>({...p,name:names.value[p.i]})))
const viewBox=computed(()=>layout.value.view.join(' '))
const labelMode=computed(()=>measured.value?'full':'pending')
const countyOptions=computed(()=>[['none',t('map.findCounty')] as const,...props.counties.map((name,i)=>[String(i),countyLabel(name)] as const)])
function onFile(e:Event){const f=(e.target as HTMLInputElement).files?.[0];if(f)emit('import',f)}

// Floating county card: follows the mouse while hovering; pins at the county centroid on click, tap, Enter or Space.
const card=ref<HTMLElement>()
const active=ref<number|null>(null),pinned=ref(false)
let origin:SVGPathElement|HTMLElement|null=null,restoring=false
const viewportCard=ref(false)
const anchor=shallowRef<{getBoundingClientRect:()=>DOMRect;contextElement?:Element}|null>(null)
const at=(x:number,y:number)=>{anchor.value={getBoundingClientRect:()=>new DOMRect(x,y,0,0),contextElement:box.value}}
const centroid=(el:Element)=>{const r=el.getBoundingClientRect();at(r.x+r.width/2,r.y+r.height/2)}
// Hover follows the pointer; a pinned card is placed once using the map and county bounds.
const headerBottom=()=>document.querySelector('header')?.getBoundingClientRect().bottom??0
function visibleViewport(){
 const top=Math.max(0,headerBottom())
 const nav=document.querySelector('[data-testid="tab-bar"]')
 const bottom=nav&&getComputedStyle(nav).position==='fixed'?Math.min(innerHeight,nav.getBoundingClientRect().top):innerHeight
 return {x:0,y:top,width:document.documentElement.clientWidth,height:Math.max(0,bottom-top)}
}
// Evaluate on every positioning pass: scrolling can move the map behind sticky chrome.
const overflowOptions=()=>({boundary:box.value,rootBoundary:visibleViewport(),padding:8})
const middleware=[
 offset(12),
 flip(()=>({...overflowOptions(),fallbackPlacements:['bottom','right','left']})),
 shift(()=>({...overflowOptions(),crossAxis:true})),
 size(()=>({...overflowOptions(),apply({availableHeight,elements}){
  if(!pinned.value)elements.floating.style.setProperty('--county-hover-max-height',Math.max(0,availableHeight)+'px')
 }}))
]
const {floatingStyles}=useFloating(anchor,card,{placement:'top',strategy:'absolute',middleware,whileElementsMounted:autoUpdate})
const fixed=ref<Rect|null>(null)
const pinnedStyles=computed(()=>fixed.value?{position:viewportCard.value?'fixed' as const:'absolute' as const,left:fixed.value.x+'px',top:fixed.value.y+'px',width:fixed.value.width+'px',height:fixed.value.height+'px'}:{})
function locate(i:number){
 if(!box.value)return null
 const county=box.value.querySelector<SVGPathElement>('[data-county-path="'+i+'"]')
 if(!county)return null
 const b=box.value.getBoundingClientRect(),r=county.getBoundingClientRect()
 const label=box.value.querySelector('[data-county-label="'+i+'"]')?.getBoundingClientRect()
 const left=Math.min(r.left,label?.left??r.left),right=Math.max(r.right,label?.right??r.right)
 const top=Math.min(r.top,label?.top??r.top),bottom=Math.max(r.bottom,label?.bottom??r.bottom)
 // Reserve visible header and viewport limits; the outer card never depends on tab content.
 const visibleTop=Math.max(b.top,headerBottom(),0)
 const viewport=visibleViewport()
 const visibleBottom=Math.min(b.bottom,viewport.y+viewport.height)
 viewportCard.value=b.width<240||visibleBottom-visibleTop<232
 if(viewportCard.value)return placeDesktopCountyCard(viewport,{x:left,y:top,width:right-left,height:bottom-top})
 return placeDesktopCountyCard({x:0,y:visibleTop-b.top,width:b.width,height:visibleBottom-visibleTop},{x:left-b.left,y:top-b.top,width:right-left,height:bottom-top})
}
function openSheet(i:number){
 pinned.value=false;active.value=null;fixed.value=null;viewportCard.value=false;sheetIndex.value=i;sheetOpen.value=true
}
// A lens switch resizes the page beside the sticky map; scroll back by the shift so the map and open card stay still.
watch(lens,()=>{
 if(!box.value||!pinned.value||sheetOpen.value)return
 const before=box.value.getBoundingClientRect().top
 // Sticky offset is piecewise in scroll (top inset vs grid bottom), so one correction can undershoot; settle in ≤3 steps.
 nextTick(()=>{for(let k=0;k<3;k++){const dy=(box.value?.getBoundingClientRect().top??before)-before;if(Math.abs(dy)<1)break;scrollBy({top:dy,behavior:'instant'})}})
})
useResizeObserver(box,()=>{
 if(!pinned.value||active.value===null)return
 if(sheetMode.value){openSheet(active.value);return}
 const next=locate(active.value)
 if(next)fixed.value=next
 else if(sheetMode.value)openSheet(active.value)
})
function preview(e:Event,i:number){
 if(pinned.value||sheetMode.value||sheetOpen.value)return
 // Focus returned to the path after closing must not reopen the card as a tooltip.
 if(restoring){restoring=false;return}
 active.value=i
 if(e instanceof PointerEvent)at(e.clientX,e.clientY);else centroid(e.target as Element)
}
function leave(){if(!pinned.value)active.value=null}
// Touch activation must not change the preview before the native click.
function enterCounty(e:PointerEvent,i:number){
 if(e.pointerType!=='mouse'||sheetMode.value||sheetOpen.value)return
 emit('hover',i);preview(e,i)
}
function leaveCounty(e:PointerEvent){
 if(e.pointerType!=='mouse'||sheetMode.value||sheetOpen.value)return
 emit('hover',null);leave()
}
function focusCounty(e:FocusEvent,i:number){
 if(sheetMode.value||sheetOpen.value||restoring||!(e.currentTarget as Element).matches(':focus-visible'))return
 emit('hover',i);preview(e,i)
}
function blurCounty(){
 if(sheetMode.value||sheetOpen.value)return
 emit('hover',null);leave()
}
async function activateCounty(i:number,trigger:SVGPathElement|HTMLElement|null,toggle=false){
 emit('hover',null)
 emit('select',i)
 origin=trigger
 if(toggle&&pinned.value&&active.value===i)return close(true)
 if(sheetMode.value){openSheet(i);return}
 // Wait for selection and the combobox portal to settle; geometry always follows the county, not the trigger.
 await nextTick()
 fixed.value=locate(i)
 if(!fixed.value)return
 active.value=i;pinned.value=true
 await nextTick()
 card.value?.focus({preventScroll:true})
}
function pin(e:Event,i:number){
 const trigger=box.value?.querySelector<SVGPathElement>('[data-county-path="'+i+'"]')??e.currentTarget as SVGPathElement
 return activateCounty(i,trigger,true)
}
async function chooseCounty(value:string){
 if(value==='none')return
 const i=Number(value)
 if(!Number.isInteger(i)||!props.counties[i])return
 const trigger=picker.value?.querySelector<HTMLElement>('[role="combobox"]')??null
 await activateCounty(i,trigger)
}
function close(restore:boolean){
 if(!pinned.value)return
 pinned.value=false;active.value=null;fixed.value=null;viewportCard.value=false
 if(restore&&origin){restoring=true;origin.focus({preventScroll:true});restoring=false}
}
onKeyStroke('Escape',()=>close(true))
onClickOutside(card,()=>close(false),{ignore:['path.county','text[data-county-label]','.map-label-target','[data-testid="map-county-picker"]','[data-slot="select-item"]']})
// "Details" action only (never hover or refresh): bring the normal-flow detail card into view and focus its heading.
const revealDetails=()=>reveal(document.querySelector<HTMLElement>(props.detailsTarget))
async function details(){
 if(sheetOpen.value){
  // The sheet reveals once it has fully closed (scroll lock released), see sheetClosed.
  if(sheetIndex.value!==null)emit('select',sheetIndex.value)
  toDetails=true;sheetOpen.value=false;return
 }
 if(active.value!==null)emit('select',active.value)
 close(false);await nextTick();revealDetails()
}
function sheetClosed(e:Event){
 e.preventDefault()
 if(toDetails){toDetails=false;requestAnimationFrame(revealDetails)}
 else origin?.focus({preventScroll:true})
}
</script>

<template>
  <div ref="box" class="relative atlas-map-surface">
    <Teleport v-if="paths.length&&pickerTarget" :to="pickerTarget">
      <div ref="picker" data-testid="map-county-picker" class="atlas-map-picker min-w-0"><AppSelect :model-value="'none'" :label="t('map.findCounty')" :options="countyOptions" @update:model-value="chooseCounty" /></div>
    </Teleport>
    <svg v-if="paths.length" data-testid="map" data-map-layout="readable" :data-label-mode="labelMode" :style="{'--map-label-size':layout.fontSize+'px'}" :viewBox="viewBox" preserveAspectRatio="xMidYMid meet" role="group" :aria-label="t('map.aria')" class="atlas-map-svg mx-auto block w-full">
      <g v-for="l in labels.filter(l=>l.inset)" :key="'inset-'+l.i" class="map-inset" :data-inset-county="l.i" :class="{'map-inset-active':l.i===(active??selected)}" aria-hidden="true">
        <rect v-if="l.inset" :x="l.inset.x" :y="l.inset.y" :width="l.inset.w" :height="l.inset.h" rx="5" />
      </g>
      <path v-for="p in labels" :key="p.i" :data-county-path="p.i" :transform="`translate(${p.tx} ${p.ty}) scale(${p.scale})`" v-live-cue="{scope:p.i,value:fill(p.i)+'|'+(opacity?.(p.i)??1),revision:liveStore.dataRevision,kind:'map'}" :d="p.d" :fill="fill(p.i)" :fill-opacity="opacity?.(p.i)??1" class="county" :class="{chosen:p.i===selected}"
        tabindex="0" role="button" :aria-label="describe(p.i)" :aria-pressed="p.i===selected"
        @pointerenter="enterCounty($event,p.i)" @pointerleave="leaveCounty" @focus="focusCounty($event,p.i)" @blur="blurCounty"
        @pointermove="$event.pointerType==='mouse'&&preview($event,p.i)"
        @click="pin($event,p.i)" @keydown.enter.prevent="pin($event,p.i)" @keydown.space.prevent="pin($event,p.i)">
      </path>
      <g v-for="l in labels" :key="l.i" class="map-label" :data-map-county="l.i" :class="{'map-label-active':l.i===(active??selected)}">
        <template v-if="l.leader.length"><polyline :points="l.leader.map(p=>p.join(',')).join(' ')" /><circle :cx="l.x" :cy="l.y" r="1.8"/></template>
        <rect v-if="l.inset" class="map-label-target map-inset-target" aria-hidden="true" :x="l.inset.x" :y="l.inset.y" :width="l.inset.w" :height="l.inset.h" @click="pin($event,l.i)" @pointerenter="enterCounty($event,l.i)" @pointerleave="leaveCounty" @pointermove="$event.pointerType==='mouse'&&preview($event,l.i)" />
        <rect v-else-if="coarsePointer" class="map-label-target" aria-hidden="true" :x="l.labelX-l.hitWidth/2" :y="l.labelY-l.hitHeight/2" :width="l.hitWidth" :height="l.hitHeight" @click="pin($event,l.i)" />
        <text :data-county-label="l.i" aria-hidden="true" @click="pin($event,l.i)" @pointerenter="enterCounty($event,l.i)" @pointerleave="leaveCounty" @pointermove="$event.pointerType==='mouse'&&preview($event,l.i)" :x="l.labelX" :y="l.labelY" :text-anchor="l.textAnchor" dominant-baseline="central">{{ l.name }}</text>
      </g>
    </svg>
    <div v-else class="grid place-items-center gap-3 rounded-xl border border-dashed p-6 text-center">
      <MapPinned class="size-8 text-primary" aria-hidden="true" />
      <h3 class="font-semibold">{{ t('map.missing.title') }}</h3>
      <p class="text-sm text-muted-foreground">{{ t('map.missing.hint') }}</p>
      <div class="flex flex-wrap justify-center gap-2">
        <Button variant="outline" class="h-11" @click="emit('retry')">{{ t('map.missing.retry') }}</Button>
        <Button variant="outline" class="h-11" as="label"><Upload aria-hidden="true" />{{ t('map.missing.import') }}<input type="file" accept=".json,.geojson" class="sr-only" @change="onFile"></Button>
      </div>
      <div class="grid w-full grid-cols-3 gap-1.5 sm:grid-cols-4">
        <button v-for="(c,i) in counties" :key="c" type="button" class="min-h-11 rounded-lg border-2 bg-secondary px-1 text-sm" :style="{borderColor:fill(i)}" @click="emit('select',i)">{{ countyLabel(c,true) }}</button>
      </div>
    </div>
    <Transition enter-from-class="opacity-0" leave-to-class="opacity-0">
      <div v-if="paths.length&&active!==null" ref="card" data-testid="county-card" :role="pinned?'dialog':'tooltip'" :aria-label="t('map.cardLabel',{county:countyLabel(counties[active])})" :tabindex="pinned?-1:undefined"
        class="atlas-map-float z-20 max-w-[calc(100%-16px)] rounded-xl border border-border/70 text-card-foreground shadow-xl shadow-black/40 tabular-nums transition-opacity duration-150 motion-reduce:transition-none"
        :class="pinned?'pointer-events-auto overflow-hidden bg-card':'atlas-map-hover pointer-events-none w-64 bg-card/95 p-3'" :style="pinned?pinnedStyles:floatingStyles">
        <CountyFloatCard v-model:lens="lens" :index="active" :pinned="pinned" :lens-control="lensControl" @details="details" @close="close(true)" />
      </div>
    </Transition>
    <CountySheet v-model:open="sheetOpen" v-model:lens="lens" :index="sheetIndex" :lens-control="lensControl" @details="details" @close-focus="sheetClosed" />
  </div>
</template>
