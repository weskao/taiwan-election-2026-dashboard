export function nextVisit(lastSeen,now){
 const elapsed=typeof lastSeen==='number'?now-lastSeen:Infinity
 return {write:elapsed>=60000,increment:elapsed>=1800000}
}
