import {t,currentLocale} from '@/i18n'
import type {Person} from './model'
import {partyName} from './parties'
// Stable IDs remain independent of UI text and source payloads.
const countyIds:Record<string,string>={"臺北市":"taipei","新北市":"newTaipei","桃園市":"taoyuan","臺中市":"taichung","臺南市":"tainan","高雄市":"kaohsiung","宜蘭縣":"yilan","新竹縣":"hsinchuCounty","苗栗縣":"miaoli","彰化縣":"changhua","南投縣":"nantou","雲林縣":"yunlin","嘉義縣":"chiayiCounty","屏東縣":"pingtung","臺東縣":"taitung","花蓮縣":"hualien","澎湖縣":"penghu","基隆市":"keelung","新竹市":"hsinchuCity","嘉義市":"chiayiCity","金門縣":"kinmen","連江縣":"lienchiang"}
export function countyLabel(name:string,short=false){
 const id=countyIds[name.replaceAll('台','臺')]
 return id?t('county.'+(short?'shortName.':'name.')+id):name
}
export function districtLabel(name:string){
 const match=/^第(\d+)選舉區$|^District (\d+)$/.exec(name)
 return match?t('people.officialDistrict',{n:Number(match[1]??match[2])}):name
}
export function officialPartyLabel(party:number,raw?:string){
 if(currentLocale()==='zh-TW')return raw??partyName(party)
 if(party<3||!raw)return partyName(party)
 if(raw==='無黨籍'||raw==='無黨籍及未經政黨推薦')return t('party.independent')
 return raw
}
export const personStatus=(p:Person)=>p[8]?t('people.officialStatus.'+p[8]):p[6]
