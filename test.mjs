import worker from './dist/server/index.js'
import {env} from './local.mjs'
import assert from 'node:assert/strict'
let cookie=''
async function call(action,b={},admin=false,status=200){
 const r=await worker.fetch(new Request('https://example.com/api',{method:'POST',headers:{cookie:admin?cookie:'','content-type':'application/json'},body:JSON.stringify({action,...b})}),env)
 if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
 const data=await r.json()
 assert.equal(r.status,status,action+JSON.stringify(data))
 return data
}
await call('dashboard',{},false,401)
await call('login',{password:env.ADMIN_SECRET})
const e={day:'2099-10-10',time:'19:00',m:40000,f:25000,area:'강서',venue:'test',cap:6}
await call('save',e,true)
const {readFileSync}=await import('node:fs')
const image=Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAAEAAQDAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACP/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAVAQEBAAAAAAAAAAAAAAAAAAAEB//EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AHAEqb//2Q==','base64')
const images=Array(3).fill(image.toString('base64'))
const extra={images,visit:'신규',drink:'생수',residence:'강서',birth:new Date(Date.now()+32400000).getUTCFullYear()-25,company:'test',position:'test',height:160,weight:null,style:'test',privacy:'yes',sharing:'yes',refund:'yes'}
assert.equal((await call('count')).total,17)
const codes=[]
for(let i=0;i<13;i++){
 const b={...extra,sex:i<6?'m':'f',age:25,phone:String(1012345678+i).padStart(11,'0'),job:'test',name:'test',fee:i<6?40000:25000,agree:true,eid:1}
 codes.push((await call('apply',b)).code)
 assert.equal((await call('count')).total,18+i)
 if(i===12)await call('apply',b,false,400)
}
assert.equal((await call('status',{code:codes[0]})).state,'wait')
await call('phase',{id:1,phase:'vote'},true,400)
for(let i=1;i<=13;i++){await call('review',{id:i,eid:1,state:'pay'},true,i===13?400:200);if(i<=12)await call('review',{id:i,eid:1,state:'yes'},true)}
await call('save',{...e,m:35000,id:1},true)
assert.equal((await call('list'))[0].m,35000)
await call('phase',{id:1,phase:'vote'},true)
await call('review',{id:1,eid:1,state:'no'},true,400)
for(const picks of [[1,7,8],[7,7,8],[7,8]])await call('vote',{code:codes[0],picks},false,400)
await call('vote',{code:codes[0],picks:[7,8,9]})
await call('vote',{code:codes[0],picks:[7,8,9]},false,400)
await call('vote',{code:codes[6],picks:[1,2,3]})
const p=await call('status',{code:codes[0]})
assert.equal(p.fee,40000)
assert(!('matches' in p||'picks' in p||'phone' in p))
assert.deepEqual((await call('dashboard',{},true)).matches,[[1,7]])
await call('delete',{id:1},true)
await call('status',{code:codes[0]},false,400)
assert.equal((await call('count')).total,30)
console.log('passed')

