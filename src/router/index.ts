import {createRouter,createWebHashHistory} from 'vue-router'
import OverviewView from '@/views/OverviewView.vue'

// Hash history: the site is served statically (GitHub Pages, base './') with no server rewrites.
export const router=createRouter({
 history:createWebHashHistory(),
 routes:[
  {path:'/',redirect:'/overview'},
  {path:'/overview',component:OverviewView,meta:{title:'總覽'}},
  {path:'/council',component:()=>import('@/views/CouncilView.vue'),meta:{title:'議員席次'}},
  {path:'/mayor',component:()=>import('@/views/MayorView.vue'),meta:{title:'縣市長'}},
  {path:'/people',component:()=>import('@/views/PeopleView.vue'),meta:{title:'當選人名錄'}},
  {path:'/sources',component:()=>import('@/views/SourcesView.vue'),meta:{title:'資料來源'}},
  {path:'/:pathMatch(.*)*',redirect:'/overview'},
 ],
 // A query-only change (the ?lens= sync) keeps the scroll position.
 scrollBehavior:(to,from)=>to.path===from.path?false:{top:0},
})
