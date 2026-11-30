type VoteCandidate={id:string;name:string;votes:number|null;rate:number|null}
export function voteGap(scope:string|number,candidates:readonly VoteCandidate[]){
 if(candidates.length!==2)return null
 const [a,b]=candidates
 if(!a.id||!b.id||a.id===b.id||[a,b].some(c=>!c.name.trim()||c.name==='—'||c.votes===null||!Number.isSafeInteger(c.votes)||c.votes<0))return null
 const points=a.rate!==null&&b.rate!==null&&Number.isFinite(a.rate)&&Number.isFinite(b.rate)?Math.abs(a.rate-b.rate):null
 return {votes:Math.abs(a.votes!-b.votes!),points,identity:JSON.stringify([String(scope),...[a.id,b.id].sort()])}
}