const {id:eid}=await call('save',e,true)
const application={...extra,sex:'m',age:25,phone:'01012345678',job:'test',name:'test',fee:e.m,agree:true,eid,images}
await call('apply',{...application,images:['invalid']},false,400)
await call('apply',{...application,images:[...images,images[0]]},false,400)
for(const key of ['privacy','sharing','refund','drink','visit','style'])await call('apply',{...application,[key]:'no',...(key==='style'?{style:''}:{})},false,400)
const {code}=await call('apply',application)
const [row]=(await call('dashboard',{eid},true)).people
assert.equal(row.answers.drink,'생수');assert.equal(row.photoCount,3)
assert(!('photos' in row))
const person=await call('status',{code})
assert(!('answers' in person||'photos' in person||'images' in person))
await call('photo',{id:row.id,index:0},false,401)
let keys=[]
const original=env.BUCKET.get
env.BUCKET.get=async k=>{keys.push(k);return original(k)}
for(let index=0;index<3;index++){
 const r=await worker.fetch(new Request('https://example.com/api',{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({action:'photo',id:row.id,index})}),env)
 assert.equal(r.headers.get('cache-control'),'no-store')
 assert.deepEqual(Buffer.from(await r.arrayBuffer()),image)
}
await call('delete',{id:eid},true)
for(const k of keys)assert.equal(await original(k),null)
console.log('Upload, admin-only access and removal passed')
const sim=(action,b={},status=200)=>call(action,{...b,demo:true},true,status)
await call('dashboard',{demo:true},false,401)
const demoId=(await sim('save',{...e,cap:10,dm:25,df:20})).id
await sim('sample',{eid:demoId})
const users=(await sim('dashboard')).people
assert.equal(users.length,20)
assert.equal(users[0].fee,30000)
assert.equal(users[10].fee,20000)
assert.deepEqual(await call('list'),[])
const change=(p,state,status)=>sim('review',{eid:p.eid,id:p.id,state},status)
await change(users[0],'yes',400)
const statusOf=u=>sim('status',{code:u.code})
const card={stature:'170',jobTitle:'업무',year:'1995',region:'서울',mbti:'ENTJ',nature:'활발',hobby:'독서',amount:'2잔',frequency:'주1',smoke:'비흡연',interest:'요리',happy:'여행',important:'대화',food:'빵',attraction:'웃음',partner:'다정',nick:'fake',phone:'hidden'}
for(const u of users){
 await change(u,'pay')
 const pending=await statusOf(u)
 assert(!pending.nick&&!pending.cards)
 await sim('profile',{code:u.code,card,consent:true},403)
 await change(u,'yes')
}
const ready=(await sim('dashboard')).people
assert.equal(new Set(ready.map(x=>x.nick)).size,20)
assert(ready.every(x=>x.paid&&x.nick))
await sim('profile',{code:users[0].code,card},400)
await sim('profile',{code:users[0].code,card,consent:true})
const other=await statusOf(users[10])
assert.equal(other.cards[0].nick,'영철')
assert.equal(other.cards[0].card.jobTitle,'업무')
assert(!other.cards[0].card.phone&&!other.cards[0].card.nick)
const next=(await sim('save',{...e,area:'발산'})).id
await sim('sample',{eid:next})
const otherEvent=(await sim('dashboard',{eid:next})).people[0]
await change(otherEvent,'pay');await change(otherEvent,'yes')
assert.deepEqual((await statusOf(otherEvent)).cards,[])
await sim('profile',{code:users[0].code,card:null})
assert.deepEqual((await statusOf(users[10])).cards,[])
await sim('phase',{id:demoId,phase:'vote'})
for(const [u,targets] of [[users[0],users.slice(10,13)],[users[10],users.slice(0,3)]]){
 await sim('vote',{code:u.code,picks:targets.map(t=>t.id)})
}
assert.equal((await sim('dashboard',{eid:demoId})).matches.length,1)
const live=(await call('save',{...e,dm:25},true)).id
await call('apply',{...application,eid:live},false,400)
const discounted=await call('apply',{...application,eid:live,fee:30000})
assert.equal((await call('status',discounted)).fee,30000)
console.log('Two-stage approval, isolation, rates, nicknames, profile and simulated votes passed')

