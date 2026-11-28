import {createI18n} from 'vue-i18n'

export const DEFAULT_LOCALE='zh-TW'
// Every ./<locale>.json file is a locale; adding one needs no code change here.
const messages=Object.fromEntries(Object.entries(import.meta.glob('./*.json',{eager:true,import:'default'})).map(([p,m])=>[p.slice(2,-5),m])) as Record<string,never>
export const i18n=createI18n({legacy:false,locale:DEFAULT_LOCALE,fallbackLocale:DEFAULT_LOCALE,messages})

// Keys are plain strings (built dynamically in places), so the schema-typed overloads are narrowed away.
const g=i18n.global as unknown as {
 t:(key:string,params?:Record<string,unknown>)=>string
 te:(key:string)=>boolean
 locale:{value:string}
}
export const t=g.t
export const currentLocale=()=>g.locale.value
// Text held in state is a key plus params, translated only when rendered.
export type Msg={key:string;params?:Record<string,unknown>}
export const msg=(m:Msg)=>t(m.key,m.params)
// Thrown errors carry a message key (params in `cause`), so node-run parsers need no i18n import.
export const errorText=(e:unknown)=>e instanceof Error?g.te(e.message)?t(e.message,e.cause as Record<string,unknown>|undefined):e.message:String(e)
