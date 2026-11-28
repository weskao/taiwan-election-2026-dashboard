<script setup lang="ts">
import {t} from '@/i18n'
import {computed,nextTick,ref,shallowRef} from 'vue'
import {useFloating,offset,flip,shift,size} from '@floating-ui/vue'
import {onClickOutside,onKeyStroke,useMediaQuery} from '@vueuse/core'
import {MapPinned,Upload} from '@lucide/vue'
import {Button} from '@/components/ui/button'
import {LABEL_OFFSETS,type MapPath} from '@/domain/geo'
import type {Lens} from '@/domain/model'
import {reveal} from '@/lib/reveal'
import CountyFloatCard from './CountyFloatCard.vue'
import CountySheet from './CountySheet.vue'
// lensControl shows the lens inside the pinned card / sheet (overview); /council and /mayor pass a fixed lens.
// detailsTarget is the normal-flow detail card that 查看詳情 reveals.
const props=withDefaults(defineProps<{paths:MapPath[];fill:(i:number)=>string;opacity?:(i:number)=>number;describe:(i:number)=>string;selected:number;counties:string[];lensControl?:boolean;detailsTarget?:string}>(),{detailsTarget:'[data-testid="map-inspector"]'})
const lens=defineModel<Lens>('lens',{required:true})
const emit=defineEmits<{select:[number];hover:[number|null];retry:[];import:[File]}>()
// Touch or phone width: a tap opens the bottom sheet instead of the floating card.
const sheetMode=useMediaQuery('(pointer: coarse), (max-width: 639px)')
const sheetOpen=ref(false),sheetIndex=ref<number|null>(null)
let toDetails=false
const labels=computed(()=>props.paths.map(p=>{const [dx,dy]=LABEL_OFFSETS[p.i]??[0,0];return {i:p.i,name:props.counties[p.i],x:p.lx,y:p.ly,dx,dy}}))
function onFile(e:Event){const f=(e.target as HTMLInputElement).files?.[0];if(f)emit('import',f)}

