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
export function createFrameQueue(requestFrame:(run:FrameRequestCallback)=>number,cancelFrame:(id:number)=>void){
 let frame:number|undefined
 const callbacks=new Set<FrameRequestCallback>()
 function flush(time:number){
  frame=undefined
  const batch=[...callbacks]
  for(const callback of batch)if(callbacks.delete(callback))callback(time)
 }
 return {request(callback:FrameRequestCallback){
  callbacks.add(callback)
  if(frame===undefined)frame=requestFrame(flush)
  return ()=>{
   callbacks.delete(callback)
   if(!callbacks.size&&frame!==undefined){cancelFrame(frame);frame=undefined}
  }
 }}
}
export const animationFrames=createFrameQueue(fn=>requestAnimationFrame(fn),id=>cancelAnimationFrame(id))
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

// Persistent visibility is shared by live counters; one observer, no per-frame geometry reads.
const visibleCounters=new Map<Element,(visible:boolean)=>void>()
let counterObserver:IntersectionObserver|undefined
export function observeCounterVisibility(element:Element,update:(visible:boolean)=>void){
 if(typeof IntersectionObserver==='undefined')return ()=>{}
 if(!counterObserver){
  const observer=new IntersectionObserver(entries=>{
   if(counterObserver!==observer)return
   for(const entry of entries)visibleCounters.get(entry.target)?.(entry.isIntersecting)
  })
  counterObserver=observer
 }
 visibleCounters.set(element,update)
 counterObserver.observe(element)
 return ()=>{
  if(visibleCounters.get(element)!==update)return
  visibleCounters.delete(element)
  counterObserver?.unobserve(element)
  if(!visibleCounters.size){counterObserver?.disconnect();counterObserver=undefined}
 }
}
