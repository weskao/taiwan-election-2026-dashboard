// Index order is the data model's party index: 0 DPP, 1 KMT, 2 TPP, 3 other, 4 pending.
export const PARTY_NAMES=['民主進步黨','中國國民黨','台灣民眾黨','其他及無黨籍','尚待確認']
export const SHORT_LABELS=['民進黨','國民黨','民眾黨','其他／無黨籍','待確認']
// Party data colours only; never reuse them as UI brand colours (DESIGN.md).
export const PARTY_COLORS=['#36c89a','#729bff','#39d4da','#b7a9c8','#a69b90']
export const MAYOR_LABELS=[...PARTY_NAMES.slice(0,4),'開票未完成']
// Filter options shared by the mayor races list and the people directory.
export const PARTY_FILTER_OPTIONS=[['all','全部政黨'],...PARTY_NAMES.slice(0,4).map((n,i)=>[String(i),n] as const)] as const
