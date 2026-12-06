export const policyPages={
 disclaimer:['scope','data','reliance','revision'],
 privacy:['hosting','device','metrics','rights'],
 terms:['use','reuse','availability','rights'],
 editorial:['sources','presentation','ai','funding'],
 corrections:['report','review','history'],
} as const

export type PolicyPage=keyof typeof policyPages
export const policyRoutes=Object.keys(policyPages) as PolicyPage[]
export const transparencyRoutes=[...policyRoutes,'sources'] as const
export const resultRoutes=['/overview','/mayor','/council','/people'] as const
