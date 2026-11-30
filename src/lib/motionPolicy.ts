// A single preference signal; scopes subscribe without creating a Vue watcher per element.
export function createMotionPolicy(initial:boolean){
 let enabled=initial
 const listeners=new Set<(enabled:boolean)=>void>()
 return {
  get enabled(){return enabled},
  setEnabled(next:boolean){
   if(enabled===next)return
   enabled=next
   for(const listener of listeners)listener(enabled)
  },
  subscribe(listener:(enabled:boolean)=>void){
   listeners.add(listener);listener(enabled)
   return ()=>{listeners.delete(listener)}
  }
 }
}
export type MotionPolicy=ReturnType<typeof createMotionPolicy>
export type MotionState={readonly enabled:boolean;readonly visible:boolean;readonly allowed:boolean}
export function createMotionScope(policy:MotionPolicy,observe:(change:(visible:boolean)=>void)=>()=>void,onChange:(state:MotionState)=>void){
 let visible=false
 const state={get enabled(){return policy.enabled},get visible(){return visible},get allowed(){return visible&&policy.enabled}}
 const stop=policy.subscribe(()=>onChange(state))
 const unobserve=observe(next=>{if(next!==visible){visible=next;onChange(state)}})
 return {get enabled(){return state.enabled},get visible(){return state.visible},get allowed(){return state.allowed},dispose(){stop();unobserve()}}
}
