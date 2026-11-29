import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
const script=fileURLToPath(new URL('../scripts/sync-develop.sh',import.meta.url))
const git=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim()
function fixture(t,kind){
 const root=mkdtempSync(join(tmpdir(),'release-sync-test-'))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const remote=join(root,'remote.git'),repo=join(root,'repo')
 git(root,'init','--bare',remote);git(root,'init','-b','main',repo)
 git(repo,'config','user.name','Test');git(repo,'config','user.email','test@example.com')
 git(repo,'remote','add','origin',remote)
 const commit=(file,content)=>{writeFileSync(join(repo,file),content);git(repo,'add',file);git(repo,'commit','-m',file)}
 commit('shared.txt','base\n')
 git(repo,'branch','develop')
 if(kind!=='ff'){
  git(repo,'switch','develop');commit(kind==='conflict'?'shared.txt':'dev.txt','develop\n');git(repo,'switch','main')
 }
 commit('shared.txt','release\n')
 git(repo,'push','origin','main','develop')
 const released=git(repo,'rev-parse','HEAD'),before=git(repo,'rev-parse','develop')
 return {repo,remote,released,before}
}
for(const kind of ['ff','diverged','conflict'])test('release back-merge: '+kind,t=>{
 const {repo,remote,released,before}=fixture(t,kind)
 const result=spawnSync('bash',[script,released],{cwd:repo,encoding:'utf8'})
 assert.equal(git(repo,'branch','--show-current'),'main')
 assert.equal(git(repo,'rev-parse','HEAD'),released)
 assert.equal(git(repo,'status','--porcelain'),'')
 const tip=git(remote,'rev-parse','refs/heads/develop')
 if(kind==='conflict'){
  assert.notEqual(result.status,0)
  assert.equal(tip,before)
  assert.match(result.stderr,/shared\.txt/)
 }else{
  assert.equal(result.status,0,result.stderr)
  git(remote,'merge-base','--is-ancestor',released,tip)
  git(remote,'merge-base','--is-ancestor',before,tip)
  if(kind==='ff')assert.equal(tip,released)
  const again=spawnSync('bash',[script,released],{cwd:repo,encoding:'utf8'})
  assert.equal(again.status,0,again.stderr)
  assert.equal(git(remote,'rev-parse','refs/heads/develop'),tip)
 }
})
