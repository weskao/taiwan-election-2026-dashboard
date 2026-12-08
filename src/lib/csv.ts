import {sourceLinks,upstream} from '../../relay/upstreams'
import {exportFreshness,observedTaipeiTime,toCsv,withCsvProvenance} from '@/domain/electionCsv'
import {t} from '@/i18n'

type Row=readonly (string|number|null)[]
type ElectionCsvRow=readonly [Row,number,string?]

export function downloadElectionCsv(
 dataset:'mayor'|'council'|'people',
 header:Row,
 rows:readonly ElectionCsvRow[],
 state:string
){
 const defaultUrl=sourceLinks[dataset==='mayor'?'mayor':'council']
 const online=navigator.onLine
 const source=t('csv.sourceName')
 const cached=new Map<string,Row>()
 const provenance=(time:number,sourceKey?:string)=>{
  const key=sourceKey??String(time)
  const existing=cached.get(key)
  if(existing)return existing
  const url=sourceKey?upstream(sourceKey)??defaultUrl:defaultUrl
  const values=[source,url,observedTaipeiTime(time),t('csv.freshness.'+exportFreshness(time,state,online))]
  cached.set(key,values)
  return values
 }
 const csv=withCsvProvenance(
  header,
  ['source','sourceUrl','observedAt','dataState'].map(key=>t('csv.'+key)),
  rows.map(([values,time,sourceKey])=>[values,provenance(time,sourceKey)]),
  [source,defaultUrl,null,t('csv.noRows')]
 )
 const link=document.createElement('a')
 const href=URL.createObjectURL(new Blob([toCsv(csv)],{type:'text/csv;charset=utf-8'}))
 link.href=href
 link.download='election-'+dataset+'.csv'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(href),1000)
}
