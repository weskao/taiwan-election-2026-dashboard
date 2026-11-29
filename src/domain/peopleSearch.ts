import type {Person} from './model'
export function indexPeople(rows:readonly Person[],sort:string,locale:string){
 const collator=new Intl.Collator(locale)
 return [...rows].sort((a,b)=>sort==='vote'?(b[4]??-1)-(a[4]??-1):sort==='rate'?(b[5]??-1)-(a[5]??-1):collator.compare(a[0],b[0])||collator.compare(a[1],b[1])).map(person=>({person,search:[person[0],person[1],person[2]].join(' ')}))
}
export function filterPeople(entries:ReturnType<typeof indexPeople>,query:string,county:string,party:string){
 const search=query.trim(),selectedParty=+party
 return entries.filter(({person,search:text})=>(county==='all'||person[0]===county)&&(party==='all'||person[3]===selectedParty)&&(!search||text.includes(search))).map(({person})=>person)
}
