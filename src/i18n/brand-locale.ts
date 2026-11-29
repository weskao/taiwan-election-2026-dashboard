// Chinese language preferences, including Cantonese and Mandarin aliases, use Traditional Chinese.
export function resolveBrandLocale(locale:string):'zh-TW'|'en' {
 const language=locale.trim().replaceAll('_','-').split('-')[0]?.toLowerCase()
 return language==='zh'||language==='yue'||language==='cmn'?'zh-TW':'en'
}

export function resolveUiLocale(preference:string,systemLocale:string):'zh-TW'|'en' {
 return preference==='zh-TW'||preference==='en'?preference:resolveBrandLocale(systemLocale)
}
