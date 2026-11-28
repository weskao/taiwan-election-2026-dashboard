import {fileURLToPath,URL} from 'node:url'
import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import {cecCodes,councilDistricts,upstream} from './relay/upstreams.ts'
const proxy:Record<string,{target:string;changeOrigin:boolean;rewrite:()=>string}>={}
const keys=[...cecCodes.map((_,i)=>'mayor-'+i),...councilDistricts.map(d=>'council-'+d.county+'-'+d.district)]
for(const key of keys){
 const u=new URL(upstream(key)!)
 proxy['^/api/source/'+key+'$']={target:u.origin,changeOrigin:true,rewrite:()=>u.pathname}
}
proxy['^/api/source/geo$']={target:'https://geo.maderaojen.me',changeOrigin:true,rewrite:()=>'/datasets/tw-counties/releases/v1/2026-08-07.1/data.geojson'}
export default defineConfig({base:'./',plugins:[vue(),tailwindcss()],resolve:{alias:{'@':fileURLToPath(new URL('./src',import.meta.url))}},server:{proxy},preview:{proxy}})
