import config from '../../config/sources.json' with {type:'json'}

const localTime=(ms:number)=>new Date(ms+config.election.utcOffsetMinutes*60_000)
const localDay=(ms:number)=>localTime(ms).toISOString().slice(0,10)
export const isPostElection=(ms=Date.now())=>localDay(ms)>config.election.date
export const defaultRefreshSeconds=(ms=Date.now())=>isPostElection(ms)?config.publication.refreshSeconds:config.election.preElectionRefreshSeconds
export function shouldCollectScheduled(ms:number,last:string|null){
 if(!isPostElection(ms))return true
 const time=localTime(ms)
 const minutes=time.getUTCHours()*60+time.getUTCMinutes()
 return minutes>=config.election.dailyCollectionHour*60+config.election.dailyCollectionMinute&&
 (!last||!Number.isFinite(Date.parse(last))||localDay(Date.parse(last))<localDay(ms))
}
