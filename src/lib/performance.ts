export function latestTask<T>(schedule:(run:()=>void)=>void,run:(value:T)=>void){
 let pending=false,latest:T
 return (value:T)=>{
  latest=value
  if(pending)return
  pending=true
  schedule(()=>{pending=false;run(latest)})
 }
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
