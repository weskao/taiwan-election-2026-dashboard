import {expect,type Locator} from '@playwright/test'

// County labels deliberately have their own pointer targets. A polygon bounding
// box centre can be sea, a different county or another county's label.
// Use a real hit-tested point, not force:true or synthetic click events.
export async function interactWithCounty(path:Locator,action:'tap'|'hover'|'click'){
 const page=path.page()
 await expect(path).toBeVisible()
 const map=page.getByTestId('map')
 await expect(map).toHaveAttribute('data-label-mode','full')
 await path.evaluate(el=>{
  const svg=(el as SVGElement).ownerSVGElement!
  const r=svg.getBoundingClientRect()
  const top=document.querySelector('header')?.getBoundingClientRect().bottom??0
  const nav=document.querySelector('[data-testid="tab-bar"]')
  const bottom=nav&&getComputedStyle(nav).position==='fixed'?nav.getBoundingClientRect().top:innerHeight
  if(r.top<top-1||r.bottom>bottom+1)window.scrollBy({top:r.top-top,behavior:'instant'})
 })
 let point:{x:number;y:number}|null=null
 await expect.poll(async()=>{
  point=await path.evaluate((el,action)=>{
   const svg=(el as SVGElement).ownerSVGElement!,id=el.getAttribute('data-county-path')
   const label=svg.querySelector('[data-map-county="'+id+'"]')
   const rect=label?.querySelector('.map-label-target'),text=label?.querySelector('text')
   const candidates=action==='tap'?[rect,text,el]:[el,text,rect]
   const top=document.querySelector('header')?.getBoundingClientRect().bottom??0
   const nav=document.querySelector('[data-testid="tab-bar"]')
   const bottom=nav&&getComputedStyle(nav).position==='fixed'?nav.getBoundingClientRect().top:innerHeight
   for(const node of candidates){
    if(!node)continue
    const r=node.getBoundingClientRect()
    for(const fy of [.5,.1,.25,.75,.9])for(const fx of [.5,.25,.75,.1,.9]){
     const x=r.left+r.width*fx,y=r.top+r.height*fy
     if(x<0||x>=innerWidth||y<top||y>=bottom)continue
     const hit=document.elementFromPoint(x,y)
     if(hit===el||hit?.closest('[data-map-county]')===label)return {x,y}
    }
   }
   return null
  },action)
  return point!==null
 }).toBe(true)
 const {x,y}=point!
 if(action==='tap')await page.touchscreen.tap(x,y)
 else if(action==='hover')await page.mouse.move(x,y)
 else await page.mouse.click(x,y)
}
