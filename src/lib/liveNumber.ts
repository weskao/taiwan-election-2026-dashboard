export function canAnimateUpdate(previous:number,target:number,visible:boolean,enabled:boolean){
 return visible&&enabled&&Number.isFinite(previous)&&Number.isFinite(target)&&previous!==target
}
export function interpolateNumber(from:number,to:number,progress:number){
 const p=Math.max(0,Math.min(1,progress))
 return p===1?to:from+(to-from)*(1-Math.pow(1-p,3))
}
