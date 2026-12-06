import {shouldCollectTraffic,trafficReleasePolicy,validMetrics,type TrafficMetrics} from '@/domain/traffic'

const projectId=import.meta.env.VITE_TRAFFIC_PROJECT_ID
const apiKey=import.meta.env.VITE_TRAFFIC_API_KEY
const appId=import.meta.env.VITE_TRAFFIC_APP_ID
const siteKey=import.meta.env.VITE_TRAFFIC_RECAPTCHA_SITE_KEY
export const trafficEnabled=shouldCollectTraffic({
 production:import.meta.env.PROD,href:location.href,configured:!!(projectId&&apiKey&&appId&&siteKey),
},trafficReleasePolicy)
const sdk='https://www.gstatic.com/firebasejs/13.4.0/'
let client:Promise<()=>Promise<TrafficMetrics|undefined>>|undefined
async function initialize(){
 const [appSdk,authSdk,checkSdk,functionsSdk]=await Promise.all(
  ['firebase-app.js','firebase-auth.js','firebase-app-check.js','firebase-functions.js'].map(file=>import(/* @vite-ignore */ sdk+file))
 )
 const app=appSdk.initializeApp({projectId,apiKey,appId,authDomain:projectId+'.firebaseapp.com'},'election-atlas-traffic')
 checkSdk.initializeAppCheck(app,{provider:new checkSdk.ReCaptchaV3Provider(siteKey),isTokenAutoRefreshEnabled:true})
 const auth=authSdk.getAuth(app)
 await auth.authStateReady()
 if(!auth.currentUser)await authSdk.signInAnonymously(auth)
 const call=functionsSdk.httpsCallable(functionsSdk.getFunctions(app,'asia-east1'),'trafficHeartbeat',{timeout:8000})
 return async()=>validMetrics((await call({})).data)
}
export async function trafficHeartbeat(){
 if(!trafficEnabled||document.hidden)return
 try{
  client??=initialize()
  return await (await client)()
 }catch{client=undefined;return undefined}
}
