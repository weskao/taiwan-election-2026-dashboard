// The only layer that calls services: owns the snapshot, refresh scheduling and status reporting.
import {defineStore} from 'pinia'
import {computed,ref} from 'vue'
import initial from '@/snapshot.json'
import {mayorSeatCounts,validInterval,type Mayor,type Mode,type Snapshot} from '@/domain/model'
import {makePaths,type MapPath} from '@/domain/geo'
import {now,summarize} from '@/domain/format'
import {fetchSource} from '@/services/relay'
import {errorText,t,type Msg} from '@/i18n'
import {parseCecMayor} from '@/services/cecMayor'
import {loadGeometry} from '@/services/geometry'

const STORAGE_KEY='election-refresh-seconds'

export const useElectionStore=defineStore('election',()=>{
 const data=ref<Snapshot>(structuredClone(initial) as unknown as Snapshot)
 const mode=ref<Mode>(2),selected=ref(3)
 const interval=ref(60),next=ref(0),clock=ref(Date.now()),busy=ref(false)
 const mayorLast=ref<string|null>(null),lastAttempt=ref<string|null>(null)
 // Text in state is a key (or key+params), compared by key and translated only when rendered.
 const liveState=ref('status.snapshot'),message=ref<Msg>({key:'status.message.snapshot'})
 const mapStatus=ref<Msg>({key:'map.status.notLoaded'}),paths=ref<MapPath[]>([])
 const history=ref<{t:number;v:number[]}[]>([])
 const counties=computed(()=>data.value.rows.map(r=>r[0]))
 const countdown=computed(()=>busy.value?t('status.updating'):interval.value===0?t('countdown.paused'):t('countdown.seconds',{n:Math.max(0,Math.ceil((next.value-clock.value)/1000))}))

 function setIntervalSeconds(n:number){
  if(!validInterval(n))return
  interval.value=n;next.value=n?Date.now()+n*1000:0
  try{localStorage.setItem(STORAGE_KEY,String(n))}catch{}
 }

 async function loadMap(file?:File){
  mapStatus.value={key:'map.status.loading'}
  try{paths.value=makePaths(file?JSON.parse(await file.text()):await loadGeometry());mapStatus.value={key:'map.status.loaded'}}
  catch(e){mapStatus.value={key:'map.status.failed',params:{reason:errorText(e)}}}
 }

 // Council live data is paused: Poliwave blocks automated access, so only CEC mayor pages are fetched.
 async function refresh(){
  if(busy.value)return
  busy.value=true;liveState.value='status.updating';lastAttempt.value=now()
  try{
   const results=await Promise.allSettled(counties.value.map((county,i)=>fetchSource('mayor-'+i).then(html=>parseCecMayor(html,county))))
   const errors:{county:string;reason:string}[]=[],mayors:Mayor[]=[...data.value.mayors]
   results.forEach((r,i)=>{if(r.status==='fulfilled')mayors[i]=r.value;else errors.push({county:counties.value[i],reason:errorText(r.reason)})})
   if(errors.length<results.length){data.value.mayors=mayors;mayorLast.value=now()}
   // The trend only records complete rounds, never a mix of fresh and stale counties.
   if(!errors.length)history.value=[...history.value,{t:Date.now(),v:mayorSeatCounts(mayors,2)}].slice(-120)
   liveState.value=errors.length?'status.failed':'status.updated'
   // shortcut: the failure detail is translated when set, not when rendered; store raw errors if runtime locale switching is added.
   message.value=errors.length?{key:'status.message.failed',params:{detail:summarize(errors)}}:{key:'status.message.ok'}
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

 return {data,mode,selected,interval,busy,mayorLast,lastAttempt,liveState,message,mapStatus,paths,history,counties,countdown,setIntervalSeconds,loadMap,refresh,start}
})
