import {fileURLToPath,URL} from 'node:url'
import {readFileSync} from 'node:fs'
import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import {rejectUnreviewedPublicModules} from './scripts/public-modules.mjs'
import {parseCorrections} from './src/domain/transparency.ts'

const root=fileURLToPath(new URL('./',import.meta.url))
parseCorrections(JSON.parse(readFileSync(new URL('./config/material-corrections.json',import.meta.url),'utf8')))
export default defineConfig({
 base:'./',
 define:{__BUNDLED_CEC_SNAPSHOT__:readFileSync(new URL('./public/data/cec.json',import.meta.url),'utf8')},
 plugins:[vue(),tailwindcss(),rejectUnreviewedPublicModules(root)],
 worker:{plugins:()=>[rejectUnreviewedPublicModules(root)]},
 resolve:{alias:{'@':fileURLToPath(new URL('./src',import.meta.url))}},
})
