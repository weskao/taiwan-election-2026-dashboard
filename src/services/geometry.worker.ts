import {makePaths} from '../domain/geo.ts'
import type {GeometryReply} from './geometry'

const scope=self as unknown as {
 onmessage:(event:MessageEvent<string>)=>void
 postMessage:(reply:GeometryReply)=>void
}
scope.onmessage=({data})=>{
 try{scope.postMessage({paths:makePaths(JSON.parse(data))})}
 catch(error){scope.postMessage({message:error instanceof Error?error.message:String(error),cause:error instanceof Error?error.cause:undefined})}
}
