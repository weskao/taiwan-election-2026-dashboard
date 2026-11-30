export function latestTask<T>(schedule:(run:()=>void)=>void,run:(value:T)=>void){
 let pending=false,latest:T,generation=0
 function flush(){
  if(!pending)return
  pending=false;generation++;run(latest)
 }
 function enqueue(value:T){
  latest=value
  if(pending)return
  pending=true
  const ticket=++generation
  schedule(()=>{if(ticket===generation)flush()})
 }
 return Object.assign(enqueue,{flush})
}
export function createFrameQueue(requestFrame:(run:FrameRequestCallback)=>number,cancelFrame:(id:number)=>void,minimumInterval=()=>0){
 let frame:number|undefined,lastPaint:number|undefined
 let generation=0
 const callbacks=new Map<FrameRequestCallback,object>()
 function schedule(){
  if(frame!==undefined||!callbacks.size)return
  const ticket=++generation
  frame=requestFrame(time=>{if(ticket===generation&&frame!==undefined)flush(time)})
 }
 function flush(time:number){
  frame=undefined
  if(lastPaint!==undefined&&time-lastPaint<minimumInterval()){schedule();return}
  lastPaint=time
  for(const [callback,registration] of [...callbacks])if(callbacks.get(callback)===registration){callbacks.delete(callback);callback(time)}
  if(!callbacks.size)lastPaint=undefined
  schedule()
 }
 return {request(callback:FrameRequestCallback){
  const registration={}
  callbacks.set(callback,registration);schedule()
  return ()=>{
   if(callbacks.get(callback)!==registration)return
   callbacks.delete(callback)
   if(!callbacks.size){generation++;if(frame!==undefined)cancelFrame(frame);frame=undefined;lastPaint=undefined}
  }
 }}
}
let coarsePointer:MediaQueryList|undefined
// Numeric text needs no 120Hz repaint. Keep mobile near 30fps and desktop near 60fps.
export const animationFrames=createFrameQueue(fn=>requestAnimationFrame(fn),id=>cancelAnimationFrame(id),()=>{
 coarsePointer??=typeof matchMedia==='function'?matchMedia('(pointer: coarse)'):undefined
 return coarsePointer?.matches?30:15
})
export function createVisibleTicker<T>(tick:()=>void,schedule:(run:()=>void)=>T,cancel:(id:T)=>void){
 let timer:T|undefined,generation=0
 return {setVisible(visible:boolean){
  if(!visible){generation++;if(timer!==undefined)cancel(timer);timer=undefined;return}
  if(timer!==undefined)return
  const ticket=++generation
  timer=schedule(()=>{if(ticket===generation)tick()});tick()
 }}
}
export function scheduleIdle(run:()=>void){
 if(typeof requestIdleCallback==='function')requestIdleCallback(run,{timeout:1000})
 else setTimeout(run,0)
}
export function createFirstEntryObserver(create:(callback:IntersectionObserverCallback)=>Pick<IntersectionObserver,'observe'|'unobserve'|'disconnect'>){
 const targets=new Map<Element,()=>void>()
 let observer:ReturnType<typeof create>|undefined
 function remove(target:Element){
  if(!targets.delete(target))return
  observer?.unobserve(target)
  if(!targets.size){observer?.disconnect();observer=undefined}
 }
 return (target:Element,run:()=>void)=>{
  if(!observer){
   const current=create(entries=>{
    if(observer!==current)return
    for(const entry of entries){
     const callback=targets.get(entry.target)
     if(entry.isIntersecting&&callback){remove(entry.target);callback()}
    }
   })
   observer=current
  }
  const registration=()=>run()
  targets.set(target,registration);observer.observe(target)
  return ()=>{if(targets.get(target)===registration)remove(target)}
 }
}
const firstEntry=createFirstEntryObserver(callback=>new IntersectionObserver(callback))
export function onFirstEntry(target:Element,run:()=>void){
 if(typeof IntersectionObserver==='undefined'){run();return ()=>{}}
 return firstEntry(target,run)
}
export function renderBatches<T>(items:readonly T[],size:number,schedule:(run:()=>void)=>()=>void,apply:(batch:T[])=>void){
 if(!Number.isInteger(size)||size<1)throw RangeError('Invalid batch size')
 let offset=0,cancel:undefined|(()=>void),stopped=false
 function step(){
  if(stopped||offset>=items.length)return
  const batch=items.slice(offset,offset+size);offset+=batch.length;apply(batch)
  if(!stopped&&offset<items.length)cancel=schedule(step)
 }
 step()
 return ()=>{stopped=true;cancel?.()}
}
export function prefetchTarget(candidates:readonly string[],loaded:ReadonlySet<string>,hidden:boolean,connection?:{saveData?:boolean;effectiveType?:string}){
 if(hidden||connection?.saveData||['slow-2g','2g'].includes(connection?.effectiveType??''))return
 return candidates.find(path=>!loaded.has(path))
}

// Data expansion must progress even when the browser throttles animation frames.
export function scheduleRenderBatch(run:()=>void){
 const timer=setTimeout(run,0)
 return ()=>clearTimeout(timer)
}

// Shared persistent viewport observation, including multiple subscribers per element.
type CounterVisibility={inside:boolean;listeners:Set<(visible:boolean)=>void>}
const visibleCounters=new Map<Element,CounterVisibility>()
let counterObserver:IntersectionObserver|undefined
let motionSurface:{element:Element}|null=null
function isVisible(element:Element,state:CounterVisibility){return state.inside&&!document.hidden&&(!motionSurface||motionSurface.element.contains(element))}
function notifyVisibility(element:Element,state:CounterVisibility){
 for(const listener of [...state.listeners])if(state.listeners.has(listener))listener(isVisible(element,state))
}
function reportVisibility(){for(const [element,state] of [...visibleCounters])if(visibleCounters.get(element)===state)notifyVisibility(element,state)}
// A modal obscures the dashboard: only its own visible data may animate.
export function restrictMotionTo(surface:Element){
 const registration={element:surface}
 motionSurface=registration;document.documentElement.setAttribute('data-motion-covered','');reportVisibility()
 return ()=>{if(motionSurface===registration){motionSurface=null;document.documentElement.removeAttribute('data-motion-covered');reportVisibility()}}
}
export function observeCounterVisibility(element:Element,update:(visible:boolean)=>void){
 if(typeof IntersectionObserver==='undefined')return ()=>{}
 if(!counterObserver){
  const observer=new IntersectionObserver(entries=>{
   if(counterObserver!==observer)return
   for(const entry of entries){
    if(counterObserver!==observer)return
    const state=visibleCounters.get(entry.target)
    if(!state)continue
    state.inside=entry.isIntersecting
    notifyVisibility(entry.target,state)
   }
  })
  counterObserver=observer
  document.addEventListener('visibilitychange',reportVisibility)
 }
 let state=visibleCounters.get(element)
 if(!state){state={inside:false,listeners:new Set()};visibleCounters.set(element,state);counterObserver.observe(element)}
 const registration=(visible:boolean)=>update(visible)
 state.listeners.add(registration)
 const stop=()=>{
  const current=visibleCounters.get(element)
  if(current!==state||!current.listeners.delete(registration))return
  if(!current.listeners.size){visibleCounters.delete(element);counterObserver?.unobserve(element)}
  if(!visibleCounters.size){counterObserver?.disconnect();counterObserver=undefined;document.removeEventListener('visibilitychange',reportVisibility)}
 }
 try{if(state.inside)registration(isVisible(element,state))}catch(error){stop();throw error}
 return stop
}
