import {parseSnapshot} from '../domain/snapshotValidation'
import type {CecSnapshot} from './cecSnapshot'
const scope=self as unknown as {onmessage:(event:MessageEvent<string>)=>void;postMessage:(result:{snapshot:CecSnapshot}|{error:true})=>void}
scope.onmessage=({data})=>{
 try{scope.postMessage({snapshot:parseSnapshot(data)})}
 catch{scope.postMessage({error:true})}
}
