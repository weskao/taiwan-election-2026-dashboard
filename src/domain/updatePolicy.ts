import config from '../../config/sources.json' with {type:'json'}

const localTime=(ms:number)=>new Date(ms+config.election.utcOffsetMinutes*60_000)
const localDay=(ms:number)=>localTime(ms).toISOString().slice(0,10)
export const isPostElection=(ms=Date.now())=>localDay(ms)>config.election.date
export const shouldRetainStaleCollection=(ms:number,retreated:number,total:number)=>total>0&&retreated===total&&isPostElection(ms)
export const isElectionDay=(ms=Date.now())=>localDay(ms)===config.election.date
type ResultSchedule={date?:string;votingCutoff?:string;utcOffsetMinutes?:number}

export function resultPublicationStart(schedule:ResultSchedule=config.election){
 const {date,votingCutoff,utcOffsetMinutes}=schedule
 if(!date||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!votingCutoff||!/^([01]\d|2[0-3]):[0-5]\d$/.test(votingCutoff)||utcOffsetMinutes!==480)return undefined
 const wallTime=Date.parse(date+'T'+votingCutoff+':00Z')
 if(!Number.isFinite(wallTime)||new Date(wallTime).toISOString().slice(0,16)!==date+'T'+votingCutoff)return undefined
 return wallTime-utcOffsetMinutes*60_000
}

// CEC publishes this election's returns only once voting closes. This does not gate historical data or candidate notices.
export function mayCollectElectionResults(ms=Date.now(),schedule:ResultSchedule=config.election){
 const start=resultPublicationStart(schedule)
 return start!==undefined&&Number.isFinite(ms)&&ms>=start
}
export const isLiveResultWindow=(ms=Date.now())=>mayCollectElectionResults(ms)&&isElectionDay(ms)
export const defaultRefreshSeconds=(ms=Date.now())=>isLiveResultWindow(ms)?config.live.refreshSeconds:config.publication.refreshSeconds
export function shouldCollectScheduled(ms:number,last:string|null){
 if(!mayCollectElectionResults(ms))return false
 if(isLiveResultWindow(ms))return true
 const time=localTime(ms)
 const minutes=time.getUTCHours()*60+time.getUTCMinutes()
 return minutes>=config.election.dailyCollectionHour*60+config.election.dailyCollectionMinute&&
 (!last||!Number.isFinite(Date.parse(last))||localDay(Date.parse(last))<localDay(ms))
}

export function createLiveGate(minMs:number,cooldownMs:number){
 let next=0
 return {allow:(ms:number)=>ms>=next,attempted:(ms:number)=>{next=ms+minMs},failed:(ms:number)=>{next=ms+cooldownMs}}
}
