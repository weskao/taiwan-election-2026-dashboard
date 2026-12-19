import {inject,provide} from 'vue'
import {useElectionStore} from '@/stores/election'

const entryRevision=Symbol('roster-entry-revision')

// An explicitly opened surface may enter even if a snapshot was accepted in
// the same render. Newly ranked rows of an already open surface must not.
export function provideRosterEntrance(){
 provide(entryRevision,useElectionStore().dataRevision)
}
export function useRosterEntrance(){
 const store=useElectionStore(),enteredAt=inject<number>(entryRevision,-1)
 return ()=>!store.isPresentingRefresh()||store.dataRevision===enteredAt
}
