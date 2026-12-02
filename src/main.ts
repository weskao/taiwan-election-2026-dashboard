import {createApp} from 'vue'
import {createPinia} from 'pinia'
import './styles/main.css'
import App from './App.vue'
import {router} from './router'
import {i18n} from './i18n'
import {applyInstallBrand} from './i18n/install-brand'
import {dataReveal,loadingReveal} from './lib/dataReveal'
import {liveRank} from './lib/liveRank'
import {liveCue,liveGeometry} from './lib/liveCue'
applyInstallBrand()
window.addEventListener('languagechange',applyInstallBrand)
createApp(App).use(createPinia()).use(router).use(i18n).directive('data-reveal',dataReveal).directive('loading-reveal',loadingReveal).directive('live-rank',liveRank).directive('live-cue',liveCue).directive('live-geometry',liveGeometry).mount('#app')
