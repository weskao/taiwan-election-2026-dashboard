import type {Mayor} from './model'

type Cell=string|number|null
type Row=readonly Cell[]

// Quoting preserves CSV structure, but spreadsheets can still interpret a quoted text cell.
const spreadsheetText=/^[\t\r\n]|^[\s\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f]*[=+\-@＝＋－＠]/u
export function toCsv(lines:readonly Row[]){
 return '\uFEFF'+lines.map(row=>row.map(value=>{
  const text=typeof value==='string'&&spreadsheetText.test(value)?"'"+value:String(value??'')
  return '"'+text.replaceAll('"','""')+'"'
 }).join(',')).join('\r\n')
}

const taipeiDateTime=new Intl.DateTimeFormat('en-US',{
 timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',
 hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',timeZoneName:'longOffset'
})
export function observedTaipeiTime(time:number){
 if(!Number.isFinite(time)||time<=0)return null
 const {year,month,day,hour,minute,second,timeZoneName}=Object.fromEntries(
  taipeiDateTime.formatToParts(time).map(({type,value})=>[type,value])
 )
 return `${year}-${month}-${day}T${hour}:${minute}:${second}${timeZoneName.slice(3)}`
}

export function exportFreshness(time:number,state:string,online:boolean){
 if(!Number.isFinite(time)||time<=0)return 'unavailable'
 if(!online)return 'offline'
 if(state==='status.failed')return 'refreshFailed'
 if(state==='status.cached')return 'cached'
 return 'available'
}

function mayorCandidateCells(name:string,party:number,votes:number,rate:number,partyLabel:(party:number)=>string):Cell[]{
 return name&&name!=='—'?[name,partyLabel(party),votes,rate]:[null,null,null,null]
}
export function mayorExportCells(race:Mayor,observed:boolean,partyLabel:(party:number)=>string){
 if(!observed)return {values:Array<Cell>(8).fill(null),status:'unavailable'} as const
 const values=[
  ...mayorCandidateCells(race[0],race[1],race[2],race[3],partyLabel),
  ...mayorCandidateCells(race[4],race[5],race[6],race[7],partyLabel)
 ]
 return {values,status:race[9]===1&&race[8]===1?'elected':race[8]===1?'counted':'counting'} as const
}

export function withCsvProvenance(header:Row,provenanceHeader:Row,rows:readonly (readonly [Row,Row])[],whenEmpty?:Row){
 return [[...header,...provenanceHeader],
  ...rows.map(([row,provenance])=>[...row,...provenance]),
  ...(!rows.length&&whenEmpty?[[...Array<Cell>(header.length).fill(null),...whenEmpty]]:[])]
}
