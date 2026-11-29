// Parses one CEC mayor result fragment (vote.cec.gov.tw …/TC/{code}000000000000.html).
// Plain string/regex parsing so it runs in node tests; this is the trust boundary for live data.
import type {Mayor,CouncilCandidateStatus} from '../domain/model'

type Candidate={name:string;party:number;votes:number;rate:number}
const text=(html:string)=>html.replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim()
const safe=(s:string)=>s.replace(/[<>&"']/g,'').trim()

export function partyIndex(name:string){
 const s=name.replaceAll('台','臺').trim()
 return s==='民主進步黨'?0:s==='中國國民黨'?1:s==='臺灣民眾黨'?2:3
}

function candidate(row:string):Candidate&{elected:boolean}{
 const elected=[...row.matchAll(/<td([^>]*)>([\s\S]*?)<\/td>/gi)].some(m=>/class="electmark"/.test(m[1])&&text(m[2])==='◎')
 // CEC added a leading 註記 (electmark) cell in 2026-11; drop it when present.
 const cells=[...row.matchAll(/<td([^>]*)>([\s\S]*?)<\/td>/gi)].filter(m=>!/class="electmark"/.test(m[1])).map(m=>text(m[2]))
 if(cells.length!==6)throw Error('error.cec.cells')
 const [,rawName,,rawVotes,rawRate,partyName]=cells
 const name=safe(rawName),votes=Number(rawVotes.replaceAll(',','')),rate=Number(rawRate)
 if(!name||name.length>30)throw Error('error.cec.name')
 if(!/^\d{1,3}(,\d{3})*$|^\d+$/.test(rawVotes)||!Number.isSafeInteger(votes))throw Error('error.cec.votes')
 if(!/^\d+(\.\d+)?$/.test(rawRate)||rate>100)throw Error('error.cec.rate')
 return {name,party:partyIndex(partyName),votes,rate,elected}
}

export function parseCecMayor(html:string,county:string):Mayor{
 const title=text(/<b>([\s\S]*?)<\/b>/i.exec(html)?.[1]??'')
 // Guards against a code/order mistake mapping one county's page onto another.
 if(title.split(' ')[0]!==county)throw Error('error.cec.county')
 const stations=/已送投票所數\/總投票所數:\s*(\d+)\s*\/\s*(\d+)/.exec(html)
 if(!stations)throw Error('error.cec.stations')
 const sent=Number(stations[1]),total=Number(stations[2])
 if(sent>total)throw Error('error.cec.progress')
 const body=/<tbody[^>]*>([\s\S]*?)<\/tbody>/i.exec(html)?.[1]
 if(!body)throw Error('error.cec.table')
 const list=[...body.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map(m=>candidate(m[1])).sort((a,b)=>b.votes-a.votes)
 if(!list.length)throw Error('error.cec.none')
 const [a,b={name:'—',party:3,votes:0,rate:0}]=list
 // Counting completion alone never certifies a winner; keep the explicit mark independently.
 const complete=total>0&&sent===total&&a.votes>b.votes?1:0
 const race:Mayor=[a.name,a.party,a.votes,a.rate,b.name,b.party,b.votes,b.rate,complete]
 if(complete&&a.elected&&list.filter(p=>p.elected).length===1)race.push(1)
 return race
}

export type CouncilCandidate=Candidate&{number:number;partyLabel:string;status:CouncilCandidateStatus}
export type CouncilResult={seats:number;sent:number;total:number;people:CouncilCandidate[];marked:boolean}
export function parseCecCouncil(html:string,county:string,district:number):CouncilResult{
 const title=text(/<b>([\s\S]*?)<\/b>/i.exec(html)?.[1]??'').replaceAll('台','臺')
 if(!title.startsWith(county.replaceAll('台','臺')+' ')||!new RegExp('第\\s*'+district+'\\s*選舉區').test(title)||!title.includes('議員'))throw Error('error.cec.county')
 const plain=text(html)
 const seats=Number(/應選人數\s*[:：]\s*(\d+)/.exec(plain)?.[1])
 const stations=/已送投票所數\s*\/\s*總投票所數\s*[:：]\s*(\d+)\s*\/\s*(\d+)/.exec(plain)
 if(!Number.isSafeInteger(seats)||seats<1||!stations)throw Error('error.cec.stations')
 const sent=Number(stations[1]),total=Number(stations[2])
 if(total<1||sent>total)throw Error('error.cec.progress')
 const body=/<tbody[^>]*>([\s\S]*?)<\/tbody>/i.exec(html)?.[1]
 if(!body)throw Error('error.cec.table')
 const rows=[...body.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map(m=>[...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(c=>text(c[1])))
 const marked=rows.some(c=>c.length===7)
 const people=rows.map((cells):CouncilCandidate=>{
  if(cells.length!==6&&cells.length!==7)throw Error('error.cec.cells')
  const mark=cells.length===7?cells.shift():''
  const [num,rawName,,rawVotes,rawRate,partyLabel]=cells
  const number=Number(num),name=safe(rawName),votes=Number(rawVotes.replaceAll(',','')),rate=Number(rawRate)
  if(!Number.isSafeInteger(number)||number<1||!name||name.length>30)throw Error('error.cec.name')
  if(!/^\d{1,3}(,\d{3})*$|^\d+$/.test(rawVotes)||!Number.isSafeInteger(votes))throw Error('error.cec.votes')
  if(!/^\d+(\.\d+)?$/.test(rawRate)||rate>100)throw Error('error.cec.rate')
  const status=mark==='◎'?'elected':mark==='●'?'reserved':mark==='?'?'tie':mark==='-'?'displaced':mark==='＜'||mark==='<'?'belowMinimum':'pending'
  return {number,name,party:partyIndex(partyLabel),partyLabel:safe(partyLabel),votes,rate,status}
 })
 if(!people.length||new Set(people.map(p=>p.number)).size!==people.length||people.filter(p=>p.status==='elected'||p.status==='reserved').length>seats)throw Error('error.cec.none')
 return {seats,sent,total,people:people.sort((a,b)=>b.votes-a.votes),marked}
}
