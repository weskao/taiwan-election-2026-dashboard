export function canAnimateUpdate(previous:number,target:number,visible:boolean,enabled:boolean){
 return visible&&enabled&&Number.isFinite(previous)&&Number.isFinite(target)&&previous!==target
}
export function interpolateNumber(from:number,to:number,progress:number){
 const p=Math.max(0,Math.min(1,progress))
 return p===1?to:from+(to-from)*(1-Math.pow(1-p,3))
}

export function rankOffset(previous:number,next:number,visible:boolean,enabled:boolean){
 return visible&&enabled?Math.sign(previous-next)*8:0
}

export function shouldCue(scope:unknown,previousScope:unknown,value:unknown,previousValue:unknown,visible:boolean,enabled:boolean){
 return visible&&enabled&&Object.is(scope,previousScope)&&!Object.is(value,previousValue)
}

export type RevealState='waiting'|'entered'|'settled'
export function nextRevealState(state:RevealState,enabled:boolean,hidden:boolean,entered:boolean):RevealState{
 if(state==='settled'||!enabled||hidden)return 'settled'
 return entered?'entered':state
}
