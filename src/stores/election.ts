// The only layer that calls services: owns the snapshot, refresh scheduling and status reporting.
import {defineStore} from 'pinia'
import {computed,ref,shallowRef,markRaw,onScopeDispose,nextTick} from 'vue'
import initial from '@/snapshot.json'
import {hasMayorCandidates,validInterval,shouldAutoRefresh,type Lens,type Mode,type Snapshot} from '@/domain/model'
import type {MapPath} from '@/domain/geo'
import {fullDateTimeOf} from '@/domain/format'
import zh from '@/i18n/zh-TW.json'
import {initialCecSnapshot,loadCecSnapshot} from '@/services/cecSnapshot'
import type {SnapshotLoad} from '@/domain/liveFallback'
import {defaultRefreshSeconds,isLiveResultWindow} from '@/domain/updatePolicy'
import {errorText,t,type Msg} from '@/i18n'
import type {CouncilResult} from '@/services/cecMayor'
import {loadMapPaths} from '@/services/geometry'
import {cecCodes,councilDistricts,councilKey,councilSeats} from '../../relay/upstreams'
import {sameHistory} from '@/domain/snapshotValidation'
import {observationCoverage} from '@/domain/transparency'
import {aggregateCouncil,reconcileCouncilResult,reconcilePeopleRows} from '@/domain/councilResults'
import {createVisibleTicker} from '@/lib/performance'
import {loadingState} from '@/lib/loadingPolicy'
import {emptyRefreshChanges,refreshFeedback,type RefreshFeedback} from '@/domain/refreshFeedback'

const STORAGE_KEY='election-refresh-seconds'
const districtsByCounty=cecCodes.map((_,index)=>councilDistricts.filter(d=>d.county===index))

