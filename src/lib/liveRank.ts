import {createMotionEffect} from './motion'
import {rankOffset} from './liveNumber'
// The actual DOM order changes immediately. A short composited cue avoids FLIP layout reads.
export const liveRank=createMotionEffect<number>((next,previous)=>{
 const offset=rankOffset(previous,next,true,true)
 if(!offset)return
 return {frames:[{transform:'translateY('+offset+'px)',opacity:.85},{transform:'translateY(0)',opacity:1}],duration:220}
})
