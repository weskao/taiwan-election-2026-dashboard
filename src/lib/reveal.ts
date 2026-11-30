// Explicit selection only (never hover or refresh): reveal a relevant card or heading when it is
// outside the usable viewport, honouring its scroll margins and optionally focusing its heading.
// focus=false for a lens switch, so the toggle keeps focus for its arrow keys.
export function reveal(el:HTMLElement|null,focus=true){
 if(!el)return
 const r=el.getBoundingClientRect(),cs=getComputedStyle(el)
 const top=parseFloat(cs.scrollMarginTop)||0,bottom=parseFloat(cs.scrollMarginBottom)||0,room=innerHeight-top-bottom
 if(r.top<top||r.bottom>innerHeight-bottom)
  el.scrollIntoView({behavior:document.documentElement.dataset.dataMotion==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:r.height>room||r.top<top?'start':'end',inline:'nearest'})
 if(focus)el.querySelector<HTMLElement>('[data-inspector-heading]')?.focus({preventScroll:true})
}
