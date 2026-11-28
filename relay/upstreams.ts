// Only public CEC result fragments are allowlisted; no arbitrary URLs.
// CEC county codes, in the same order as snapshot.json rows (臺北市 … 連江縣).
export const cecCodes=["63000","65000","68000","66000","67000","64000","10002","10004","10005","10007","10008","10009","10010","10013","10014","10015","10016","10017","10018","10020","09020","09007"] as const
export function upstream(key:string):string|null{
 const match=/^mayor-(0|[1-9]\d*)$/.exec(key)
 const code=match&&cecCodes[Number(match[1])]
 return code?'https://vote.cec.gov.tw/2026-local/zh-TW/TC/'+code+'000000000000.html':null
}
