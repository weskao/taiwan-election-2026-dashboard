// A single preference signal; scopes subscribe without creating a Vue watcher per element.
export function createMotionPolicy(initial:boolean){
 let enabled=initial
 const listeners=new Set<(enabled:boolean)=>void>()
 return {
  get enabled(){return enabled},
  setEnabled(next:boolean){
   if(enabled===next)return
   enabled=next
   for(const listener of [...listeners])if(listeners.has(listener))listener(enabled)
  },
  subscribe(listener:(enabled:boolean)=>void){
   const registration=(value:boolean)=>listener(value)
   listeners.add(registration)
   try{registration(enabled)}catch(error){listeners.delete(registration);throw error}
   return ()=>{listeners.delete(registration)}
  }
 }
}
export type MotionPolicy=ReturnType<typeof createMotionPolicy>
export type MotionState={readonly enabled:boolean;readonly visible:boolean;readonly allowed:boolean}
export function createMotionScope(policy:MotionPolicy,observe:(change:(visible:boolean)=>void)=>()=>void,onChange:(state:MotionState)=>void){
 let visible=false,disposed=false
 const state={get enabled(){return policy.enabled},get visible(){return visible},get allowed(){return !disposed&&visible&&policy.enabled}}
 const stop=policy.subscribe(()=>{if(!disposed)onChange(state)})
 let unobserve:()=>void
 try{unobserve=observe(next=>{if(!disposed&&next!==visible){visible=next;onChange(state)}})}
 catch(error){disposed=true;visible=false;stop();throw error}
 return {get enabled(){return state.enabled},get visible(){return state.visible},get allowed(){return state.allowed},dispose(){if(disposed)return;disposed=true;visible=false;stop();unobserve()}}
}
