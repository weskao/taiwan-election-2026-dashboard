// The only layer that calls services: owns the snapshot, refresh scheduling and status reporting.
import {defineStore} from 'pinia'
import {computed,ref} from 'vue'
import initial from '@/snapshot.json'
import {validInterval,type Lens,type Mode,type Snapshot} from '@/domain/model'
import {makePaths,type MapPath} from '@/domain/geo'
import {now} from '@/domain/format'
import {loadCecSnapshot} from '@/services/cecSnapshot'
import config from '../../config/sources.json'
import {errorText,t,type Msg} from '@/i18n'
import type {CouncilResult} from '@/services/cecMayor'
import {loadGeometry} from '@/services/geometry'
import {cecCodes,councilDistricts} from '../../relay/upstreams'

const STORAGE_KEY='election-refresh-seconds'

export const useElectionStore=defineStore('election',()=>{
 const data=ref<Snapshot>(structuredClone(initial) as unknown as Snapshot)
 const mode=ref<Mode>(2),selected=ref(3)
 const interval=ref(config.publication.refreshSeconds),resumeInterval=ref(config.publication.refreshSeconds),next=ref(0),clock=ref(Date.now()),busy=ref(false)
 const mayorLast=ref<string|null>(null),mayorLastAt=ref(0),mayorOk=ref<number|null>(null),mayorFail=ref(''),lastAttempt=ref<string|null>(null)
 // Text in state is a key (or key+params), compared by key and translated only when rendered.
 const liveState=ref('status.snapshot'),message=ref<Msg>({key:'status.message.snapshot'})
 const mapStatus=ref<Msg>({key:'map.status.notLoaded'}),paths=ref<MapPath[]>([])
 const history=ref<{t:number;v:number[]}[]>([])
 const lens=ref<Lens>('all')
 const councilResults=ref<Record<string,CouncilResult>>({}),councilLoading=ref<Record<number,boolean>>({}),councilErrors=ref<Record<number,number>>({})
 async function loadCouncilCounty(index:number){
  if(councilLoading.value[index])return
  councilLoading.value[index]=true
  try{
   const ok=await refresh()
   councilErrors.value[index]=ok?councilDistricts.filter(d=>d.county===index&&!councilResults.value['council-'+d.county+'-'+d.district]).length:councilDistricts.filter(d=>d.county===index).length
  }finally{councilLoading.value[index]=false}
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

 // Only the published snapshot is fetched; source requests run in GitHub Actions.
 async function refresh(){
  if(busy.value)return false
  busy.value=true;lastAttempt.value=now()
  if(liveState.value==='status.snapshot')liveState.value='status.updating'
  try{
   const snapshot=await loadCecSnapshot()
   const mayors=data.value.mayors
   let count=0
   cecCodes.forEach((code,i)=>{
    const observation=snapshot.mayors[code]
    if(!observation)return
    count++
    if(observation.result.some((v,k)=>v!==mayors[i][k]))mayors[i]=observation.result
   })
   for(const d of councilDistricts){
    const record=snapshot.council[cecCodes[d.county]+'-'+d.district]
    if(record)councilResults.value['council-'+d.county+'-'+d.district]=record.result
   }
   mayorOk.value=count
   mayorFail.value=snapshot.failedKeys.length?t('status.partial',{n:snapshot.failedKeys.length}):''
   if(snapshot.collectedAt){
    mayorLastAt.value=Date.parse(snapshot.collectedAt)
    mayorLast.value=new Date(mayorLastAt.value).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',hour12:false})
   }
   history.value=snapshot.history
   liveState.value=!snapshot.collectedAt?'status.snapshot':snapshot.failedKeys.length?'status.failed':'status.updated'
   message.value=!snapshot.collectedAt?{key:'status.message.snapshot'}:snapshot.failedKeys.length?{key:'status.message.failed',params:{detail:mayorFail.value}}:{key:'status.message.ok'}
   return true
  }catch(e){
   mayorFail.value=errorText(e);liveState.value='status.failed'
   message.value={key:'status.message.failed',params:{detail:mayorFail.value}}
   return false
  }finally{busy.value=false;next.value=interval.value?Date.now()+interval.value*1000:0}
 }

 let ticker:ReturnType<typeof setInterval>|undefined
 function start(){
  if(ticker)return
  let n=config.publication.refreshSeconds
  try{const x=localStorage.getItem(STORAGE_KEY);if(x!==null&&validInterval(+x))n=+x}catch{}
  setIntervalSeconds(n)
  ticker=setInterval(()=>{clock.value=Date.now();if(interval.value&&next.value<=clock.value&&!busy.value)void refresh()},1000)
  void loadMap()
  if(n)void refresh()
 }

 return {data,mode,selected,lens,councilResults,councilLoading,councilErrors,loadCouncilCounty,interval,resumeInterval,busy,mayorLast,mayorLastAt,mayorOk,mayorFail,lastAttempt,liveState,message,mapStatus,paths,history,counties,countdown,setIntervalSeconds,loadMap,refresh,start}
})
