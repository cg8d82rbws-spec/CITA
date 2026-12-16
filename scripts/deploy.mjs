import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
const {CLOUDFLARE_ACCOUNT_ID:account,CLOUDFLARE_API_TOKEN:token,ADMIN_SECRET:password}=process.env
if(!/^[a-f0-9]{32}$/i.test(account||'')||!token?.trim()||password?.trim().length<20||!password)
 throw Error('Check CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN and ADMIN_SECRET (20+ characters).')
const config=JSON.parse(readFileSync('wrangler.json','utf8'))
const db=config.d1_databases[0]
const api=async(path,body)=>{
 const response=await fetch('https://api.cloudflare.com/client/v4/accounts/'+account+path,{
  method:body?'POST':'GET',headers:{authorization:'Bearer '+token,'content-type':'application/json'},
  body:body&&JSON.stringify(body),signal:AbortSignal.timeout(30000)
 })
 const data=await response.json()
 if(!response.ok||!data.success)throw Error('Cloudflare '+path+' failed: '+response.status+' '+JSON.stringify(data.errors?.map(e=>e.code)))
 return data.result
}
const domain=(await api('/workers/subdomain')).subdomain
if(!domain||!/^[a-z0-9-]+$/.test(domain))throw Error('Select a workers.dev subdomain first.')
const databases=await api('/d1/database?name='+encodeURIComponent(db.database_name))
const existing=databases.find(d=>d.name===db.database_name)
const scripts=await api('/workers/scripts')
const live=scripts.find(s=>s.id===config.name)
if(live){
 const {bindings}=await api('/workers/scripts/'+config.name+'/settings')
 if(!existing||!bindings.some(b=>b.name==='DB'&&b.type==='d1'&&b.id===existing.uuid))
  throw Error('Another Worker already uses this name. Check the DB binding before continuing.')
}
const resource=existing||await api('/d1/database',{name:db.database_name})
if(!/^[a-f0-9-]{36}$/i.test(resource.uuid))throw Error('Missing D1 UUID')
db.database_id=resource.uuid
const dir=mkdtempSync(join(tmpdir(),'cita-'))
const secrets=join(dir,'secrets.json')
const filename='wrangler.generated.json'
const run=(...args)=>{
 const env={...process.env}
 delete env.ADMIN_SECRET
 const r=spawnSync(process.execPath,['node_modules/wrangler/bin/wrangler.js',...args,'--config',filename],{stdio:'inherit',env})
 if(r.status!==0)throw Error('Wrangler failed: '+args[0])
}
try{
 writeFileSync(filename,JSON.stringify(config))
 run('d1','migrations','apply','DB','--remote','-y')
 writeFileSync(secrets,JSON.stringify({ADMIN_SECRET:password}),{mode:0o600})
 run('deploy','--secrets-file',secrets)
}finally{
 rmSync(dir,{recursive:true,force:true})
 rmSync(filename,{force:true})
}
const origin='https://'+config.name+'.'+domain+'.workers.dev'
console.log('Verifying '+origin)
for(let i=0;i<10;i++){
 try{
  const call=(action)=>fetch(origin+'/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action}),redirect:'error',signal:AbortSignal.timeout(8000)})
  const [page,events,admin]=await Promise.all([fetch(origin,{redirect:'error',signal:AbortSignal.timeout(8000)}),call('list'),call('dashboard')])
  if(page.ok&&(await page.text()).includes('CITA')&&events.ok&&Array.isArray(await events.json())&&admin.status===401){
   console.log('Deployment verified.')
   if(process.env.GITHUB_STEP_SUMMARY)writeFileSync(process.env.GITHUB_STEP_SUMMARY,'[CITA]('+origin+') · [관리자]('+origin+'/admin) · [테스트]('+origin+'/admin/test)\n',{flag:'a'})
   process.exit(0)
  }
 }catch{}
 await wait(5000)
}
throw Error('Deployment uploaded, but workers.dev checks failed. Check DNS and Worker logs before retrying.')
