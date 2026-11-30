export type RefreshChanges={mayors:number;districts:number;counties:number;history:boolean}
export type RefreshFeedback=RefreshChanges&{state:'changed'|'unchanged'|'partial'|'failed'}
export const emptyRefreshChanges=():RefreshChanges=>({mayors:0,districts:0,counties:0,history:false})
export function refreshFeedback(changes:RefreshChanges,available:boolean,partial:boolean):RefreshFeedback{
 const changed=changes.mayors>0||changes.districts>0||changes.history
 return {state:!available?'failed':partial?(changed?'partial':'failed'):changed?'changed':'unchanged',...changes}
}
