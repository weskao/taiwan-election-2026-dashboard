// The only layer that calls services: owns the snapshot, refresh scheduling and status reporting.
import {defineStore} from 'pinia'
import {computed,ref} from 'vue'
import initial from '@/snapshot.json'
import {mayorSeatCounts,validInterval,type Lens,type Mode,type Snapshot} from '@/domain/model'
import {makePaths,type MapPath} from '@/domain/geo'
import {now,summarize} from '@/domain/format'
import {fetchSource} from '@/services/relay'
import {errorText,t,type Msg} from '@/i18n'
import {parseCecMayor,parseCecCouncil,type CouncilResult} from '@/services/cecMayor'
import {loadGeometry} from '@/services/geometry'
import {councilDistricts,councilKey,councilSeats} from '../../relay/upstreams'
import {aggregateCouncil} from '@/domain/councilResults'

const STORAGE_KEY='election-refresh-seconds'

export const useElectionStore=defineStore('election',()=>{
 const data=ref<Snapshot>(structuredClone(initial) as unknown as Snapshot)
 const mode=ref<Mode>(2),selected=ref(3)
 const interval=ref(60),resumeInterval=ref(60),next=ref(0),clock=ref(Date.now()),busy=ref(false)
 const mayorLast=ref<string|null>(null),mayorLastAt=ref(0),mayorOk=ref<number|null>(null),mayorFail=ref(''),lastAttempt=ref<string|null>(null)
 // Text in state is a key (or key+params), compared by key and translated only when rendered.
 const liveState=ref('status.snapshot'),message=ref<Msg>({key:'status.message.snapshot'})
 const mapStatus=ref<Msg>({key:'map.status.notLoaded'}),paths=ref<MapPath[]>([])
 const history=ref<{t:number;v:number[]}[]>([])
 const lens=ref<Lens>('all')
 const councilResults=ref<Record<string,CouncilResult>>({}),councilLoading=ref<Record<number,boolean>>({}),councilErrors=ref<Record<number,number>>({})
 const councilLast=ref<string|null>(null),councilRefreshing=ref(false)
 const councilReceived=computed(()=>Object.keys(councilResults.value).length)
 const councilFailures=computed(()=>Object.values(councilErrors.value).reduce((a,b)=>a+b,0))
 const councilComplete=computed(()=>Object.values(councilResults.value).filter(r=>r.sent===r.total&&r.marked&&r.people.filter(p=>p.status==='elected'||p.status==='reserved').length===r.seats).length)
 const districtCount=councilDistricts.length
 const countyRequests=new Map<number,Promise<void>>()
 const councilAttemptAt=new Map<number,number>()
 let previewActive=false,previewNext:number|null=null
 function applyCouncilCounty(index:number){
  const districts=councilDistricts.filter(d=>d.county===index)
  const entries=districts.flatMap(d=>{const result=councilResults.value[councilKey(d)];return result?[{d,result}]:[]})
  const counts=aggregateCouncil(entries.map(x=>x.result),councilSeats[index])
  const row=data.value.rows[index]
  if(counts.some((n,i)=>n!==row[2][i]||n!==row[3][i])){row[2]=counts;row[3]=[...counts]}
  const people:Snapshot['people']=entries.flatMap(({d,result})=>result.people.map((p):Snapshot['people'][number]=>[row[0],t('people.officialDistrict',{n:d.district}),p.name,p.party,p.votes,p.rate,t('people.officialStatus.'+p.status),p.partyLabel,p.status]))
  data.value.people=[...data.value.people.filter(p=>p[0]!==row[0]),...people]
 }

 function loadCouncilCounty(index:number):Promise<void>{
  const existing=countyRequests.get(index)
  if(existing)return existing
  const districts=councilDistricts.filter(d=>d.county===index)
  if(!districts.length)return Promise.resolve()
  councilLoading.value[index]=true
  const task=(async()=>{
   let errors=0,received=0
   // Limit concurrent upstream requests per county; never send arbitrary source paths.
   for(let i=0;i<districts.length;i+=6){
    const results=await Promise.allSettled(districts.slice(i,i+6).map(async d=>{
     const key=councilKey(d),result=parseCecCouncil(await fetchSource(key),counties.value[index],d.district)
     if(result.seats!==d.seats)throw Error('error.cec.seats')
     return {key,result}
    }))
    for(const r of results){
     if(r.status==='fulfilled'){councilResults.value[r.value.key]=r.value.result;received++}
     else errors++
    }
    applyCouncilCounty(index)
   }
   if(received)councilLast.value=now()
   councilErrors.value[index]=errors
  })().finally(()=>{councilLoading.value[index]=false;countyRequests.delete(index);councilAttemptAt.set(index,Date.now())})
  countyRequests.set(index,task)
  return task
 }
 // Preview uses the same requests/cache as scheduled updates; at most one additional county is loaded.
 // Rapidly moving across the map replaces the queued county instead of creating a request for every hover.
 async function ensureCouncilCounty(index:number){
  if(!counties.value[index]||countyRequests.has(index)||Date.now()-(councilAttemptAt.get(index)??-Infinity)<60_000)return
  previewNext=index
  if(previewActive)return
  previewActive=true
  try{
   while(previewNext!==null){
    const nextIndex=previewNext;previewNext=null
    if(!countyRequests.has(nextIndex)&&Date.now()-(councilAttemptAt.get(nextIndex)??-Infinity)>=60_000)await loadCouncilCounty(nextIndex)
   }
  }finally{previewActive=false}
 }
 // Independently report council coverage so a slow district cannot block mayor updates.
 // Load selected county first, then visit every other county in bounded batches.
 async function refreshCouncil(){
  if(councilRefreshing.value)return
  councilRefreshing.value=true
  try{
   const first=selected.value
   for(const index of [first,...counties.value.map((_,i)=>i).filter(i=>i!==first)])await loadCouncilCounty(index)
  }finally{councilRefreshing.value=false}
 }
 const counties=computed(()=>data.value.rows.map(r=>r[0]))
 // Never swaps to a busy label: the countdown only ever changes its own digits.
 const countdown=computed(()=>interval.value===0?t('countdown.paused'):t('countdown.seconds',{n:Math.max(0,Math.ceil((next.value-clock.value)/1000))}))

 function setIntervalSeconds(n:number){
  if(!validInterval(n))return
  interval.value=n;if(n)resumeInterval.value=n;next.value=n?Date.now()+n*1000:0
  try{localStorage.setItem(STORAGE_KEY,String(n))}catch{}
 }

 async function loadMap(file?:File){
  mapStatus.value={key:'map.status.loading'}
  try{paths.value=makePaths(file?JSON.parse(await file.text()):await loadGeometry());mapStatus.value={key:'map.status.loaded'}}
  catch(e){mapStatus.value={key:'map.status.failed',params:{reason:errorText(e)}}}
 }

 // Refresh both CEC result families; council progress is independent from mayor status.
 async function refresh(){
  if(busy.value)return
  busy.value=true;lastAttempt.value=now()
  void refreshCouncil()
  // Only the very first attempt shows 更新中; later refreshes keep the previous status until the result is in.
  if(liveState.value==='status.snapshot')liveState.value='status.updating'
  try{
   const results=await Promise.allSettled(counties.value.map((county,i)=>fetchSource('mayor-'+i).then(html=>parseCecMayor(html,county))))
   const errors:{county:string;reason:string}[]=[],mayors=data.value.mayors
   results.forEach((r,i)=>{
    if(r.status==='rejected')return void errors.push({county:counties.value[i],reason:errorText(r.reason)})
    // Swap in only the tuples that changed, so untouched counties re-render nothing.
    if(r.value.length!==mayors[i].length||r.value.some((v,k)=>v!==mayors[i][k]))mayors[i]=r.value
   })
   // shortcut: the failure detail is translated when set, not when rendered; store raw errors if runtime locale switching is added.
   mayorOk.value=results.length-errors.length;mayorFail.value=errors.length?summarize(errors):''
   if(errors.length<results.length){mayorLast.value=now();mayorLastAt.value=Date.now()}
   // The trend only records complete rounds, never a mix of fresh and stale counties.
   if(!errors.length)history.value=[...history.value,{t:Date.now(),v:mayorSeatCounts(mayors,2)}].slice(-120)
   liveState.value=errors.length?'status.failed':'status.updated'
   message.value=errors.length?{key:'status.message.failed',params:{detail:mayorFail.value}}:{key:'status.message.ok'}
  }finally{busy.value=false;next.value=interval.value?Date.now()+interval.value*1000:0}
 }

 let ticker:ReturnType<typeof setInterval>|undefined
 function start(){
  if(ticker)return
  let n=60
  try{const x=localStorage.getItem(STORAGE_KEY);if(x!==null&&validInterval(+x))n=+x}catch{}
  setIntervalSeconds(n)
  ticker=setInterval(()=>{clock.value=Date.now();if(interval.value&&next.value<=clock.value&&!busy.value)void refresh()},1000)
  void loadMap()
  if(n)void refresh()
 }

 return {data,mode,selected,lens,councilResults,councilLoading,councilErrors,councilLast,councilRefreshing,councilReceived,councilFailures,councilComplete,districtCount,loadCouncilCounty,ensureCouncilCounty,interval,resumeInterval,busy,mayorLast,mayorLastAt,mayorOk,mayorFail,lastAttempt,liveState,message,mapStatus,paths,history,counties,countdown,setIntervalSeconds,loadMap,refresh,start}
})
