import type {Person} from './model'
const normalizeSearch=(value:string)=>value.trim().replaceAll('台','臺').toLowerCase()
export function indexPeople(rows:readonly Person[],sort:string,locale:string,aliases?:(person:Person)=>string[]){
 const collator=new Intl.Collator(locale)
 return [...rows].sort((a,b)=>sort==='vote'?(b[4]??-1)-(a[4]??-1):sort==='rate'?(b[5]??-1)-(a[5]??-1):collator.compare(a[0],b[0])||collator.compare(a[1],b[1])).map(person=>({person,search:normalizeSearch([person[0],person[1],person[2],...(aliases?.(person)??[])].join(' '))}))
}
export type PeopleStatus='all'|'elected'|'unsuccessful'|'pending'
function matchesStatus(person:Person,status:PeopleStatus){
 const code=person[8],elected=code==='elected'||code==='reserved'
 const unsuccessful=code==='notElected'||code==='displaced'||code==='belowMinimum'
 return status==='all'||(status==='elected'?elected:status==='unsuccessful'?unsuccessful:!elected&&!unsuccessful)
}
export function parsePageNumber(input:string,pages:number):number|null{
 const value=input.trim()
 if(!/^\d+$/.test(value))return null
 const n=Number(value)
 return Number.isSafeInteger(n)&&n>=1&&n<=pages?n:null
}
export function filterPeople(entries:ReturnType<typeof indexPeople>,query:string,county:string,party:string,status:PeopleStatus='all'){
 const search=normalizeSearch(query),selectedParty=+party
 return entries.filter(({person,search:text})=>(county==='all'||person[0]===county)&&(party==='all'||person[3]===selectedParty)&&(!search||text.includes(search))&&matchesStatus(person,status)).map(({person})=>person)
}
