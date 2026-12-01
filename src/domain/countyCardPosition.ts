// Stable geometry independent of the selected lens and its content.
export type Rect={x:number;y:number;width:number;height:number}
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v))
export function placeCountyCard(bounds:Rect,county:Rect):Rect|null{
 const left=bounds.x+8,top=bounds.y+8,right=bounds.x+bounds.width-8,bottom=bounds.y+bounds.height-8
 const width=Math.min(320,right-left),height=Math.min(420,bottom-top)
 const cx=county.x+county.width/2,cy=county.y+county.height/2
 const y=clamp(cy-height/2,top,bottom-height),x=clamp(cx-width/2,left,right-width)
 const east=clamp(county.x+county.width+12,left,right),west=clamp(county.x-12,left,right)
 const south=clamp(county.y+county.height+12,top,bottom),north=clamp(county.y-12,top,bottom)
 const wEast=Math.min(width,right-east),wWest=Math.min(width,west-left)
 const hSouth=Math.min(height,bottom-south),hNorth=Math.min(height,north-top)
 const options:Rect[]=[
  {x:east,y,width:wEast,height},
  {x:west-wWest,y,width:wWest,height},
  {x,y:south,width,height:hSouth},
  {x,y:north-hNorth,width,height:hNorth}
 ]
 return options.filter(r=>r.width>=224&&r.height>=216).sort((a,b)=>b.width*b.height-a.width*a.height)[0]??null
}

// Desktop never switches to a bottom sheet merely because the map has narrow gutters.
// Prefer non-overlapping placement; otherwise keep the compact card inside the visible map.
export function placeDesktopCountyCard(bounds:Rect,county:Rect):Rect{
 const preferred=placeCountyCard(bounds,county)
 if(preferred)return preferred
 const width=Math.max(0,Math.min(320,bounds.width-16)),height=Math.max(0,Math.min(420,bounds.height-16))
 const left=bounds.x+8,right=bounds.x+bounds.width-8-width,top=bounds.y+8,bottom=bounds.y+bounds.height-8-height
 const x=county.x+county.width/2<bounds.x+bounds.width/2?right:left
 return {x,y:clamp(county.y+county.height/2-height/2,top,bottom),width,height}
}
