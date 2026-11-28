import config from '../config/sources.json' with {type:'json'}
export const cecCodes=config.cec.countyCodes
export const councilDistricts=config.cec.councilDistricts
export const sourceLinks={
 mayor:new URL(config.cec.mayorIndex,config.cec.baseUrl).href,
 council:new URL(config.cec.councilIndex,config.cec.baseUrl).href,
 geometry:config.geometry.website
}
export const mayorKeys=cecCodes.map((_,i)=>'mayor-'+i)
export const councilKeys=councilDistricts.map(d=>'council-'+d.county+'-'+d.district)
export function upstream(key:string):string|null{
 const council=councilDistricts.find(d=>key==='council-'+d.county+'-'+d.district)
 if(council)return new URL(config.cec.councilPath.replace('{county}',cecCodes[council.county]).replace('{district}',String(council.district).padStart(2,'0')),config.cec.baseUrl).href
 const match=/^mayor-(0|[1-9]\d*)$/.exec(key)
 const code=match&&cecCodes[Number(match[1])]
 return code?new URL(config.cec.mayorPath.replace('{county}',code),config.cec.baseUrl).href:null
}
