export async function loadGeometry():Promise<unknown>{
 const r=await fetch(import.meta.env.BASE_URL+'maps/tw-counties.geojson')
 if(!r.ok)throw new Error('error.geometryHttp',{cause:{status:r.status}})
 return r.json()
}
