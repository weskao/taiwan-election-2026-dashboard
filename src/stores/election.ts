// The only layer that calls services: owns the snapshot, refresh scheduling and status reporting.
import {defineStore} from 'pinia'
import {computed,ref} from 'vue'
import initial from '@/snapshot.json'
import {mayorSeatCounts,validInterval,type Lens,type Mayor,type Mode,type Snapshot} from '@/domain/model'
import {makePaths,type MapPath} from '@/domain/geo'
import {now,summarize} from '@/domain/format'
import {fetchSource} from '@/services/relay'
import {parseCecMayor} from '@/services/cecMayor'
import {loadGeometry} from '@/services/geometry'

const STORAGE_KEY='election-refresh-seconds'
export const COUNCIL_PAUSED_NOTE='議員即時資料暫停：Poliwave 封鎖自動抓取，顯示內建快照'

export const useElectionStore=defineStore('election',()=>{
 const data=ref<Snapshot>(structuredClone(initial) as unknown as Snapshot)
 const mode=ref<Mode>(2),selected=ref(3)
 const interval=ref(60),next=ref(0),clock=ref(Date.now()),busy=ref(false)
 const mayorLast=ref('未成功更新'),lastAttempt=ref('尚未嘗試')
 const liveState=ref('歷史快照'),message=ref('內建快照尚未獨立核對；正式結果以中選會公告為準。')
 const mapStatus=ref('尚未載入'),paths=ref<MapPath[]>([])
 const history=ref<{t:number;v:number[]}[]>([])
 const lens=ref<Lens>('all')
 const counties=computed(()=>data.value.rows.map(r=>r[0]))
 const countdown=computed(()=>busy.value?'更新中':interval.value===0?'已暫停':Math.max(0,Math.ceil((next.value-clock.value)/1000))+' 秒')

 function setIntervalSeconds(n:number){
  if(!validInterval(n))return
  interval.value=n;next.value=n?Date.now()+n*1000:0
  try{localStorage.setItem(STORAGE_KEY,String(n))}catch{}
 }

 async function loadMap(file?:File){
  mapStatus.value='載入中'
  try{paths.value=makePaths(file?JSON.parse(await file.text()):await loadGeometry());mapStatus.value='22 縣市真實行政區圖資已載入'}
  catch(e){mapStatus.value='行政區圖資載入失敗：'+String(e)}
 }

 // Council (議員) live data is paused: Poliwave blocks automated access, so only CEC mayor pages are fetched.
 async function refresh(){
  if(busy.value)return
  busy.value=true;liveState.value='更新中';lastAttempt.value=now()
  try{
   const results=await Promise.allSettled(counties.value.map((county,i)=>fetchSource('mayor-'+i).then(html=>parseCecMayor(html,county))))
   const errors:string[]=[],mayors:Mayor[]=[...data.value.mayors]
   results.forEach((r,i)=>{if(r.status==='fulfilled')mayors[i]=r.value;else errors.push(counties.value[i]+'：'+(r.reason instanceof Error?r.reason.message:String(r.reason)))})
   if(errors.length<results.length){data.value.mayors=mayors;mayorLast.value=now()}
   // The trend only records complete rounds, never a mix of fresh and stale counties.
   if(!errors.length)history.value=[...history.value,{t:Date.now(),v:mayorSeatCounts(mayors,2)}].slice(-120)
   liveState.value=errors.length?'部分或全部更新失敗':'已更新'
   message.value=errors.length?summarize(errors)+'。失敗縣市保留上一份資料。':'中選會開票資料抓取成功並通過一致性檢查；正式結果以中選會公告為準。'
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

 return {data,mode,selected,lens,interval,busy,mayorLast,lastAttempt,liveState,message,mapStatus,paths,history,counties,countdown,setIntervalSeconds,loadMap,refresh,start}
})
