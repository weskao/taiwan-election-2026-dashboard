// Fixed CEC sources; never accept arbitrary URLs.
// County order matches snapshot.json. District seat counts and types are from CEC announcement
// 中選務字第1153150253號 (2026-08-20), pp. 3–16:
// https://web.cec.gov.tw/api/file/b8a3fa70-cdbd-470a-9622-e247faaa6ca0.pdf
export const cecCodes=["63000","65000","68000","66000","67000","64000","10002","10004","10005","10007","10008","10009","10010","10013","10014","10015","10016","10017","10018","10020","09020","09007"] as const
// Each county: regional / plains indigenous / mountain indigenous; entries are district seat counts.
const seatGroups=[
 [[12,9,9,8,8,13],[1],[1]],
 [[4,5,7,9,9,6,3,9,5,1,4],[4],[2]],
 [[12,5,5,4,2,2,11,6,4,3,1,2],[4],[4]],
 [[3,5,5,5,6,5,4,7,3,3,4,4,6,2],[1],[1,1]],
 [[5,5,3,1,5,6,7,6,6,5,6],[1],[1]],
 [[3,3,5,9,5,4,8,5,8,7,4],[1],[1,1,1]],
 [[7,2,3,2,2,5,3,4,1,2],[1],[1,1]],
 [[4,9,5,3,2,2,1,1,5,1,1],[1],[1,1]],
 [[9,3,5,9,8,2],[1],[1]],
 [[12,7,6,9,5,4,5,5],[1],[1]],
 [[10,9,3,5,7],[1],[1,1]],
 [[10,6,9,6,7,5],[1],[1]],
 [[8,8,4,6,3,7],[],[1]],
 [[12,8,10,8,4,3,1],[1],[1,1,1,1,1,1,1,1]],
 [[10,1,2,2,1,1],[3,1,1,1,2],[1,1,1,1,1]],
 [[9,1,10,3],[4,2,1],[1,1,1]],
 [[11,3,2,1,1,1],[],[]],
 [[4,5,3,4,7,3,4],[1],[1]],
 [[12,4,2,9,6],[1],[1]],
 [[10,13],[],[]],
 [[10,7,2],[],[]],
 [[5,2,1,1],[],[]]
] as const
export const councilDistricts=seatGroups.flatMap((groups,county)=>{
 let district=0
 return groups.flatMap((seats,i)=>seats.map(n=>({county,district:++district,type:'T'+(i+1),seats:n})))
})
export const councilKey=(d:{county:number;district:number})=>'council-'+d.county+'-'+d.district
export const councilSeats=seatGroups.map(groups=>groups.flat().reduce((a,b)=>a+b,0 as number))
export const councilSource='https://vote.cec.gov.tw/2026-local/zh-TW/indexP.html?cr=0'
export const councilAnnouncement='https://web.cec.gov.tw/api/file/b8a3fa70-cdbd-470a-9622-e247faaa6ca0.pdf'
export function upstream(key:string):string|null{
 const council=councilDistricts.find(d=>key===councilKey(d))
 if(council)return 'https://vote.cec.gov.tw/2026-local/zh-TW/'+council.type+'/'+cecCodes[council.county]+String(council.district).padStart(2,'0')+'0000000000.html'
 const match=/^mayor-(0|[1-9]\d*)$/.exec(key)
 const code=match&&cecCodes[Number(match[1])]
 return code?'https://vote.cec.gov.tw/2026-local/zh-TW/TC/'+code+'000000000000.html':null
}
