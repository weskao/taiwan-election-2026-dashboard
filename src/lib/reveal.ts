// After a click selects a county or switches the lens (never on hover or refresh): scroll the detail card
// into view only when it is not fully visible, honouring its scroll-margins, then focus its heading.
// focus=false for a lens switch, so the toggle keeps focus for its arrow keys.
export function reveal(el:HTMLElement|null,focus=true){
 if(!el)return
 const r=el.getBoundingClientRect(),cs=getComputedStyle(el)
 const top=parseFloat(cs.scrollMarginTop)||0,bottom=parseFloat(cs.scrollMarginBottom)||0,room=innerHeight-top-bottom
 if(r.top<top||r.bottom>innerHeight-bottom)
  el.scrollIntoView({behavior:document.documentElement.dataset.dataMotion==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:r.height>room||r.top<top?'start':'end'})
 if(focus)el.querySelector<HTMLElement>('[data-inspector-heading]')?.focus({preventScroll:true})
}
