import english from '../src/i18n/en.json' with {type:'json'}
import traditionalChinese from '../src/i18n/zh-TW.json' with {type:'json'}

const messages={
 'zh-TW':{official:'操作示範 · 中選會快照',synthetic:'操作示範 · 模擬資料，非實際選舉結果'},
 en:{official:'Recorded demo · CEC snapshot',synthetic:'Recorded demo · Demonstration data, not election results'},
}
const snapshotTime=new Intl.DateTimeFormat('en-GB',{
 timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',
})
export function mediaNotice(locale,kind,timestamp){
 const copy=messages[locale]
 if(!copy||!Object.hasOwn(copy,kind))throw new Error('Unrecognized capture dataset or language')
 if(kind==='synthetic')return copy.synthetic
 const when=Date.parse(timestamp)
 if(!Number.isFinite(when))throw new Error('Invalid CEC snapshot timestamp')
 const {year,month,day,hour,minute}=Object.fromEntries(snapshotTime.formatToParts(when).map(({type,value})=>[type,value]))
 return `${copy.official} · ${year}.${month}.${day} ${hour}:${minute} UTC+8`
}

export const mediaStripHeight=48
const escapeHtml=text=>text.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))
// Capture as a strip outside the app viewport: never conceal map labels, controls, or recorded touch targets.
export function mediaStrip(locale,notice){
 if(!Object.hasOwn(messages,locale))throw new Error('Unrecognized capture language')
 return `<!doctype html><html lang="${locale}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <style>*{box-sizing:border-box}body{margin:0}aside{height:${mediaStripHeight}px;padding:0 12px;display:flex;align-items:center;border-top:1px solid #e6ae83;color:#f8eee5;background:#211c20;font:600 13px/1.3 system-ui,sans-serif}</style>
 <aside>${escapeHtml(notice)}</aside></html>`
}

// A share card describes the site, not a stale or simulated race. Only trusted embedded branding is accepted.
export function shareCard(image){
 if(!/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(image))throw new Error('Expected an embedded WebP image')
 return `<!doctype html><html lang="zh-TW"><meta charset="utf-8"><title>${traditionalChinese.app.name}</title>
 <style>
 *{box-sizing:border-box}body{margin:0;color:#f8eee5;background:linear-gradient(132deg,#151214,#282026 75%,#302229);font-family:system-ui,sans-serif}
 main{height:630px;display:grid;grid-template-columns:1fr auto;align-items:center;gap:44px;padding:84px;border-top:10px solid #e6ae83}
 h1{font-size:76px;margin:20px 0 0;letter-spacing:.04em}
 p{margin:0}.name{font-size:50px}.tag{color:#e6ae83;font-size:24px;font-weight:650;letter-spacing:.04em}
 .subtitle{font-size:24px;color:#d8c7be;margin-top:28px;line-height:1.5}
 img{width:224px;height:224px;border-radius:26px;box-shadow:0 20px 75px #0009}
 </style><main><section><p class="tag">非官方 · <span lang="en">Unofficial</span></p>
 <h1>${traditionalChinese.app.name}</h1><p class="name" lang="en">${english.app.name}</p>
 <p class="subtitle">台灣選舉資料與分析<br><span lang="en">Taiwan election data and analysis</span></p>
 </section><img src="${image}" alt=""></main></html>`
}
