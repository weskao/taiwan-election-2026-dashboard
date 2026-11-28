import {createRouter,createWebHashHistory} from 'vue-router'
import OverviewView from '@/views/OverviewView.vue'

// Hash history: the site is served statically (GitHub Pages, base './') with no server rewrites.
export const router=createRouter({
 history:createWebHashHistory(),
 routes:[
  {path:'/',redirect:'/overview'},
  {path:'/overview',component:OverviewView,meta:{titleKey:'nav.overview'}},
  {path:'/council',component:()=>import('@/views/CouncilView.vue'),meta:{titleKey:'nav.council'}},
  {path:'/mayor',component:()=>import('@/views/MayorView.vue'),meta:{titleKey:'nav.mayor'}},
  {path:'/people',component:()=>import('@/views/PeopleView.vue'),meta:{titleKey:'nav.people'}},
  {path:'/sources',component:()=>import('@/views/SourcesView.vue'),meta:{titleKey:'nav.sources'}},
  {path:'/:pathMatch(.*)*',redirect:'/overview'},
 ],
 // A query-only change (the ?lens= sync) keeps the scroll position.
 scrollBehavior:(to,from)=>to.path===from.path?false:{top:0},
})
