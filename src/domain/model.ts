export type Row = [string,number,number[],number[],string,number,string,number,number]
// Slot 8 is counting completion; optional slot 9 is the validated CEC elected mark.
export type Mayor = [string,number,number,number,string,number,number,number,number,1?]
export type CandidateResult='elected'|'reserved'|'complete'|'leading'
export const isMayorCandidateName=(name:string|undefined)=>!!name&&name!=='—'
export const hasMayorCandidates=(race:Mayor|undefined)=>isMayorCandidateName(race?.[0])||isMayorCandidateName(race?.[4])
export function mayorCandidateResult(race:Mayor):CandidateResult|undefined {
 if(!hasMayorCandidates(race))return
 return race[9]===1?'elected':race[8]===1?'complete':race[2]>race[6]&&race[2]>0?'leading':undefined
}
export type CouncilCandidateStatus='elected'|'reserved'|'pending'|'notElected'|'tie'|'displaced'|'belowMinimum'
export type Person = [string,string,string,number,number|null,number|null,string,string?,CouncilCandidateStatus?]
export type Snapshot = {rows:Row[];mayors:Mayor[];people:Person[]}
export type Mode = 2|3
export const sum=(a:readonly number[])=>a.reduce((x,y)=>x+y,0)
export function seatCounts(row:Row,mode:Mode):number[]{
 const a=row[mode],seats=row[1]
 if(!Number.isInteger(seats)||seats<=0||a.length!==4||a.some(n=>!Number.isInteger(n)||n<0)||sum(a)>seats)throw Error('Invalid seat counts')
 if(row[2].some((n,i)=>n>row[3][i]))throw Error('Confirmed seats exceed projected seats')
 return [...a,seats-sum(a)]
}
export function totals(rows:Row[],mode:Mode){
 const counts=[0,0,0,0,0]
 for(const row of rows)seatCounts(row,mode).forEach((n,i)=>{counts[i]+=n})
 return counts
}
export function validInterval(n:number){return Number.isInteger(n)&&(n===0||(n>=30&&n<=3600))}
export function mayorSeatCounts(races:readonly Mayor[],mode:Mode):number[]{
 const counts=[0,0,0,0,0]
 for(const race of races){
  if(!hasMayorCandidates(race)){counts[4]++;continue}
  const party=race[1]
  if(!Number.isInteger(party)||party<0||party>3||(race[8]!==0&&race[8]!==1))throw Error('Invalid mayoral classification')
  counts[mode===2&&race[8]!==1?4:party]++
 }
 return counts
}
// Largest category (including 4 = pending) for map colouring; a tie returns 4 so the map never picks a side.
export function majorityParty(seats:readonly number[]):number{const max=Math.max(...seats);return seats.filter(n=>n===max).length>1?4:seats.indexOf(max)}
// Overview lens shared by the floating card, bottom sheet and county detail; synced to ?lens=.
export type Lens='all'|'council'|'mayor'
export const isLens=(v:unknown):v is Lens=>v==='all'||v==='council'||v==='mayor'

export function pageWindow<T>(rows:readonly T[],requested:number,size:number){
 const pages=Math.max(1,Math.ceil(rows.length/size))
 const page=Math.min(pages,Math.max(1,requested))
 return {page,pages,items:rows.slice((page-1)*size,page*size)}
}
export function shouldAutoRefresh(interval:number,next:number,clock:number,busy:boolean,hidden:boolean){
 return interval>0&&next<=clock&&!busy&&!hidden
}