assert.equal((await call('count')).total,32)
console.log('Counter excludes failed applications and demo participants, survives event deletion')
const payload={title:'마곡 안내',image:image.toString('base64')}
await call('publishPoster',payload,false,401)
await sim('publishPoster',payload,400)
await call('publishPoster',{...payload,image:'bad'},true,400)
assert.deepEqual(await call('posters'),[])
const posterA=await call('publishPoster',payload,true)
const posterB=await call('publishPoster',{...payload,title:'발산 안내'},true)
const ids=async()=> (await call('posters')).map(p=>p.id)
assert.deepEqual(await ids(),[posterA.id,posterB.id])
const getPoster=id=>worker.fetch(new Request('https://example.com/posters/'+id),env)
const jpeg=await getPoster(posterA.id)
assert.equal(jpeg.status,200)
assert.deepEqual(Buffer.from(await jpeg.arrayBuffer()),image)
await call('movePoster',{...posterB,step:-1},false,401)
await call('movePoster',{...posterB,step:-1},true)
assert.deepEqual(await ids(),[posterB.id,posterA.id])
await call('deletePoster',posterA,false,401)
await call('deletePoster',posterA,true)
assert.equal((await getPoster(posterA.id)).status,404)
assert.deepEqual(await ids(),[posterB.id])
await call('deletePoster',posterB,true)
assert.deepEqual(await ids(),[])
console.log('Poster authorization, posting, ordering, file serving and removal passed')
const mixed={...e,id:live,um:'won',dm:5001,uf:'percent',df:20}
for(const dm of [-1,40001,0.5])await call('save',{...mixed,dm},true,400)
await call('save',{...mixed,uf:'bad'},true,400)
await call('save',mixed,true)
assert.equal((await call('status',discounted)).fee,30000)
const applyWithFee=(sex,phone,fee,status)=>call('apply',{...application,sex,phone,fee,eid:live},false,status)
await applyWithFee('m','01098765432',30000,400)
const wonPaid=await applyWithFee('m','01098765432',34999)
const pctPaid=await applyWithFee('f','01098765431',20000)
assert.equal((await call('status',wonPaid)).fee,34999)
assert.equal((await call('status',pctPaid)).fee,20000)
await call('save',{...mixed,uf:'won',df:25000},true)
const free=await applyWithFee('f','01098765430',0)
assert.equal((await call('status',free)).fee,0)
const trial=(await sim('save',{...e,area:'마곡',um:'won',dm:7000})).id
await sim('sample',{eid:trial})
assert.equal((await sim('dashboard',{eid:trial})).people[0].fee,33000)
console.log('Mixed discount types, bounds, old fees and demo prices passed')
for(const action of ['stats','privacy','archive','erase']){
 await call(action,{},false,401)
 await sim(action,{},400)
}
const visitA={visitor:crypto.randomUUID(),sid:crypto.randomUUID(),kind:'start',source:'instagram',device:'mobile'}
const visitB={...visitA,sid:crypto.randomUUID(),device:'desktop',source:'direct'}
const visitC={...visitA,visitor:crypto.randomUUID(),sid:crypto.randomUUID(),kind:'open'}
await call('track',visitA)
await call('track',visitA)
await call('track',{...visitA,kind:'open'})
await call('track',{...visitA,kind:'pulse'})
await call('track',visitB)
await call('track',visitC)
const registration=await call('apply',{...application,traffic:visitA,eid:live,phone:'01033334444',fee:34999})
const stats=await call('stats',{days:30},true)
assert.equal(stats.counts.today,2)
assert.equal(stats.counts.online,2)
assert.equal(stats.summary.sessions,3)
assert.equal(stats.lifetime.sessions,3)
assert.equal(stats.lifetime.browsers,2)
assert.equal(stats.summary.opened,2)
assert.equal(stats.summary.unfinished,1)
assert.equal(stats.summary.submitted,1)
assert.equal(stats.summary.converted,1)
assert.equal(stats.sources.find(s=>s.label==='instagram').sessions,2)
assert(!JSON.stringify(stats).includes(visitA.visitor))
const archive=await call('archive',{eid:live},true)
const toErase=archive.records.find(x=>x.code===registration.code)
assert.equal(toErase.photoCount,3)
assert.equal(toErase.answers.visit,'신규')
assert(!('traffic' in toErase.answers))
const request={eid:live,id:toErase.id,confirm:true}
await call('erase',{...request,confirm:false},true,400)
await call('erase',request,true)
await call('status',registration,false,400)
await call('photo',{id:toErase.id,index:0},true,404)
const privacy=await call('privacy',{},true)
assert.equal(privacy.history[0].files,3)
assert.equal(privacy.history[0].reason,'individual')
assert(!JSON.stringify(privacy).includes(toErase.phone))
assert.equal((await call('stats',{},true)).summary.submitted,1)
assert.equal((await call('archive',{eid:live},true)).records.length,archive.records.length-1)
console.log('Analytics, source, deduplication, conversions, archive and erasure passed')
const old=await call('status',wonPaid)
await env.DB.prepare("UPDATE people SET answers=json_set(answers,'$.submitted','2020-03-01T00:00:00Z') WHERE id=?").bind(old.id).run()
const afterExpiry=await call('privacy',{},true)
assert.equal(afterExpiry.history[0].reason,'expired')
assert.equal(afterExpiry.history[0].files,3)
await call('status',wonPaid,false,400)
console.log('Expired applications removed on next access')
