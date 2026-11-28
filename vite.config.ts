import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import snapshot from './src/snapshot.json'
const proxy:Record<string,{target:string;changeOrigin:boolean;rewrite:()=>string}>={}
snapshot.rows.forEach((row,i)=>{proxy['^/api/source/council-'+i+'$']={target:'https://www.poliwave.com',changeOrigin:true,rewrite:()=>'/tw/live/local-2026-councils/'+row[6]+'?lang=zh-Hant'}})
proxy['^/api/source/mayor$']={target:'https://www.poliwave.com',changeOrigin:true,rewrite:()=>'/tw/live/local-2026?lang=zh-Hant'}
proxy['^/api/source/geo$']={target:'https://geo.maderaojen.me',changeOrigin:true,rewrite:()=>'/datasets/tw-counties/releases/v1/2026-08-07.1/data.geojson'}
export default defineConfig({base:'./',plugins:[vue()],server:{proxy},preview:{proxy}})
