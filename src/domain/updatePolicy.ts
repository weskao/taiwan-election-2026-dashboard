import config from '../../config/sources.json' with {type:'json'}

const localTime=(ms:number)=>new Date(ms+config.election.utcOffsetMinutes*60_000)
const localDay=(ms:number)=>localTime(ms).toISOString().slice(0,10)
export const isPostElection=(ms=Date.now())=>localDay(ms)>config.election.date
export const shouldRetainStaleCollection=(ms:number,retreated:number,total:number)=>total>0&&retreated===total&&isPostElection(ms)
export const isElectionDay=(ms=Date.now())=>localDay(ms)===config.election.date
export const defaultRefreshSeconds=(ms=Date.now())=>isElectionDay(ms)?config.live.refreshSeconds:config.publication.refreshSeconds
export function shouldCollectScheduled(ms:number,last:string|null){
 if(isElectionDay(ms))return true
 const time=localTime(ms)
 const minutes=time.getUTCHours()*60+time.getUTCMinutes()
 return minutes>=config.election.dailyCollectionHour*60+config.election.dailyCollectionMinute&&
 (!last||!Number.isFinite(Date.parse(last))||localDay(Date.parse(last))<localDay(ms))
}

export function createLiveGate(minMs:number,cooldownMs:number){
 let next=0
 return {allow:(ms:number)=>ms>=next,attempted:(ms:number)=>{next=ms+minMs},failed:(ms:number)=>{next=ms+cooldownMs}}
}
