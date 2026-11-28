import {createRouter,createWebHashHistory} from 'vue-router'
import CouncilView from '@/views/CouncilView.vue'

// Hash history: the site is served statically (GitHub Pages, base './') with no server rewrites.
export const router=createRouter({
 history:createWebHashHistory(),
 routes:[
  {path:'/',redirect:'/council'},
  {path:'/council',component:CouncilView,meta:{title:'議員席次'}},
  {path:'/mayor',component:()=>import('@/views/MayorView.vue'),meta:{title:'縣市長'}},
  {path:'/people',component:()=>import('@/views/PeopleView.vue'),meta:{title:'當選人名錄'}},
  {path:'/sources',component:()=>import('@/views/SourcesView.vue'),meta:{title:'資料來源'}},
  {path:'/:pathMatch(.*)*',redirect:'/council'},
 ],
 scrollBehavior:()=>({top:0}),
})
