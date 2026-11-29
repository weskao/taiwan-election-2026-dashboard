import zh from './zh-TW.json'
import en from '../../config/app-brand.en.json'
import {resolveBrandLocale} from './brand-locale'

export function applyInstallBrand(){
 const locale=resolveBrandLocale(navigator.languages?.[0]??navigator.language??'')
 const brand=locale==='zh-TW'?zh.app:en
 const manifest=document.querySelector<HTMLLinkElement>('link[rel="manifest"]')
 if(manifest)manifest.href=import.meta.env.BASE_URL+(locale==='zh-TW'?'manifest.zh-TW.webmanifest':'manifest.webmanifest')
 const appleTitle=document.querySelector<HTMLMetaElement>('meta[name="apple-mobile-web-app-title"]')
 if(appleTitle)appleTitle.content=brand.shortName
}