// Floating county card: follows the mouse while hovering; pins at the county centroid on click, tap, Enter or Space.
const box=ref<HTMLElement>(),card=ref<HTMLElement>()
const active=ref<number|null>(null),pinned=ref(false)
let origin:SVGPathElement|null=null,restoring=false
const anchor=shallowRef<{getBoundingClientRect:()=>DOMRect}|null>(null)
const at=(x:number,y:number)=>{anchor.value={getBoundingClientRect:()=>new DOMRect(x,y,0,0)}}
const centroid=(el:Element)=>{const r=el.getBoundingClientRect();at(r.x+r.width/2,r.y+r.height/2)}
// Flip/shift against the map box so the card never leaves the map.
// size caps a tall pinned card (lens 全部) to the room left in the map box; the card scrolls inside.
const middleware=computed(()=>{const o={boundary:box.value,padding:8};return [offset(12),flip(pinned.value?{...o,fallbackPlacements:['left','top','bottom']}:o),shift(o),size({...o,apply:({availableHeight,elements})=>{elements.floating.style.maxHeight=Math.max(160,availableHeight)+'px'}})]})
// A pinned card is tall: beside the county (the map box has side margins), falling back to left/top/bottom.
const placement=computed(()=>pinned.value?'right':'top')
const {floatingStyles}=useFloating(anchor,card,{placement,strategy:'absolute',middleware})
function preview(e:Event,i:number){
 if(pinned.value||sheetMode.value)return
 // Focus returned to the path after closing must not reopen the card as a tooltip.
 if(restoring){restoring=false;return}
 active.value=i
 if(e instanceof PointerEvent)at(e.clientX,e.clientY);else centroid(e.target as Element)
}
function leave(){if(!pinned.value)active.value=null}
async function pin(e:Event,i:number){
 emit('select',i)
 origin=e.currentTarget as SVGPathElement
 if(sheetMode.value){sheetIndex.value=i;sheetOpen.value=true;return}
 if(pinned.value&&active.value===i)return close(true)
 active.value=i;pinned.value=true;centroid(origin)
 await nextTick();card.value?.focus()
}
function close(restore:boolean){
 if(!pinned.value)return
 pinned.value=false;active.value=null
 if(restore&&origin){restoring=true;origin.focus();restoring=false}
}
onKeyStroke('Escape',()=>close(true))
onClickOutside(card,()=>close(false),{ignore:['path.county']})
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
  <div ref="box" class="relative">
    <div class="pointer-events-none absolute inset-y-3 right-3 flex flex-col items-end justify-between text-[.6rem] tabular-nums text-muted-foreground/70" aria-hidden="true">
      <span>25°N</span><span>120°E — 122°E</span><span>22°N</span>
    </div>
    <svg v-if="paths.length" data-testid="map" viewBox="0 0 520 690" role="group" :aria-label="t('map.aria')" class="atlas-map-svg mx-auto block max-h-[78vh] w-full">
      <g class="map-inset">
        <rect x="22" y="430" width="126" height="100" rx="12"/><rect x="22" y="545" width="126" height="100" rx="12"/>
        <text x="32" y="449">{{ t('map.insetKinmen') }}</text><text x="32" y="564">{{ t('map.insetMatsu') }}</text>
      </g>
      <path v-for="p in paths" :key="p.i" :d="p.d" :fill="fill(p.i)" :fill-opacity="opacity?.(p.i)??1" class="county" :class="{chosen:p.i===selected}"
        tabindex="0" role="button" :aria-label="describe(p.i)" :aria-pressed="p.i===selected"
        @mouseenter="emit('hover',p.i)" @mouseleave="emit('hover',null);leave()" @focus="emit('hover',p.i);preview($event,p.i)" @blur="emit('hover',null);leave()"
        @pointermove="$event.pointerType==='mouse'&&preview($event,p.i)"
        @click="pin($event,p.i)" @keydown.enter.prevent="pin($event,p.i)" @keydown.space.prevent="pin($event,p.i)">
        <title>{{ describe(p.i) }}</title>
      </path>
      <g v-for="l in labels" :key="l.i" class="map-label">
        <template v-if="l.dx||l.dy"><line :x1="l.x" :y1="l.y" :x2="l.x+l.dx" :y2="l.y+l.dy"/><circle :cx="l.x" :cy="l.y" r="1.6"/></template>
        <text :x="l.x+l.dx" :y="l.y+l.dy" text-anchor="middle" dominant-baseline="central">{{ l.name }}</text>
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
        <button v-for="(c,i) in counties" :key="c" type="button" class="min-h-11 rounded-lg border-2 bg-secondary px-1 text-sm" :style="{borderColor:fill(i)}" @click="emit('select',i)">{{ c }}</button>
      </div>
    </div>
    <Transition enter-from-class="opacity-0 scale-95" leave-to-class="opacity-0 scale-95">
      <div v-if="paths.length&&active!==null" ref="card" data-testid="county-card" :role="pinned?'dialog':'tooltip'" :aria-label="t('map.cardLabel',{county:counties[active]})" :tabindex="pinned?-1:undefined"
        class="z-20 max-w-[calc(100%-16px)] rounded-xl border border-border/70 bg-card/85 p-3 text-card-foreground shadow-xl shadow-black/40 backdrop-blur-md tabular-nums transition-[opacity,scale] duration-150 motion-reduce:transition-none"
        :class="pinned?'pointer-events-auto w-80 overflow-y-auto':'pointer-events-none w-64'" :style="floatingStyles">
        <CountyFloatCard v-model:lens="lens" :index="active" :pinned="pinned" :lens-control="lensControl" @details="details" />
      </div>
    </Transition>
    <CountySheet v-model:open="sheetOpen" v-model:lens="lens" :index="sheetIndex" :lens-control="lensControl" @details="details" @close-focus="sheetClosed" />
  </div>
</template>
