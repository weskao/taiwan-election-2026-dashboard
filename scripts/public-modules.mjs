import {relative,sep} from 'node:path'

export function unreviewedBuildModule(id,root){
 if(id.startsWith('\0'))return false
 const path=relative(root,id.split('?')[0]).split(sep).join('/')
 if(path.startsWith('../')||path.startsWith('node_modules/'))return false
 return /(?:^|\/)(?:e2e|tests?|fixtures?|mocks?)(?:\/|$)|\.(?:test|spec)\.[\w]+$/i.test(path)
}

export function rejectUnreviewedPublicModules(root){
 return {
  name:'reviewed-public-module-graph',apply:'build',
  generateBundle(_options,bundle){
   for(const item of Object.values(bundle))if(item.type==='chunk'){
    const blocked=Object.keys(item.modules).find(id=>unreviewedBuildModule(id,root))
    if(blocked)this.error('Production output imports a test or fixture module: '+relative(root,blocked))
   }
  },
 }
}
