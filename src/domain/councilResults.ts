import type {CouncilResult} from '../services/cecMayor'
export const isElected=(p:CouncilResult['people'][number])=>p.status==='elected'||p.status==='reserved'
// Missing districts remain pending. Do not estimate winners from vote ranks.
export function aggregateCouncil(results:readonly CouncilResult[],totalSeats:number):number[]{
 if(results.reduce((n,r)=>n+r.seats,0)>totalSeats)throw Error('Invalid official district seat total')
 const counts=[0,0,0,0]
 for(const r of results)if(r.sent===r.total&&r.marked)for(const p of r.people)if(isElected(p))counts[p.party]++
 return counts
}
