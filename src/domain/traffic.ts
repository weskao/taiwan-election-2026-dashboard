export type TrafficMetrics={online:number;totalVisits:number;updatedAt:number}
export function validMetrics(value:unknown):TrafficMetrics|undefined{
 if(!value||typeof value!=='object')return
 const v=value as TrafficMetrics
 if(![v.online,v.totalVisits,v.updatedAt].every(n=>Number.isSafeInteger(n)&&n>=0)||v.online>v.totalVisits)return
 return {online:v.online,totalVisits:v.totalVisits,updatedAt:v.updatedAt}
}
