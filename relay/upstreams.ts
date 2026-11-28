// Only public election pages are allowlisted; no arbitrary URLs.
const slugs=["taipei-city","new-taipei-city","taoyuan-city","taichung-city","tainan-city","kaohsiung-city","yilan-county","hsinchu-county","miaoli-county","changhua-county","nantou-county","yunlin-county","chiayi-county","pingtung-county","taitung-county","hualien-county","penghu-county","keelung-city","hsinchu-city","chiayi-city","kinmen-county","lienchiang-county"] as const
export function upstream(key:string):string|null{
 if(key==='mayor')return 'https://www.poliwave.com/tw/live/local-2026?lang=zh-Hant'
 const match=/^council-(0|[1-9]\d*)$/.exec(key)
 if(!match)return null
 const slug=slugs[Number(match[1])]
 return slug?'https://www.poliwave.com/tw/live/local-2026-councils/'+slug+'?lang=zh-Hant':null
}
