import {fileURLToPath,URL} from 'node:url'
import {readFileSync} from 'node:fs'
import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
export default defineConfig({base:'./',define:{__BUNDLED_CEC_SNAPSHOT__:readFileSync(new URL('./public/data/cec.json',import.meta.url),'utf8')},plugins:[vue(),tailwindcss()],resolve:{alias:{'@':fileURLToPath(new URL('./src',import.meta.url))}}})
