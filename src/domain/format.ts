export const pct=(v:number,t:number)=>t?(v/t*100).toFixed(1)+'%':'—'
export const fmt=(n:number|null)=>n===null?'—':n.toLocaleString('zh-TW')
export const now=()=>new Date().toLocaleString('zh-TW',{timeZone:'Asia/Taipei',hour12:false})
export const hhmm=(t:number)=>new Date(t).toLocaleTimeString('zh-TW',{timeZone:'Asia/Taipei',hour12:false,hour:'2-digit',minute:'2-digit'})
// 60 → 「1 分鐘」, 90 → 「90 秒」: whole minutes read as minutes.
export const intervalText=(n:number)=>n%60===0?n/60+' 分鐘':n+' 秒'
export const timeOf=(t:number)=>new Date(t).toLocaleTimeString('zh-TW')
// Errors look like「縣市：原因」; identical reasons collapse into one entry with a（N 項）count.
export function summarize(errors:string[]){
 const reason=(e:string)=>e.replace(/^[^：]+：(Error: )?/,'')
 return [...new Map(errors.map(e=>[reason(e),e])).entries()].slice(0,4).map(([r,e])=>{const n=errors.filter(x=>reason(x)===r).length;return n>1?r+'（'+n+' 項）':e}).join('；')
}
export const toCsv=(lines:readonly (readonly (string|number|null)[])[])=>'﻿'+lines.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')
// CEC has no elected marker while counting; "complete" only means every polling station reported.
export const mayorStatus=(complete:number)=>complete?'開票完成・最高票':'領先／開票中'
