import {defineStore} from 'pinia'
import {computed,markRaw,ref,watch} from 'vue'
import {useEventListener,useMediaQuery,useStorage} from '@vueuse/core'
import {loadingStrategy,type LoadingMode} from '@/lib/loadingPolicy'
import {createMotionPolicy} from '@/lib/motionPolicy'

// User preference is persisted; OS reduced motion always takes priority.
export const useDisplayStore=defineStore('display',()=>{
 const animateData=useStorage('election-data-motion',true)
 const loadingPreference=useStorage<LoadingMode>('election-loading-mode','shimmer')
 const loadingPresentation=computed(()=>loadingStrategy(loadingPreference.value))
 const loadingMode=computed({get:()=>loadingPresentation.value.mode,set:(mode:LoadingMode)=>{loadingPreference.value=loadingStrategy(mode).mode}})
 const directoryView=useStorage<'auto'|'list'|'table'>('election-directory-view','auto')
 const seatChartView=useStorage<'chart'|'legend'>('election-seat-chart-view','chart')
 const reducedMotion=useMediaQuery('(prefers-reduced-motion: reduce)')
 const pageVisible=ref(typeof document==='undefined'||!document.hidden)
 if(typeof document!=='undefined')useEventListener(document,'visibilitychange',()=>{pageVisible.value=!document.hidden})
 const effectiveMotion=computed(()=>animateData.value&&!reducedMotion.value&&pageVisible.value)
 const motionPolicy=markRaw(createMotionPolicy(effectiveMotion.value))
 watch(effectiveMotion,on=>motionPolicy.setEnabled(on),{flush:'sync'})
 return {animateData,reducedMotion,effectiveMotion,motionPolicy,directoryView,seatChartView,loadingMode,loadingPresentation}
})
