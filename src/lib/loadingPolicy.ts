export const loadingModes=['shimmer','static','none'] as const
export type LoadingMode=typeof loadingModes[number]
export type LoadingState='ready'|'loading'|'error'|'empty'
type LoadingInput={hasData:boolean;pending:boolean;failed?:boolean}
interface LoadingStrategy {readonly mode:LoadingMode;readonly placeholder:boolean;readonly animate:boolean}
const strategies:Record<LoadingMode,LoadingStrategy>={
 shimmer:{mode:'shimmer',placeholder:true,animate:true},
 static:{mode:'static',placeholder:true,animate:false},
 none:{mode:'none',placeholder:false,animate:false}
}
export function loadingStrategy(value:unknown):LoadingStrategy{
 return typeof value==='string'&&loadingModes.includes(value as LoadingMode)?strategies[value as LoadingMode]:strategies.shimmer
}
export function loadingState({hasData,pending,failed}:LoadingInput):LoadingState{
 return hasData?'ready':pending?'loading':failed?'error':'empty'
}
