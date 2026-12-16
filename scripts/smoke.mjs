import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {spawn,spawnSync} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const temp=mkdtempSync(join(tmpdir(),'cita-test-')),password=crypto.randomUUID()
const cli='node_modules/wrangler/bin/wrangler.js'
const authFile=join(temp,'.env')
const port=Number(process.env.SMOKE_PORT||8789)
const origin='http://127.0.0.1:'+port
const processOptions={stdio:'inherit',env:{...process.env,WRANGLER_SEND_METRICS:'false',WRANGLER_HIDE_BANNER:'true'}}
let child,cookie=''
const call=async(action,data={},auth=true)=>fetch(origin+'/api',{method:'POST',redirect:'error',headers:{'content-type':'application/json',cookie:auth?cookie:''},body:JSON.stringify({action,...data})})
try{
 writeFileSync(authFile,'ADMIN_SECRET='+password+'\n',{mode:0o600})
 assert.equal(spawnSync(process.execPath,[cli,'d1','migrations','apply','DB','--local','-y','--persist-to',temp],processOptions).status,0)
 child=spawn(process.execPath,[cli,'dev','--local','--ip','127.0.0.1','--port',String(port),'--env-file',authFile,'--persist-to',temp,'--no-show-interactive-dev-session'],{...processOptions,detached:true})
 for(let i=0;i<80;i++){
  if(child.exitCode!==null)throw Error('Worker failed to start')
  try{if((await fetch(origin)).ok)break}catch{}
  await wait(300)
 }
 assert.equal((await call('dashboard')).status,401)
 const login=await call('login',{password})
 assert.equal(login.status,200)
 cookie=login.headers.get('set-cookie').split(';')[0]
 const {id:eid}=await (await call('save',{day:'2099-11-11',time:'19:00',area:'발산',venue:'test',m:40000,f:25000,dm:0,df:0,cap:6})).json()
 assert(eid)
 const img=Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAAEAAQDAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACP/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAVAQEBAAAAAAAAAAAAAAAAAAAEB//EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AHAEqb//2Q==','base64')
 const submit=await call('apply',{eid,sex:'m',age:25,phone:'01012345678',job:'test',name:'test',fee:40000,agree:true,images:Array(3).fill(img.toString('base64')),visit:'신규',drink:'생수',residence:'강서',birth:new Date(Date.now()+32400000).getUTCFullYear()-25,company:'test',position:'test',height:160,weight:null,style:'test',privacy:'yes',sharing:'yes',refund:'yes'},false)
 assert.equal(submit.status,200)
 const {people}=await (await call('dashboard',{eid})).json()
 assert.equal(people.length,1)
 const ref={id:people[0].id,index:0}
 assert.equal((await call('photo',ref,false)).status,401)
 assert.deepEqual(Buffer.from(await (await call('photo',ref)).arrayBuffer()),img)
 assert.equal((await call('erase',{eid,id:ref.id,confirm:true})).status,200)
 assert.equal((await call('photo',ref)).status,404)
 console.log('Local workerd + D1 passed: admin, registration, photo access and erasure')
}finally{
 if(child&&child.exitCode===null){try{process.kill(-child.pid,'SIGTERM')}catch{};await wait(500)}
 rmSync(temp,{recursive:true,force:true})
}
