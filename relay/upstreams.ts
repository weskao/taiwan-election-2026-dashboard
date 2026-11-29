import config from '../config/sources.json' with {type:'json'}
export const cecCodes=config.cec.countyCodes
const seatGroups=config.cec.councilSeatGroups
export const councilDistricts=seatGroups.flatMap((groups,county)=>{
 let district=0
 return groups.flatMap((seats,i)=>seats.map(n=>({county,district:++district,type:'T'+(i+1),seats:n})))
})
export const councilKey=(d:{county:number;district:number})=>'council-'+d.county+'-'+d.district
export const councilSeats=seatGroups.map(groups=>groups.flat().reduce((a,b)=>a+b,0))
export const sourceLinks={
 mayor:new URL(config.cec.mayorIndex,config.cec.baseUrl).href,
 council:new URL(config.cec.councilIndex,config.cec.baseUrl).href,
 geometry:config.geometry.website
}
export const councilSource=sourceLinks.council
export const councilAnnouncement=config.cec.councilAnnouncement
export const mayorKeys=cecCodes.map((_,i)=>'mayor-'+i)
export const councilKeys=councilDistricts.map(councilKey)
export function upstream(key:string):string|null{
 const council=councilDistricts.find(d=>key===councilKey(d))
 if(council)return new URL(config.cec.councilPath.replace('{type}',council.type).replace('{county}',cecCodes[council.county]).replace('{district}',String(council.district).padStart(2,'0')),config.cec.baseUrl).href
 const match=/^mayor-(0|[1-9]\d*)$/.exec(key)
 const code=match&&cecCodes[Number(match[1])]
 return code?new URL(config.cec.mayorPath.replace('{county}',code),config.cec.baseUrl).href:null
}
