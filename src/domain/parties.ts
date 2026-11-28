import {t} from '@/i18n'
// Index order is the data model's party index: 0 DPP, 1 KMT, 2 TPP, 3 other, 4 pending.
const KEYS=['dpp','kmt','tpp','other','pending']
export const partyName=(i:number)=>t('party.name.'+KEYS[i])
export const partyShort=(i:number)=>t('party.short.'+KEYS[i])
export const partyNames=(n=KEYS.length)=>KEYS.slice(0,n).map((_,i)=>partyName(i))
// Party data colours only; never reuse them as UI brand colours (DESIGN.md).
export const PARTY_COLORS=['#36c89a','#729bff','#39d4da','#b7a9c8','#a69b90']
export const mayorLabels=()=>[...partyNames(4),t('party.mayorPending')]
// Filter options shared by the mayor races list and the people directory.
export const partyFilterOptions=()=>[['all',t('filter.allParties')],...partyNames(4).map((n,i)=>[String(i),n] as const)] as const
