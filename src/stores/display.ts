import {defineStore} from 'pinia'
import {computed} from 'vue'
import {useMediaQuery,useStorage} from '@vueuse/core'

// User preference is persisted; OS reduced motion always takes priority.
export const useDisplayStore=defineStore('display',()=>{
 const animateData=useStorage('election-data-motion',true)
 const directoryView=useStorage<'auto'|'list'|'table'>('election-directory-view','auto')
 const seatChartView=useStorage<'chart'|'legend'>('election-seat-chart-view','chart')
 const reducedMotion=useMediaQuery('(prefers-reduced-motion: reduce)')
 const effectiveMotion=computed(()=>animateData.value&&!reducedMotion.value)
 return {animateData,reducedMotion,effectiveMotion,directoryView,seatChartView}
})
