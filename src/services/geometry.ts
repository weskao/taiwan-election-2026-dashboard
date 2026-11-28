export async function loadGeometry():Promise<unknown>{
 const r=await fetch(import.meta.env.BASE_URL+'maps/tw-counties.geojson')
 if(!r.ok)throw Error('圖資 HTTP '+r.status)
 return r.json()
}