export const useElectionStore=defineStore('election',()=>{
 const baselineData=structuredClone(initial) as unknown as Snapshot
 baselineData.people=markRaw(baselineData.people)
 const data=ref<Snapshot>(baselineData),dataRevision=ref(0)
 // New rows inserted by a refresh should begin with exact values, not zero.
 let presentingRefresh=false,presentedSnapshot=false
 const isPresentingRefresh=()=>presentingRefresh
 const manualFeedback=shallowRef<RefreshFeedback|{state:'checking'}|null>(null),manualScope=ref<number|null>(null)
 const mode=ref<Mode>(2),selected=ref(3)
 const interval=ref(defaultRefreshSeconds()),resumeInterval=ref(defaultRefreshSeconds()),next=ref(0),clock=ref(Date.now()),busy=ref(false)
 const mayorLastAt=ref(0),councilLastAt=ref(0),lastAttemptAt=ref(0),mayorOk=ref<number|null>(null)
 // Per-record times support CSV and the aggregate provenance summary.
 const mayorObservedAt:number[]=[],districtObservedAt:Record<string,number>={}
 const observationSummary=shallowRef({
  mayor:observationCoverage([],cecCodes.length),council:observationCoverage([],councilDistricts.length),
 })
 const officialDistrictName=(index:number)=>zh.people.officialDistrict.replace('{n}',String(index))
 function csvObservation(kind:'mayor'|'council'|'candidate',county:number,district?:string){
  if(kind==='mayor')return {time:mayorObservedAt[county]??0,sourceKey:'mayor-'+county}
  const districts=districtsByCounty[county]??[]
  if(kind==='candidate'){
   const observation=districts.find(d=>officialDistrictName(d.district)===district)
   const sourceKey=observation?councilKey(observation):undefined
   return {time:sourceKey?districtObservedAt[sourceKey]??0:0,sourceKey}
  }
  const received=districts.map(d=>districtObservedAt[councilKey(d)]??0).filter(Boolean)
  return {time:Math.max(0,...received),received:received.length,expected:districts.length,sourceKey:undefined}
 }
 const mayorError=shallowRef<unknown>(undefined),failedSourceCount=ref(0)
 const mayorFail=computed(()=>mayorError.value!==undefined?errorText(mayorError.value):failedSourceCount.value?t('status.partial',{n:failedSourceCount.value}):'')
 const mayorLast=computed(()=>mayorLastAt.value?fullDateTimeOf(mayorLastAt.value):null)
 const councilLast=computed(()=>councilLastAt.value?fullDateTimeOf(councilLastAt.value):null)
 const lastAttempt=computed(()=>lastAttemptAt.value?fullDateTimeOf(lastAttemptAt.value):null)
 // Text in state is a key (or key+params), compared by key and translated only when rendered.
 const liveState=ref('status.snapshot'),messageState=ref<Msg>({key:'status.message.snapshot'})
 const message=computed<Msg>(()=>messageState.value.key==='status.message.failed'?{key:messageState.value.key,params:{detail:mayorFail.value}}:messageState.value)
 const mapState=ref<Msg>({key:'map.status.notLoaded'}),mapError=shallowRef<unknown>(undefined),paths=shallowRef<MapPath[]>([])
 const mapStatus=computed<Msg>(()=>mapState.value.key==='map.status.failed'?{key:mapState.value.key,params:{reason:errorText(mapError.value)}}:mapState.value)
 const history=shallowRef<{t:number;v:number[]}[]>([])
 const lens=ref<Lens>('all')
 const councilResults=shallowRef<Record<string,CouncilResult>>({}),councilLoading=ref<Record<number,boolean>>({}),councilErrors=ref<Record<number,number>>({})
 const councilRefreshing=ref(false)
 const councilObservedByCounty=computed(()=>districtsByCounty.map(districts=>districts.some(d=>Object.hasOwn(councilResults.value,councilKey(d)))))
 const councilHasData=(index:number)=>councilObservedByCounty.value[index]??false
 const councilReceived=computed(()=>Object.keys(councilResults.value).length)
 const councilInitialLoading=computed(()=>loadingState({hasData:councilReceived.value>0,pending:busy.value})==='loading')
 const mayorHasData=(index:number)=>hasMayorCandidates(data.value.mayors[index])
 const mayorLoading=(index:number)=>!mayorHasData(index)&&busy.value
 const mayorInitialLoading=computed(()=>loadingState({hasData:data.value.mayors.some((_,i)=>mayorHasData(i)),pending:busy.value})==='loading')
 const councilFailures=computed(()=>Object.values(councilErrors.value).reduce((a,b)=>a+b,0))
 const councilComplete=computed(()=>Object.values(councilResults.value).filter(r=>r.sent===r.total&&r.marked&&r.people.filter(p=>p.status==='elected'||p.status==='reserved').length===r.seats).length)
 const districtCount=councilDistricts.length
 const liveMode=computed(()=>isLiveResultWindow(clock.value)),defaultInterval=computed(()=>defaultRefreshSeconds(clock.value))
 let customInterval=false
 function applyCouncilCounty(index:number){
  const districts=districtsByCounty[index]
  const entries=districts.flatMap(d=>{const result=councilResults.value[councilKey(d)];return result?[{d,result}]:[]})
  const counts=aggregateCouncil(entries.map(x=>x.result),councilSeats[index])
  const row=data.value.rows[index]
  if(counts.some((n,i)=>n!==row[2][i]||n!==row[3][i])){row[2]=counts;row[3]=[...counts]}
  const people:Snapshot['people']=entries.flatMap(({d,result})=>result.people.map((p):Snapshot['people'][number]=>[row[0],officialDistrictName(d.district),p.name,p.party,p.votes,p.rate,zh.people.officialStatus[p.status],p.partyLabel,p.status]))
  return people
 }

 async function loadCouncilCounty(index:number,manual=false){
  if(councilLoading.value[index])return
  councilLoading.value[index]=true
  try{await refresh(manual,index)}finally{councilLoading.value[index]=false}
 }
 // Preview never requests individual upstream districts. Share the national snapshot and cooldown.
 let lastPreviewAttempt=-Infinity
 async function ensureCouncilCounty(index:number){
  if(document.hidden||!districtsByCounty[index]||districtsByCounty[index].every(d=>councilResults.value[councilKey(d)])||pending||Date.now()-lastPreviewAttempt<60_000)return
  lastPreviewAttempt=Date.now()
  await loadCouncilCounty(index)
 }
 const counties=computed(()=>data.value.rows.map(r=>r[0]))
 // Never swaps to a busy label: the countdown only ever changes its own digits.
 const countdown=computed(()=>interval.value===0?t('countdown.paused'):t('countdown.seconds',{n:Math.max(0,Math.ceil((next.value-clock.value)/1000))}))

 function setIntervalSeconds(n:number,persist=true){
  if(!validInterval(n))return
  interval.value=n;if(n)resumeInterval.value=n;next.value=n?Date.now()+n*1000:0
  if(persist){customInterval=true;try{localStorage.setItem(STORAGE_KEY,String(n))}catch{}}
 }

 let mapRequest=0,mapAbort:AbortController|undefined
 async function loadMap(file?:File){
  if(!file&&mapStatus.value.key==='map.status.loading')return
  const request=++mapRequest
  mapAbort?.abort()
  const controller=new AbortController()
  mapAbort=controller
  mapState.value={key:'map.status.loading'}
  try{
   const geometry=await loadMapPaths(file,controller.signal)
   if(request!==mapRequest)return
   paths.value=geometry;mapState.value={key:'map.status.loaded'}
  }catch(e){if(request===mapRequest){mapError.value=e;mapState.value={key:'map.status.failed'}}}
  finally{if(mapAbort===controller)mapAbort=undefined}
 }
 function ensureMap(){
  if(!paths.value.length&&mapStatus.value.key!=='map.status.loading')void loadMap()
 }

 // Use the same aggregation and validation-backed observations for startup and refresh.
 function applySnapshot({snapshot,fallbackError,source}:SnapshotLoad,initial=false){
  let mayorCount=0,mayorTime=0,councilTime=0,mayorChanged=0,districtChanges=0
  const affected=new Set<number>()
  cecCodes.forEach((code,i)=>{
   const record=snapshot.mayors[code]
   if(!record)return
   const observedAt=Date.parse(record.collectedAt)
   mayorObservedAt[i]=observedAt
   mayorCount++;mayorTime=Math.max(mayorTime,observedAt)
   if(record.result.length!==data.value.mayors[i].length||record.result.some((v,k)=>v!==data.value.mayors[i][k])){data.value.mayors[i]=record.result;mayorChanged++;affected.add(i)}
  })
  const changed=new Set<number>()
  const results={...councilResults.value}
  for(const d of councilDistricts){
   const record=snapshot.council[cecCodes[d.county]+'-'+d.district]
   if(record&&record.result.seats===d.seats){
    const key=councilKey(d),result=reconcileCouncilResult(results[key],record.result)
    if(result!==results[key]){results[key]=result;changed.add(d.county);affected.add(d.county);districtChanges++}
    const observedAt=Date.parse(record.collectedAt)
    districtObservedAt[key]=observedAt
    councilTime=Math.max(councilTime,observedAt)
   }
  }
  if(changed.size){
   councilResults.value=results
   const peopleByCounty=new Map<string,Snapshot['people']>()
   for(const person of data.value.people){
    const group=peopleByCounty.get(person[0])
    if(group)group.push(person);else peopleByCounty.set(person[0],[person])
   }
   let directoryChanged=false
   for(const index of changed){
    const county=counties.value[index],previous=peopleByCounty.get(county)??[]
    const next=reconcilePeopleRows(previous,applyCouncilCounty(index))
    if(next!==previous){peopleByCounty.set(county,next);directoryChanged=true}
   }
   if(directoryChanged)data.value.people=markRaw(counties.value.flatMap(county=>peopleByCounty.get(county)??[]))
  }
  if(!initial&&(mayorChanged||changed.size)){
   const revision=++dataRevision.value
   if(presentedSnapshot){
    presentingRefresh=true
    void nextTick(()=>{if(dataRevision.value===revision)presentingRefresh=false})
   }
  }
  if(mayorCount||Object.keys(snapshot.council).length)presentedSnapshot=true
  const failures=new Set(snapshot.failedKeys)
  for(const [index] of counties.value.entries()){
   councilErrors.value[index]=districtsByCounty[index].filter(d=>failures.has(councilKey(d))).length
  }
  mayorOk.value=fallbackError?0:mayorCount
  mayorError.value=fallbackError||undefined;failedSourceCount.value=failures.size
  observationSummary.value={mayor:observationCoverage(mayorObservedAt,cecCodes.length),council:observationCoverage(Object.values(districtObservedAt),districtCount)}
  if(mayorTime)mayorLastAt.value=mayorTime
  if(councilTime)councilLastAt.value=councilTime
  const historyChanged=!sameHistory(history.value,snapshot.history)
  if(historyChanged)history.value=snapshot.history
  const feedback=refreshFeedback({mayors:mayorChanged,districts:districtChanges,counties:affected.size,history:historyChanged},!!snapshot.collectedAt,!!fallbackError||failures.size>0)
  liveState.value=!snapshot.collectedAt?'status.snapshot':fallbackError||failures.size?'status.failed':initial?'status.cached':feedback.state==='changed'?'status.updated':'status.checked'
  messageState.value=!snapshot.collectedAt?{key:'status.message.snapshot'}:fallbackError||failures.size?{key:'status.message.failed'}:{key:initial?'status.message.cached':source==='live'?'status.message.live':'status.message.ok'}
  return feedback
 }

 // Fetch one published snapshot; never contact an upstream election site from the browser.
 let pending:Promise<void>|undefined,refreshAbort:AbortController|undefined,deferredOutcome:(()=>void)|undefined
 function publish(outcome:()=>void){if(document.hidden)deferredOutcome=outcome;else outcome()}
 function refresh(manual=false,county:number|null=null){
  if(pending)return pending
  if(document.hidden)return Promise.resolve()
  if(manual){manualScope.value=county;manualFeedback.value={state:'checking'}}
  busy.value=true;councilRefreshing.value=true;lastAttemptAt.value=Date.now();lastPreviewAttempt=Date.now()
  if(liveState.value==='status.snapshot')liveState.value='status.updating'
  const controller=new AbortController()
  refreshAbort=controller
  pending=(async()=>{
   try{
    const {snapshot,fallbackError,source}=await loadCecSnapshot(controller.signal)
    if(controller.signal.aborted)return
    publish(()=>{const result=applySnapshot({snapshot,fallbackError,source});if(manual)manualFeedback.value=result})
   }catch(e){
    if(controller.signal.aborted)return
    publish(()=>{
     mayorOk.value=0;mayorError.value=e;failedSourceCount.value=0;liveState.value='status.failed'
     for(const [index] of counties.value.entries())councilErrors.value[index]=districtsByCounty[index].length
     messageState.value={key:'status.message.failed'}
     if(manual)manualFeedback.value=refreshFeedback(emptyRefreshChanges(),false,false)
    })
   }finally{busy.value=false;councilRefreshing.value=false;next.value=interval.value?Date.now()+interval.value*1000:0;pending=undefined;refreshAbort=undefined}
  })()
  return pending
 }

 function refreshManually(county?:number){
  if(busy.value)return pending
  return county===undefined?refresh(true):loadCouncilCounty(county,true)
 }

 let started=false
 function tick(){
  if(document.hidden)return
  const outcome=deferredOutcome;deferredOutcome=undefined;outcome?.()
  clock.value=Date.now()
  if(!customInterval&&interval.value!==defaultInterval.value){setIntervalSeconds(defaultInterval.value,false);next.value=clock.value}
  if(shouldAutoRefresh(interval.value,next.value,clock.value,busy.value,false))void refresh()
 }
 const ticker=createVisibleTicker(tick,fn=>setInterval(fn,1000),id=>clearInterval(id))
 function visibilityChanged(){ticker.setVisible(!document.hidden)}
 onScopeDispose(()=>{ticker.setVisible(false);document.removeEventListener('visibilitychange',visibilityChanged);deferredOutcome=undefined;mapAbort?.abort();refreshAbort?.abort()})
 function start(){
  if(started)return
  started=true
  let n=defaultRefreshSeconds()
  try{const x=localStorage.getItem(STORAGE_KEY);if(x!==null&&validInterval(+x)){n=+x;customInterval=true}}catch{}
  setIntervalSeconds(n,false)
  if(n)next.value=Date.now()
  document.addEventListener('visibilitychange',visibilityChanged)
  visibilityChanged()
 }

 // Hydrate synchronously before any route mounts, even when automatic updates are paused.
 const baseline=initialCecSnapshot()
 if(baseline)applySnapshot({snapshot:baseline,source:'snapshot'},true)

 return {data,csvObservation,councilHasData,observationSummary,dataRevision,isPresentingRefresh,manualFeedback,manualScope,refreshManually,mode,selected,lens,councilResults,councilLoading,councilErrors,councilLast,councilRefreshing,councilReceived,councilInitialLoading,mayorInitialLoading,mayorLoading,councilFailures,councilComplete,districtCount,liveMode,defaultInterval,loadCouncilCounty,ensureCouncilCounty,interval,resumeInterval,busy,mayorLast,mayorLastAt,mayorOk,mayorFail,lastAttempt,liveState,message,mapStatus,paths,history,counties,countdown,setIntervalSeconds,loadMap,ensureMap,refresh,start}
})
