import {filesFor} from './storage.js'
import {Buffer} from 'node:buffer'
const priorApplications = 17 // Operator-reported registrations before the website counter
function check(ok,msg="입력 내용을 확인해 주세요.",status=400){if(!ok)throw Response.json({error:msg},{status})}
const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('')
const now=()=>new Date(Date.now()+32400000).toISOString().slice(0,16)
async function api(req,env){
 const url=new URL(req.url)
 check(req.method==='POST' && req.headers.get('content-type')==='application/json' && (!req.headers.get('origin')||req.headers.get('origin')===url.origin))
 check(Number(req.headers.get('content-length')||0)<3400000,'사진 용량이 너무 큽니다.')
 const body=await req.text();check(body.length<3400000)
 const b=JSON.parse(body),{action:a,id,eid,code,sex,name,phone,age,job,picks,day,time,area,venue,cap,m,f,phase,state}=b
 const secret=env.ADMIN_SECRET
 check(secret&&secret.length>=20,'관리자 인증 설정을 확인하세요.',403)
 const sign=t=>digest(secret+'|cita|'+t)
 if(a==='login'){
  check(typeof b.password==='string'&&await digest(b.password)===await digest(secret),'비밀번호를 확인해 주세요.',401)
  const t=Date.now()+43200000
  return Response.json({},{headers:{'Set-Cookie':'__Host-cita='+t+'.'+await sign(t)+'; Path=/; Max-Age=43200; HttpOnly; Secure; SameSite=Strict'}})
 }
 const [,t,sig]=req.headers.get('cookie')?.match(/(?:^|; )__Host-cita=(\d+)\.([0-9a-f]+)/)||[]
 if(b.demo||!['track','posters','count','list','apply','status','vote','profile'].includes(a))check(+t>Date.now()&&sig===await sign(t),'관리자 로그인이 필요합니다.',401)
 const demo=b.demo===true
 const sql=(q,...v)=>env.DB.prepare(demo?q.replace(/\b(events|people)\b/g,"demo_$1"):q).bind(...v),one=(...v)=>sql(...v).first(),all=async(...v)=>(await sql(...v).all()).results
 const change=async(...v)=>check((await sql(...v).run()).meta.changes,'처리할 수 없습니다. 정원, 모집 상태 또는 기존 신청을 확인해 주세요.')
 const visitorKey=async key=>digest('visit|'+secret+'|'+key)
 const validKey=x=>typeof x==='string'&&/^[a-f0-9-]{36}$/.test(x)
 const kst=now(),date=kst.slice(0,10),stamp=Date.now()
 const since=days=>new Date(stamp+32400000-(days-1)*86400000).toISOString().slice(0,10)
 if(a==='track'){
  check(!demo&&validKey(b.sid)&&validKey(b.visitor))
  const sid=await visitorKey(b.sid),visitor=await visitorKey(b.visitor)
  if(b.kind==='start'||b.kind==='open'){
   check(['instagram','other','direct'].includes(b.source)&&['mobile','desktop'].includes(b.device))
   const opened=Number(b.kind==='open')
   await env.DB.batch([
    sql("DELETE FROM visits WHERE day<?",since(90)),
    sql("INSERT OR IGNORE INTO visits(sid,visitor,day,hour,started,seen,source,device,opened,fresh) VALUES(?,?,?,?,?,?,?,?,?,NOT EXISTS(SELECT 1 FROM visits WHERE visitor=?))",sid,visitor,date,Number(kst.slice(11,13)),stamp,stamp,b.source,b.device,opened,visitor),
    sql("INSERT INTO visit_totals(id,sessions,browsers) SELECT 1,1,fresh FROM visits WHERE sid=? AND changes()=1 ON CONFLICT(id) DO UPDATE SET sessions=sessions+1,browsers=browsers+excluded.browsers",sid),
    sql('UPDATE visits SET seen=?,opened=max(opened,?) WHERE sid=? AND visitor=?',stamp,opened,sid,visitor)
   ])
  }else{
   check(b.kind==='pulse')
   await sql('UPDATE visits SET seen=? WHERE sid=? AND visitor=?',stamp,sid,visitor).run()
  }
  return {}
 }
 if(a==='stats'){
  check(!demo)
  const days=[1,7,30,90].includes(b.days)?b.days:7
  await sql("DELETE FROM visits WHERE day<?",since(90)).run()
  const start=since(days)
  const counts=await one("SELECT count(DISTINCT CASE WHEN day=? THEN visitor END) today,count(DISTINCT CASE WHEN day=? THEN visitor END) yesterday,count(DISTINCT CASE WHEN seen>=? THEN visitor END) online FROM visits",date,since(2),stamp-300000)
  const lifetime=await one('SELECT sessions,browsers FROM visit_totals WHERE id=1')
  const summary=await one("SELECT count(*) sessions,count(DISTINCT visitor) visitors,coalesce(sum(fresh),0) firsts,coalesce(sum(opened),0) opened,coalesce(sum(submitted),0) submitted,count(CASE WHEN opened=1 AND submitted=0 THEN 1 END) unfinished,count(CASE WHEN submitted>0 THEN 1 END) converted FROM visits WHERE day>=?",start)
  const group=col=>all('SELECT '+col+' label,count(*) sessions,count(distinct visitor) visitors,sum(submitted) submitted FROM visits WHERE day>=? GROUP BY '+col+' ORDER BY '+col,start)
  const [daily,hourly,sources,devices]=await Promise.all(['day','hour','source','device'].map(group))
  const recent=await all('SELECT started,source,device,opened,submitted FROM visits WHERE day>=? ORDER BY started DESC LIMIT 30',start)
  return {date,start,days,counts,recent,lifetime:lifetime||{sessions:0,browsers:0},summary,daily,hourly,sources,devices}
 }
 if(a==='posters')return all('SELECT id,title FROM posters ORDER BY position,id')
 if(['publishPoster','movePoster','deletePoster'].includes(a)){
  check(!demo,'실제 관리자 화면에서만 변경할 수 있습니다.')
  if(a==='publishPoster'){
   const {image,title}=b
   check(typeof title==='string'&&title.trim()&&title.length<=80)
   check(typeof image==='string'&&image.length<=3200000&&image.startsWith('/9j/')&&/^[A-Za-z0-9+/]+={0,2}$/.test(image)&&image.length%4===0,'사진 형식을 확인해 주세요.')
   const raw=atob(image)
   check(raw.length>100&&raw.endsWith('\xff\xd9'),'포스터 파일을 확인해 주세요.')
   const key=crypto.randomUUID()
   await env.BUCKET.put('posters/'+key,image)
   try{
    await change('INSERT INTO posters(id,title,position) SELECT ?,?,COALESCE(MAX(position),0)+1 FROM posters',key,title.trim())
   }catch(err){await env.BUCKET.delete(['posters/'+key]);throw err}
   return {id:key}
  }
  check(typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id))
  if(a==='deletePoster'){
   await change('DELETE FROM posters WHERE id=?',id)
   await env.BUCKET.delete(['posters/'+id])
   return {}
  }
  check([-1,1].includes(b.step))
  const rows=await all('SELECT id,position FROM posters ORDER BY position,id')
  const i=rows.findIndex(r=>r.id===id),other=rows[i+b.step]
  check(i>=0&&other,'순서를 다시 확인해 주세요.')
  await change('UPDATE posters SET position=CASE id WHEN ? THEN ? ELSE ? END WHERE id IN (?,?)',id,other.position,rows[i].position,id,other.id)
  return {}
 }
 if(a==='count')return one('SELECT ? + COALESCE((SELECT total FROM application_count WHERE id=1),0) AS total',priorApplications)
 // Remove expired applications and private files on subsequent visits.
 const deadline="datetime(json_extract(answers,'$.submitted'),'+2 years')"
 const expiry="answers IS NOT NULL AND "+deadline+"<=datetime('now')"
 async function erase(rows,reason){
  if(!rows.length)return
  const keys=rows.flatMap(row=>JSON.parse(row.photos||'[]'))
  for(let i=0;i<keys.length;i+=500)await env.BUCKET.delete(keys.slice(i,i+500))
  const ids=JSON.stringify(rows.map(r=>r.id))
  const commands=[
   sql("UPDATE people SET picks=(SELECT json_group_array(value) FROM json_each(people.picks) WHERE value NOT IN (SELECT value FROM json_each(?))) WHERE picks IS NOT NULL AND EXISTS (SELECT 1 FROM json_each(people.picks) WHERE value IN (SELECT value FROM json_each(?)))",ids,ids),
   sql('DELETE FROM people WHERE id IN (SELECT value FROM json_each(?))',ids)
  ]
  if(!demo)commands.push(sql("INSERT INTO erasure_log(erased,reason,records,files) SELECT ?,?,changes(),? WHERE changes()>0",new Date().toISOString(),reason,keys.length))
  await env.DB.batch(commands)
 }
 const expired=await all('SELECT id,photos FROM people WHERE '+expiry+' LIMIT 100')
 await erase(expired,'expired')
 if(a==='privacy'){
  check(!demo)
  const overview=await one("SELECT count(*) records,count(CASE WHEN "+deadline+"<=datetime('now','+30 days') THEN 1 END) soon,count(CASE WHEN "+deadline+" IS NULL THEN 1 END) unknown FROM people")
  const history=await all("SELECT erased,reason,records,files FROM erasure_log ORDER BY id DESC LIMIT 20")
  const upcoming=await all("SELECT id,eid,datetime("+deadline+",'+9 hours') due FROM people WHERE "+deadline+" IS NOT NULL ORDER BY due LIMIT 20")
  return {overview,history,upcoming}
 }
 if(a==='erase'){
  check(!demo&&b.confirm===true&&Number.isInteger(id)&&Number.isInteger(eid))
  const row=await one("SELECT id,photos FROM people WHERE id=? AND eid=?",id,eid)
  check(row,'해당 신청자를 찾지 못했습니다.')
  await erase([row],'individual')
  return {}
 }
 if(a==='archive'){
  check(!demo)
  const event=await one("SELECT * FROM events WHERE id=?",eid)
  check(event,'회차를 찾을 수 없습니다.')
  const records=await all("SELECT * FROM people WHERE eid=? AND NOT ("+expiry+") ORDER BY id",eid)
  for(const r of records){
   r.photoCount=JSON.parse(r.photos||'[]').length
   delete r.photos
   for(const key of ['answers','profile','picks'])r[key]=JSON.parse(r[key]||'null')
  }
  return {event,records}
 }
 const pools={m:['영철','영수','영호','영식','광수','상철','정수','경수','민수','동수'],f:['영숙','영희','정숙','순자','영자','옥순','현숙','정희','수진','은희']}
 const nickSQL="(SELECT value FROM json_each(?) WHERE value NOT IN (SELECT nick FROM people WHERE eid=? AND nick IS NOT NULL) ORDER BY key LIMIT 1)"
 async function legacy(event){
  for(const r of await all("SELECT id,sex FROM people WHERE eid=? AND state='yes' AND nick IS NULL",event)){
   await sql("UPDATE people SET nick="+nickSQL+" WHERE id=? AND state='yes' AND nick IS NULL",JSON.stringify(pools[r.sex]),event,r.id).run()
  }
 }
 const fields=['stature','jobTitle','year','region','mbti','nature','hobby','amount','frequency','smoke','interest','happy','important','food','attraction','partner']
 if(a==='sample'){
  check(demo)
  const e=await one("SELECT * FROM events WHERE id=? AND phase IN ('open','closed')",eid)
  check(e,'테스트 일정을 선택해 주세요.')
  const rows=[]
  for(const k of ['m','f'])for(let n=1;n<=e.cap;n++){
   rows.push([eid,'가상 '+(k==='m'?'남':'여')+n,'000'+k+n,28,'기획',k,e['u'+k]==='won'?e[k]-e['d'+k]:Math.round(e[k]*(100-e['d'+k])/100),crypto.randomUUID().toUpperCase()])
  }
  await sql("INSERT OR IGNORE INTO people(eid,name,phone,age,job,sex,fee,code) SELECT value->>0,value->>1,value->>2,value->>3,value->>4,value->>5,value->>6,value->>7 FROM json_each(?)",JSON.stringify(rows)).run()
  return {}
 }
 const events="SELECT e.*, (SELECT count(*) FROM people WHERE eid=e.id AND state='pay' AND sex='m') AS pm,(SELECT count(*) FROM people WHERE eid=e.id AND state='pay' AND sex='f') AS pf, (SELECT count(*) FROM people WHERE eid=e.id AND state='yes' AND sex='m') AS nm, (SELECT count(*) FROM people WHERE eid=e.id AND state='yes' AND sex='f') AS nf FROM events e"
 if(a==='list')return all(events+" WHERE phase='open' AND day||'T'||time>? ORDER BY day,time",now())
 if(a==='apply'){
  check(!demo,'테스트 모드에서는 가상 신청자를 추가하세요.')
  check([name,job,phone].every(x=>typeof x==='string'&&x.trim()&&x.length<=40)&&/^010[0-9]{8}$/.test(phone)&&['m','f'].includes(sex)&&Number.isInteger(age)&&age>=19&&age<=150&&b.agree===true)
  const key=crypto.randomUUID().replaceAll('-','').slice(0,16).toUpperCase()
  const images=b.images??[]
  const {visit,residence,birth,drink,company,position,height,weight,style,privacy,sharing,refund}=b
  check(['신규','재참가'].includes(visit)&&['아메리카노(hot)','아메리카노(ice)','녹차(hot)','녹차(ice)','생수'].includes(drink),'참가 구분과 음료를 선택하세요.')
  check([residence,company,position,style].every(x=>typeof x==='string'&&x.trim()&&x.length<=100))
  check(Number.isInteger(birth)&&birth>=1900&&birth<=Number(now().slice(0,4))-19&&age===Number(now().slice(0,4))-birth,'출생연도를 확인해 주세요.')
  check(Number.isFinite(height)&&height>0&&height<300&&(weight===null||Number.isFinite(weight)&&weight>0&&weight<=650),'키와 몸무게를 확인해 주세요.')
  check(privacy==='yes'&&sharing==='yes'&&refund==='yes','신청하려면 개인정보 수집·이용, 제3자 제공 및 환불 규정에 동의해 주세요.')
  const answers=JSON.stringify({visit,residence,birth,drink,company,position,height,weight,style,privacy,sharing,refund,submitted:new Date().toISOString(),version:1})
  check(Array.isArray(images)&&images.length===3,'얼굴, 전신, 직업 증빙 사진을 각 1장씩 첨부해 주세요.')
  const files=images.map(value=>{
   check(typeof value==='string'&&value.length<=1100000&&value.startsWith('/9j/')&&/^[A-Za-z0-9+/]+={0,2}$/.test(value)&&value.length%4===0,'사진 형식을 확인해 주세요.')
   const raw=atob(value)
   check(raw.length>100&&raw.endsWith('\xff\xd9'),'사진을 다시 선택해 주세요.')
   return value
  })
  check(await one("SELECT id FROM events WHERE id=? AND phase='open' AND day||'T'||time>? AND NOT EXISTS (SELECT 1 FROM people WHERE eid=? AND phone=?)",eid,now(),eid,phone),'모집 상태 또는 중복 신청 여부를 확인해 주세요.')
  const price=`(CASE WHEN u${sex}='won' THEN ${sex}-d${sex} ELSE CAST(ROUND(${sex}*(100-d${sex})/100.0) AS INTEGER) END)`
  const keys=files.map(()=>'applications/'+crypto.randomUUID()+'.jpg')
  try{
   for(let i=0;i<files.length;i++)await env.BUCKET.put(keys[i],files[i],{httpMetadata:{contentType:'image/jpeg'}})
   const insert=sql("INSERT OR IGNORE INTO people(eid,name,phone,age,job,sex,fee,code,photos,answers) SELECT id,?,?,?,?,?,"+price+",?,?,? FROM events WHERE id=? AND phase='open' AND day||'T'||time>? AND "+price+"=? AND cap>(SELECT count(*) FROM people WHERE eid=? AND sex=? AND state IN ('pay','yes'))",name,phone,age,job,sex,key,JSON.stringify(keys),answers,eid,now(),b.fee,eid,sex)
   const count=sql("INSERT INTO application_count(id,total) SELECT 1,1 WHERE EXISTS(SELECT 1 FROM people WHERE code=?) ON CONFLICT(id) DO UPDATE SET total=total+1",key)
   const writes=[insert,count]
   if(validKey(b.traffic?.sid)&&validKey(b.traffic?.visitor)){
    writes.push(sql("UPDATE visits SET submitted=submitted+1,opened=1,seen=? WHERE sid=? AND visitor=? AND EXISTS(SELECT 1 FROM people WHERE code=?)",stamp,await visitorKey(b.traffic.sid),await visitorKey(b.traffic.visitor),key))
   }
   const [saved]=await env.DB.batch(writes)
   check(saved.meta.changes,'정원과 참가비를 다시 확인해 주세요.')
  }catch(err){
   if(keys.length)await env.BUCKET.delete(keys)
   throw err
  }
  return {code:key}
 }
 if(['status','vote','profile'].includes(a)){
  const p=await one("SELECT p.id,p.eid,p.sex,p.state,p.nick,p.fee,p.picks IS NOT NULL AS voted,e.day,e.time,e.area,e.phase,e.venue FROM people p JOIN events e ON p.eid=e.id WHERE p.code=?",code)
  check(p,'신청 코드를 확인해 주세요.')
  if(p.state!=='yes'){delete p.venue;delete p.nick;check(a==='status','입금 확인 후 이용 가능합니다.',403)}
  else {
   if(!p.nick){await legacy(p.eid);p.nick=(await one('SELECT nick FROM people WHERE id=?',p.id)).nick}
   if(a==='profile'){
    let json=null
    if(b.card!==null){
     check(b.consent===true&&fields.every(k=>typeof b.card?.[k]==='string'&&b.card[k].trim()&&b.card[k].length<=120),'공유할 프로필을 모두 작성하고 동의해 주세요.')
     check((b.card.year==='비공개'||/^[12][0-9]{3}$/.test(b.card.year))&&['흡연','비흡연','비공개'].includes(b.card.smoke))
     json=JSON.stringify(Object.fromEntries(fields.map(k=>[k,b.card[k].trim()])))
    }
    await change("UPDATE people SET profile=? WHERE id=? AND state='yes'",json,p.id)
    return {}
   }
   const members=await all("SELECT id,sex,nick,profile FROM people WHERE eid=? AND state='yes' AND EXISTS(SELECT 1 FROM people me WHERE me.id=? AND me.state='yes') ORDER BY id",p.eid,p.id)
   p.cards=members.filter(x=>x.profile).map(x=>({id:x.id,nick:x.nick,card:JSON.parse(x.profile)}))
   p.names=Object.fromEntries(members.map(x=>[x.id,x.nick]))
  }
  if(p.state==='yes'&&p.phase==='vote'&&!p.voted){
   p.options=(await all("SELECT id FROM people WHERE eid=? AND sex<>? AND state='yes' ORDER BY id",p.eid,p.sex)).map(x=>x.id)
   if(a==='vote'){
    check(Array.isArray(picks)&&picks.length===3&&new Set(picks).size===3&&picks.every(i=>p.options.includes(i)))
    await change("UPDATE people SET picks=? WHERE id=? AND picks IS NULL AND state='yes' AND EXISTS(SELECT 1 FROM events WHERE id=? AND phase='vote')",JSON.stringify(picks),p.id,p.eid)
    return {}
   }
  }else check(a!=='vote','현재 선택할 수 없습니다.')
  return p
 }
 if(a==='logout')return Response.json({},{headers:{'Set-Cookie':'__Host-cita=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Strict'}})
 if(a==='photo'){
  check(Number.isInteger(b.index)&&b.index>=0&&b.index<3)
  const row=await one('SELECT photos FROM people WHERE id=? AND NOT ('+expiry+')',id)
  const key=JSON.parse(row?.photos||'[]')[b.index]
  check(key,'사진이 없습니다.',404)
  const photo=await env.BUCKET.get(key)
  check(photo,'사진이 없습니다.',404)
  return new Response(photo.body,{headers:{'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}})
 }
 if(a==='dashboard'){
  const list=await all(events+' ORDER BY day DESC,time DESC')
  const active=list.find(e=>e.id===eid)||list[0]
  if(active)await legacy(active.id)
  const people=active?await all("SELECT * FROM people WHERE eid=? AND NOT ("+expiry+") ORDER BY id",active.id):[]
  const matches=[]
  for(const x of people)if(x.sex==='m'&&x.picks)for(const y of people)if(y.picks&&JSON.parse(x.picks).includes(y.id)&&JSON.parse(y.picks).includes(x.id))matches.push([x.id,y.id])
  people.forEach(x=>{x.answers=JSON.parse(x.answers||'null');x.voted=!!x.picks;delete x.picks;x.photoCount=JSON.parse(x.photos||'[]').length;delete x.photos})
  return {list,people,matches,active}
 }
 if(a==='save'){
  check(/^\d{4}-\d\d-\d\d$/.test(day)&&!isNaN(Date.parse(day))&&new Date(day).toISOString().startsWith(day)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(time)&&['강서','발산','마곡'].includes(area)&&typeof venue==='string'&&venue.length<=100&&Number.isInteger(cap)&&cap>=6&&cap<=10&&[m,f].every(n=>Number.isInteger(n)&&n>=0&&n<=10000000))
  const {dm=0,df=0,um='percent',uf='percent'}=b
  for(const [unit,value,base] of [[um,dm,m],[uf,df,f]]){
   check(['percent','won'].includes(unit))
   check(Number.isInteger(value)&&value>=0&&value<=(unit==='won'?base:100),unit==='won'?'할인 금액은 0원부터 정가까지 원 단위로 입력하세요.':'할인율은 0~100 사이의 정수로 입력하세요.')
  }
  let vals=[day,time,area,venue,cap,m,f,dm,df,um,uf]
  if(!id){
   check(day+'T'+time>now(),'미래 일정을 선택하세요.')
   let r=await sql("INSERT OR IGNORE INTO events(day,time,area,venue,cap,m,f,dm,df,um,uf) VALUES(?,?,?,?,?,?,?,?,?,?,?)",...vals).run()
   check(r.meta.changes,'이미 등록된 일정입니다.');return {id:r.meta.last_row_id}
  }
  await change("UPDATE OR IGNORE events SET day=?,time=?,area=?,venue=?,cap=?,m=?,f=?,dm=?,df=?,um=?,uf=? WHERE id=? AND NOT EXISTS(SELECT sex FROM people WHERE eid=? AND state IN ('pay','yes') GROUP BY sex HAVING count(*)>?)",...vals,id,id,cap)
 }else if(a==='review'){
  const person=await one('SELECT state,sex FROM people WHERE id=? AND eid=?',id,eid)
  check(person&&({wait:['pay','no'],pay:['yes','wait','no'],yes:['pay'],no:['wait']})[person.state]?.includes(state),'신청 상태를 다시 확인해 주세요.')
  const final=state==='yes'
  if(final)await legacy(eid)
  const assign=final?nickSQL:'NULL'
  const params=final?[JSON.stringify(pools[person.sex]),eid]:[]
  await change("UPDATE people SET state=?,paid=?,nick="+assign+",profile=NULL WHERE id=? AND eid=? AND state=? AND EXISTS(SELECT 1 FROM events WHERE id=? AND phase IN ('open','closed') AND (? NOT IN ('pay','yes') OR cap>(SELECT count(*) FROM people p WHERE p.eid=? AND p.id<>? AND p.state IN ('pay','yes') AND p.sex=people.sex)))",state,final?new Date().toISOString():null,...params,id,eid,person.state,eid,state,eid,id)
 }else if(a==='phase'){
  check(['open','closed','vote','done'].includes(phase))
  const rule=phase==='done'?"phase='vote'":phase==='vote'?"phase IN ('open','closed','done') AND nm=nf AND nm>=6 AND pm+pf=0":"phase IN ('open','closed')"
  await change("UPDATE events SET phase=? WHERE id IN (SELECT id FROM ("+events+") WHERE id=? AND "+rule+")",phase,id)
  }else if(a==='delete'){
  await change("UPDATE events SET phase='deleting' WHERE id=?",id)
  await erase(await all('SELECT id,photos FROM people WHERE eid=?',id),'event')
  await change("DELETE FROM events WHERE id=?",id)
 }
 else check(false)
 return {}
}
export default {async fetch(req,bindings){
 const env={DB:bindings.DB,ADMIN_SECRET:bindings.ADMIN_SECRET,BUCKET:bindings.BUCKET||filesFor(bindings.DB)}
 const path=new URL(req.url).pathname
 if(path.startsWith('/posters/')){
  const key=path.slice(9)
  if(/^[a-f0-9-]{36}$/.test(key)&&await env.DB.prepare('SELECT 1 FROM posters WHERE id=?').bind(key).first()){
   const file=await env.BUCKET.get('posters/'+key)
   if(file)return new Response(file.body,{headers:{'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; sandbox"}})
  }
  return new Response(null,{status:404})
 }
 if(path==='/hero.svg')return new Response(Buffer.from(PHOTO,'base64'),{headers:{'Content-Type':'image/svg+xml','Cache-Control':'public,max-age=86400'}})
 let res
 if(path==='/api'){
  try{res=await api(req,env);if(!(res instanceof Response))res=Response.json(res)}
  catch(e){res=e instanceof Response?e:Response.json({error:'요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.'},{status:500})}
 }else res=new Response(HTML,{headers:{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"}})
 res.headers.set('Cache-Control','no-store')
 return res
}}
