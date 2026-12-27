import {currentLocale,t} from '@/i18n'
import {numberFormatter} from './numberFormat'
export const pct=(v:number,t:number)=>t?(v/t*100).toFixed(1)+'%':'—'
export const fmt=(n:number|null)=>n===null?'—':numberFormatter(currentLocale()).format(n)
export const now=()=>new Date().toLocaleString(currentLocale(),{timeZone:'Asia/Taipei',hour12:false})
export const hhmm=(ms:number)=>new Date(ms).toLocaleTimeString(currentLocale(),{timeZone:'Asia/Taipei',hour12:false,hour:'2-digit',minute:'2-digit'})
// Whole minutes use minute units.
export const intervalText=(n:number)=>n%3600===0?t('countdown.hours',{n:n/3600}):n%60===0?t('countdown.minutes',{n:n/60}):t('countdown.seconds',{n})
export const timeOf=(t:number)=>new Date(t).toLocaleTimeString(currentLocale())
export const dateTimeOf=(t:number)=>new Date(t).toLocaleString(currentLocale(),{timeZone:'Asia/Taipei',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
// Identical reasons collapse into one entry with a count; at most 4 entries are shown.
export function summarize(errors:{county:string;reason:string}[]){
 const count=new Map<string,number>()
 for(const e of errors)count.set(e.reason,(count.get(e.reason)??0)+1)
 return [...count].slice(0,4).map(([reason,n])=>n>1?t('error.summary.many',{reason,n}):t('error.summary.one',{county:errors.find(e=>e.reason===reason)!.county,reason})).join(t('error.summary.separator'))
}
// CEC has no elected marker while counting; "complete" only means every polling station reported.
export const mayorStatus=(complete:number)=>t(complete?'mayor.status.done':'mayor.status.leading')

export const fullDateTimeOf=(ms:number)=>new Date(ms).toLocaleString(currentLocale(),{timeZone:'Asia/Taipei',hour12:false})

// Compact dates identify the newest observation, not the time the browser checked.
export const observationDateOf=(ms:number)=>new Date(ms).toLocaleDateString(currentLocale(),{timeZone:'Asia/Taipei',month:currentLocale()==='zh-TW'?'2-digit':'short',day:currentLocale()==='zh-TW'?'2-digit':'numeric'})
