// Parses one CEC mayor result fragment (vote.cec.gov.tw …/TC/{code}000000000000.html).
// Plain string/regex parsing so it runs in node tests; this is the trust boundary for live data.
import type {Mayor} from '../domain/model'

type Candidate={name:string;party:number;votes:number;rate:number}
const text=(html:string)=>html.replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim()
const safe=(s:string)=>s.replace(/[<>&"']/g,'').trim()

export function partyIndex(name:string){
 const s=name.replaceAll('台','臺').trim()
 return s==='民主進步黨'?0:s==='中國國民黨'?1:s==='臺灣民眾黨'?2:3
}

function candidate(row:string):Candidate{
 const cells=[...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(m=>text(m[1]))
 if(cells.length!==6)throw Error('候選人欄位數不符')
 const [,rawName,,rawVotes,rawRate,partyName]=cells
 const name=safe(rawName),votes=Number(rawVotes.replaceAll(',','')),rate=Number(rawRate)
 if(!name||name.length>30)throw Error('候選人姓名無效')
 if(!/^\d{1,3}(,\d{3})*$|^\d+$/.test(rawVotes)||!Number.isSafeInteger(votes))throw Error('得票數無效')
 if(!/^\d+(\.\d+)?$/.test(rawRate)||rate>100)throw Error('得票率無效')
 return {name,party:partyIndex(partyName),votes,rate}
}

export function parseCecMayor(html:string,county:string):Mayor{
 const title=text(/<b>([\s\S]*?)<\/b>/i.exec(html)?.[1]??'')
 // Guards against a code/order mistake mapping one county's page onto another.
 if(title.split(' ')[0]!==county)throw Error('頁面縣市不符')
 const stations=/已送投票所數\/總投票所數:\s*(\d+)\s*\/\s*(\d+)/.exec(html)
 if(!stations)throw Error('找不到投票所進度')
 const sent=Number(stations[1]),total=Number(stations[2])
 if(sent>total)throw Error('投票所進度不一致')
 const body=/<tbody[^>]*>([\s\S]*?)<\/tbody>/i.exec(html)?.[1]
 if(!body)throw Error('找不到候選人表格')
 const list=[...body.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map(m=>candidate(m[1])).sort((a,b)=>b.votes-a.votes)
 if(!list.length)throw Error('沒有候選人資料')
 const [a,b={name:'—',party:3,votes:0,rate:0}]=list
 // No elected marker exists while counting: "complete" means every station reported and the top vote is not tied.
 const complete=total>0&&sent===total&&a.votes>b.votes?1:0
 return [a.name,a.party,a.votes,a.rate,b.name,b.party,b.votes,b.rate,complete]
}
