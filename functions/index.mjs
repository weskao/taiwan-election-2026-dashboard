import {initializeApp} from 'firebase-admin/app'
import {getFirestore,FieldValue,Timestamp} from 'firebase-admin/firestore'
import {onCall,HttpsError} from 'firebase-functions/v2/https'
import {createHash} from 'node:crypto'
import {nextVisit,trafficWritesEnabled} from './traffic-policy.mjs'
initializeApp()
const db=getFirestore()
const sessions=db.collection('trafficSessions'),totals=db.doc('traffic/aggregate')
let cached
// ponytail: approximate active count cached per instance; use sharded counters if measured load requires it.
async function metrics(now){
 if(cached&&now-cached.updatedAt<30000)return cached
 const [active,total]=await Promise.all([
  sessions.where('lastSeen','>=',now-180000).count().get(),
  totals.get()
 ])
 const totalVisits=total.data()?.totalVisits??0
 cached={online:Math.min(active.data().count,totalVisits),totalVisits,updatedAt:now}
 return cached
}
export const trafficHeartbeat=onCall({region:'asia-east1',enforceAppCheck:true,maxInstances:3,timeoutSeconds:15,cors:['https://weskao.github.io']},async request=>{
 if(!trafficWritesEnabled)throw new HttpsError('failed-precondition','Traffic collection is not enabled')
 if(!request.auth||request.auth.token.firebase?.sign_in_provider!=='anonymous')throw new HttpsError('unauthenticated','Anonymous authentication required')
 if(request.data&&Object.keys(request.data).length)throw new HttpsError('invalid-argument','Unexpected data')
 const now=Date.now(),key=createHash('sha256').update(request.auth.uid).digest('hex'),session=sessions.doc(key)
 const changed=await db.runTransaction(async transaction=>{
  const previous=(await transaction.get(session)).data()
  const next=nextVisit(previous?.lastSeen,now)
  if(!next.write)return false
  transaction.set(session,{lastSeen:now,expiresAt:Timestamp.fromMillis(now+86400000)})
  if(next.increment)transaction.set(totals,{totalVisits:FieldValue.increment(1)},{merge:true})
  return next.increment
 })
 if(changed)cached=undefined
 return metrics(now)
})
