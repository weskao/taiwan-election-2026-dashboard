export type TrafficMetrics={online:number;totalVisits:number;updatedAt:number}
// Only the published production site counts; dev servers, previews and other paths never do.
export function countsTraffic(prod:boolean,href:string){
 const url=new URL(href)
 return prod&&url.origin==='https://weskao.github.io'&&url.pathname.startsWith('/taiwan-election-2026-dashboard/')
}
export function validMetrics(value:unknown):TrafficMetrics|undefined{
 if(!value||typeof value!=='object')return
 const v=value as TrafficMetrics
 if(![v.online,v.totalVisits,v.updatedAt].every(n=>Number.isSafeInteger(n)&&n>=0)||v.online>v.totalVisits)return
 return {online:v.online,totalVisits:v.totalVisits,updatedAt:v.updatedAt}
}
