export type TrafficMetrics={online:number;totalVisits:number;updatedAt:number}
type TrafficDeployment={production:boolean;href:string;configured:boolean}
type TrafficConsent={releaseApproved:boolean;optedIn:boolean}

// A future release must verify notices, retention and deployment settings and wire
// an affirmative user choice before enabling this optional integration.
export const trafficReleasePolicy:Readonly<TrafficConsent>=Object.freeze({
 releaseApproved:false,
 optedIn:false,
})
// Only the published production site counts; dev servers, previews and other paths never do.
export function countsTraffic(prod:boolean,href:string){
 if(!prod)return false
 try{
  const url=new URL(href)
  return url.origin==='https://weskao.github.io'&&url.pathname.startsWith('/taiwan-election-2026-dashboard/')
 }catch{return false}
}
export function shouldCollectTraffic(deployment:TrafficDeployment,consent:TrafficConsent){
 return consent.releaseApproved===true&&consent.optedIn===true&&deployment.configured
  &&countsTraffic(deployment.production,deployment.href)
}
export function validMetrics(value:unknown):TrafficMetrics|undefined{
 if(!value||typeof value!=='object')return
 const v=value as TrafficMetrics
 if(![v.online,v.totalVisits,v.updatedAt].every(n=>Number.isSafeInteger(n)&&n>=0)||v.online>v.totalVisits)return
 return {online:v.online,totalVisits:v.totalVisits,updatedAt:v.updatedAt}
}
