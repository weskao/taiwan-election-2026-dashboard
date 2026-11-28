import {toCsv} from '@/domain/format'
export function downloadCsv(name:string,lines:readonly (readonly (string|number|null)[])[]){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([toCsv(lines)],{type:'text/csv;charset=utf-8'}))
 a.download=name
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
