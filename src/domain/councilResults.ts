import type {Person} from './model'
import type {CouncilResult} from '../services/cecMayor'
export const isElected=(p:CouncilResult['people'][number])=>p.status==='elected'||p.status==='reserved'
// Missing districts remain pending. Do not estimate winners from vote ranks.
export function aggregateCouncil(results:readonly CouncilResult[],totalSeats:number):number[]{
 if(results.reduce((n,r)=>n+r.seats,0)>totalSeats)throw Error('Invalid official district seat total')
 const counts=[0,0,0,0]
 for(const r of results)if(r.sent===r.total&&r.marked)for(const p of r.people)if(isElected(p))counts[p.party]++
 return counts
}

 // Reuse immutable results when the official content has not changed.
export function reconcileCouncilResult(previous:CouncilResult|undefined,next:CouncilResult):CouncilResult{
 if(!previous||previous.seats!==next.seats||previous.sent!==next.sent||previous.total!==next.total||previous.marked!==next.marked||previous.people.length!==next.people.length)return next
 return previous.people.every((p,i)=>{
  const n=next.people[i]
  return p.number===n.number&&p.name===n.name&&p.party===n.party&&p.partyLabel===n.partyLabel&&p.votes===n.votes&&p.rate===n.rate&&p.status===n.status
 })?previous:next
}

 // Compare votes only within a single district; never imply an official election mark.
export function districtVoteLeaders(districts:readonly {district:number;result:CouncilResult}[],district:number){
 const people=districts.find(d=>d.district===district)?.result.people??[]
 const best:CouncilResult['people']=[]
 const before=(a:CouncilResult['people'][number],b:CouncilResult['people'][number])=>a.votes>b.votes||(a.votes===b.votes&&a.number<b.number)
 for(const person of people){if(!best[0]||before(person,best[0])){best.unshift(person);if(best.length>2)best.pop()}else if(!best[1]||before(person,best[1]))best[1]=person}
 return best
}

/** A progress-only district observation must not invalidate the directory's index. */
export function reconcilePeopleRows(previous:Person[],next:Person[]):Person[]{
 let changed=previous.length!==next.length
 const rows=next.map((row,i)=>{
  const old=previous[i]
  if(old&&old.length===row.length&&row.every((value,j)=>Object.is(value,old[j])))return old
  changed=true
  return row
 })
 return changed?rows:previous
}
