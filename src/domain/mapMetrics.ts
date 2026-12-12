import {hasMayorCandidates,seatCounts,type Row,type Mayor,type Mode} from './model.ts'
export const metricKeys=['mayorRate','mayorMargin','mayorComplete','dppShare','kmtShare','tppShare','otherShare','councilLargest','councilConfirmed','councilPending'] as const
export type Metric=typeof metricKeys[number]
export function metricValue(metric:Metric,row:Row,mayor:Mayor,mode:Mode):number|null{
 if((metric==='mayorComplete'||metric==='mayorRate'||metric==='mayorMargin')&&!hasMayorCandidates(mayor))return null
 if(metric==='mayorComplete')return mayor[8]*100
 if(metric==='mayorRate'||metric==='mayorMargin')return mayor[2]+mayor[6]===0?null:metric==='mayorRate'?mayor[3]:Math.max(0,mayor[3]-mayor[7])
 const seats=seatCounts(row,mode)
 const i=['dppShare','kmtShare','tppShare','otherShare'].indexOf(metric)
 const count=i>=0?seats[i]:metric==='councilLargest'?Math.max(...seats.slice(0,4)):metric==='councilConfirmed'?row[2].reduce((a,b)=>a+b,0):seats[4]
 return count/row[1]*100
}
export function metricColor(value:number|null,max:number,high:string){
 if(value===null)return '#a69b90'
 const p=Math.max(0,Math.min(1,value/max)),low='#42363a'
 return '#'+[1,3,5].map(i=>Math.round(parseInt(low.slice(i,i+2),16)*(1-p)+parseInt(high.slice(i,i+2),16)*p).toString(16).padStart(2,'0')).join('')
}
