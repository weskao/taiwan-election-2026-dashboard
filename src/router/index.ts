import {createRouter,createWebHashHistory} from 'vue-router'
import {prefetchTarget} from '@/lib/performance'
import {policyRoutes} from '@/domain/transparency'
const policyView=()=>import('@/views/PolicyView.vue')
const loaders={
 '/overview':()=>import('@/views/OverviewView.vue'),
 '/council':()=>import('@/views/CouncilView.vue'),
 '/mayor':()=>import('@/views/MayorView.vue'),
 '/people':()=>import('@/views/PeopleView.vue'),
 '/sources':()=>import('@/views/SourcesView.vue'),
}
const loaded=new Set<string>()

// Hash history: the site is served statically (GitHub Pages, base './') with no server rewrites.
export const router=createRouter({
 history:createWebHashHistory(),
 routes:[
  {path:'/',redirect:'/overview'},
  {path:'/overview',component:loaders['/overview'],meta:{titleKey:'nav.overview'}},
  {path:'/council',component:loaders['/council'],meta:{titleKey:'nav.council'}},
  {path:'/mayor',component:loaders['/mayor'],meta:{titleKey:'nav.mayor'}},
  {path:'/people',component:loaders['/people'],meta:{titleKey:'nav.people'}},
  {path:'/sources',component:loaders['/sources'],meta:{titleKey:'nav.sources'}},
  ...policyRoutes.map(policyPage=>({path:'/'+policyPage,component:policyView,meta:{policyPage,titleKey:'transparency.pages.'+policyPage+'.title'}})),
  {path:'/:pathMatch(.*)*',redirect:'/overview'},
 ],
 // A query-only change (the ?lens= sync) keeps the scroll position.
 scrollBehavior:(to,from)=>to.path===from.path?false:{top:0},
})

router.afterEach((to,from,failure)=>{
 if(failure||to.path===from.path)return
 loaded.add(to.path)
 // One speculative route chunk per navigation, never election data or third-party requests.
 if(typeof requestIdleCallback!=='function')return
 const path=to.path
 requestIdleCallback(()=>{
  if(router.currentRoute.value.path!==path)return
  const target=prefetchTarget(['/overview','/council','/mayor','/people','/sources'],loaded,document.hidden,(navigator as Navigator&{connection?:{saveData?:boolean;effectiveType?:string}}).connection)
  if(!target)return
  loaded.add(target)
  void loaders[target as keyof typeof loaders]().catch(()=>loaded.delete(target))
 })
})
