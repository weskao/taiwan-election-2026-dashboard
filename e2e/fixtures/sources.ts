import {readFileSync} from 'node:fs'
// Playwright's TS transform can remove JSON import attributes. Read the same
// source registry as the application without loading browser/relay modules.
export const config:typeof import('../../config/sources.json')=JSON.parse(readFileSync(new URL('../../config/sources.json',import.meta.url),'utf8'))
export const cecCodes=config.cec.countyCodes
export const councilDistricts=config.cec.councilSeatGroups.flatMap((groups,county)=>groups.flat().map((seats,i)=>({county,district:i+1,seats})))
