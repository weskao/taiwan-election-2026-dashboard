const formatters=new Map<string,Intl.NumberFormat>()
export function numberFormatter(locale:string,digits?:number){
 const key=locale+':'+(digits??'default')
 let formatter=formatters.get(key)
 if(!formatter){
  formatter=new Intl.NumberFormat(locale,digits===undefined?undefined:{minimumFractionDigits:digits,maximumFractionDigits:digits})
  if(formatters.size>=32)formatters.clear()
  formatters.set(key,formatter)
 }
 return formatter
}
