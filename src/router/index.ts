import {createRouter,createWebHashHistory} from 'vue-router'
import CouncilView from '@/views/CouncilView.vue'

// Hash history: the site is served statically (GitHub Pages, base './') with no server rewrites.
export const router=createRouter({
 history:createWebHashHistory(),
 routes:[
  {path:'/',redirect:'/council'},
  {path:'/council',component:CouncilView,meta:{titleKey:'nav.council'}},
  {path:'/mayor',component:()=>import('@/views/MayorView.vue'),meta:{titleKey:'nav.mayor'}},
  {path:'/people',component:()=>import('@/views/PeopleView.vue'),meta:{titleKey:'nav.people'}},
  {path:'/sources',component:()=>import('@/views/SourcesView.vue'),meta:{titleKey:'nav.sources'}},
  {path:'/:pathMatch(.*)*',redirect:'/council'},
 ],
 scrollBehavior:()=>({top:0}),
})
