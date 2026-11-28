// Only public CEC result fragments are allowlisted; no arbitrary URLs.
// CEC county codes, in the same order as snapshot.json rows (臺北市 … 連江縣).
export const cecCodes=["63000","65000","68000","66000","67000","64000","10002","10004","10005","10007","10008","10009","10010","10013","10014","10015","10016","10017","10018","10020","09020","09007"] as const
// Only indexed pages actually located on the CEC public results site; extend after verifying the full official district index.
export const councilDistricts=[
 {county:3,district:1},{county:3,district:2},{county:3,district:3},{county:3,district:7},{county:3,district:11},{county:3,district:12},{county:3,district:13},{county:17,district:1}
] as const
export function upstream(key:string):string|null{
 const council=councilDistricts.find(d=>key==='council-'+d.county+'-'+d.district)
 if(council)return 'https://vote.cec.gov.tw/2026-local/zh-TW/T1/'+cecCodes[council.county]+String(council.district).padStart(2,'0')+'0000000000.html'
 const match=/^mayor-(0|[1-9]\d*)$/.exec(key)
 const code=match&&cecCodes[Number(match[1])]
 return code?'https://vote.cec.gov.tw/2026-local/zh-TW/TC/'+code+'000000000000.html':null
}
