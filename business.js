// Public page analytics. No name, application code, IP or referring URL in the event data.
let visit=null,monitor,statsTimer
function attribution(){
 let source='direct'
 try{
  if(document.referrer){
   const host=new URL(document.referrer).hostname
   if(host!==location.hostname)source=/(^|\.)instagram\.com$/.test(host)?'instagram':'other'
  }
 }catch{}
 if(/^(ig|instagram)$/i.test(new URLSearchParams(location.search).get('utm_source')||'')||/instagram/i.test(navigator.userAgent))source='instagram'
 return source
}
function trackingOff(){
 try{return localStorage.getItem('cita:off')==='1'||navigator.globalPrivacyControl===true}catch{return true}
}
function recordVisit(kind){
 if(admin||typeof navigator==='undefined'||trackingOff()||document.visibilityState==='hidden')return
 try{
  const time=Date.now(),dayKey=new Date(time+32400000).toISOString().slice(0,10)
  let saved=JSON.parse(localStorage.getItem('cita:visitor')||'null')
  if(!saved||saved.until<=time){
   saved={key:crypto.randomUUID(),until:time+90*86400000}
   localStorage.setItem('cita:visitor',JSON.stringify(saved))
  }
  const source=attribution()
  visit=JSON.parse(sessionStorage.getItem('cita:visit')||'null')
  if(!visit||visit.visitor!==saved.key||visit.day!==dayKey||time-visit.last>=1800000){
   visit={sid:crypto.randomUUID(),visitor:saved.key,day:dayKey,source,device:/Mobi|Android|iPhone|iPad|Tablet/i.test(navigator.userAgent)||navigator.maxTouchPoints>1&&innerWidth<1100?'mobile':'desktop'}
   if(kind!=='open')kind='start'
  }
  visit.last=time;sessionStorage.setItem('cita:visit',JSON.stringify(visit))
  api('track',{...visit,kind}).catch(()=>{})
 }catch{}
}
function toggleTracking(){
 if(navigator.globalPrivacyControl)return toast('브라우저의 개인정보 보호 설정으로 통계가 꺼져 있습니다.')
 try{
  if(trackingOff()){localStorage.removeItem('cita:off');recordVisit('start')}
  else{localStorage.setItem('cita:off','1');localStorage.removeItem('cita:visitor');sessionStorage.removeItem('cita:visit');visit=null}
  trackingNotice()
 }catch{toast('브라우저의 저장 설정을 확인해 주세요.')}
}
function trackingNotice(){
 show(`<h2>방문 통계 설정</h2><p>씨타는 홍보 효과와 신청 과정 개선을 위해 브라우저에 임의의 식별자를 저장합니다. 방문 시각, 유입 경로 유형, 기기 유형, 신청서 열람과 접수 여부를 집계합니다.</p><p>방문 기록은 최대 90일간 집계에 사용하며 만료 후 다음 수집·조회 시 삭제됩니다. 누적 합계는 유지합니다. 통계를 꺼도 참가 신청이 가능합니다.</p><button class="primary wide" onclick="toggleTracking()">${trackingOff()?'방문 통계 켜기':'이 브라우저에서 통계 끄기'}</button>`)
}
function beginTracking(){
 const foot=$('footer')
 foot.insertAdjacentHTML('beforeend','<br><button onclick="trackingNotice()">방문 통계 설정</button>')
 recordVisit('start')
 document.addEventListener('visibilitychange',()=>recordVisit('start'))
 clearInterval(monitor)
 monitor=setInterval(()=>recordVisit('pulse'),120000)
}
const metric=(label,value)=>`<div class="metric"><span>${label}</span><strong>${value}</strong></div>`
const nfmt=n=>Number(n||0).toLocaleString('ko-KR')
const rate=(n,d)=>d?(100*n/d).toFixed(1)+'%':'—'
const channelNames={instagram:'인스타그램',direct:'직접·출처 미상',other:'기타 사이트',mobile:'모바일·태블릿',desktop:'PC'}
function chart(rows){
 const max=Math.max(1,...rows.map(r=>r[1]))
 return '<div class="plot">'+rows.map(([name,v])=>`<div class="barLine"><span>${name}</span><div><i style="width:${100*v/max}%"></i></div><b>${nfmt(v)}</b></div>`).join('')+'</div>'
}
function statsHTML(d){
 const q=d.summary,c=d.counts
 const dayMap=new Map(d.daily.map(r=>[r.label,r.visitors]))
 const daily=Array.from({length:d.days},(_,i)=>{
  const date=new Date(Date.parse(d.date)-i*86400000).toISOString().slice(0,10)
  return [date.slice(5).replace('-','/'),dayMap.get(date)||0]
 })
 const hours=Array.from({length:24},(_,i)=>[i+'시',d.hourly.find(r=>r.label===i)?.sessions||0])
 function breakdown(rows,keys){
  return keys.map(k=>{
   const r=rows.find(v=>v.label===k)
   return `<div class="spread reportRow"><span>${channelNames[k]}</span><span>${nfmt(r?.sessions)}회 · ${rate(r?.sessions||0,q.sessions)} · 신청 ${nfmt(r?.submitted)}건</span></div>`
  }).join('')
 }
 return `<div class="metrics">${metric('오늘 방문자',nfmt(c.today))}${metric('어제 방문자',nfmt(c.yesterday))}${metric('현재 접속 · 5분',nfmt(c.online))}${metric('누적 방문자 추정',nfmt(d.lifetime.browsers))}</div>
 <div class="row wrap period">${[1,7,30,90].map(k=>`<button class="${k===d.days?'primary':'soft'}" onclick="openStats(${k})">${k===1?'오늘':k+'일'}</button>`).join('')}</div>
 <p class="muted">${d.start} ~ ${d.date} · 한국 시간 · 누적 방문 ${nfmt(d.lifetime.sessions)}회</p>
 <div class="metrics">${metric('기간 방문자',nfmt(q.visitors))}${metric('방문 횟수',nfmt(q.sessions))}${metric('신규 방문',nfmt(q.firsts))}${metric('재방문',nfmt(q.sessions-q.firsts))}${metric('신청서 열람',nfmt(q.opened))}${metric('열람 후 미제출',nfmt(q.unfinished))}${metric('신청 완료',nfmt(q.submitted)+'건')}${metric('신청 전환율',rate(q.converted,q.sessions))}</div>
 <h3>유입 경로</h3>${breakdown(d.sources,['instagram','direct','other'])}
 <h3>기기별 방문</h3>${breakdown(d.devices,['mobile','desktop'])}
 <div class="chartPair"><div><h3>날짜별 방문자</h3>${chart(daily)}</div><div><h3>시간대별 방문 횟수</h3>${chart(hours)}</div></div>
 <details><summary>최근 방문 기록 · 최대 30건</summary>${d.recent.map(r=>`<div class="reportRow">${new Date(r.started).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',dateStyle:'short',timeStyle:'short'})} · ${channelNames[r.source]} · ${channelNames[r.device]} · ${r.submitted?'신청 완료':r.opened?'신청서 열람':'방문'}</div>`).join('')||'방문 기록이 없습니다.'}</details>
 <p class="note">방문자는 브라우저 기준 추정치입니다. 탭을 새로 열거나 30분 이상 방문 기록이 끊기거나 날짜가 바뀌면 새 방문으로 집계합니다. 신청 전환율은 접수까지 마친 방문 횟수를 전체 방문 횟수로 나눈 값입니다. 미제출에는 작성 중인 방문도 포함됩니다.</p>
 <p class="note">측정 시작 이후 방문 통계 설정이 켜진 브라우저만 반영됩니다. 식별자 만료·삭제, 기기 변경, 자동 접속 등으로 실제 인원과 다를 수 있습니다.</p>`
}
async function openStats(days=7){
 clearInterval(statsTimer)
 show(`<section class="business"><h2>방문 통계</h2><div class="row wrap"><button class="soft" onclick="openStats(${days})">새로고침</button><button class="pill" onclick="copyCode(location.origin+'/?utm_source=instagram')">인스타 전용 링크 복사</button></div><p class="note">기존 링크도 집계됩니다. 출처를 구분하려면 인스타 전용 링크를 사용하세요.</p><div id="report">통계를 불러오는 중…</div></section>`)
 const report=$('#report')
 const update=async()=>{
  if(!report.isConnected||!modal.open)return
  try{const d=await api('stats',{days});if(report.isConnected)report.innerHTML=statsHTML(d)}
  catch(e){report.textContent=e.message}
 }
 await update()
 if(!report.isConnected||!modal.open)return
 const timer=statsTimer=setInterval(update,60000)
 modal.addEventListener('close',()=>clearInterval(timer),{once:true})
}
function adminTools(){
 return `<section class="card"><h2>운영 관리</h2><div class="row wrap"><button class="primary" onclick="openStats()">방문 통계</button><button class="soft" onclick="openExport()">엑셀 · 데이터 백업</button><button class="soft" onclick="openPrivacy()">개인정보 파기 관리</button></div></section>`
}
async function openPrivacy(){
 const {overview:o,history,upcoming}=await api('privacy')
 const reasons={expired:'보유 기간 만료',event:'회차 삭제',individual:'개별 파기'}
 show(`<section class="business"><h2>개인정보 파기 관리</h2><div class="metrics">${metric('보관 중',o.records)}${metric('30일 내 만료',o.soon)}${metric('접수일 미상',o.unknown)}</div>
 <p class="note">접수일로부터 2년 후 일정 조회나 관리자 접속 등 다음 처리 시 신청서와 첨부 파일을 자동 파기합니다. 접수일이 없는 기존 자료는 수동 파기가 필요합니다. 내려받은 파일은 별도로 삭제하세요.</p>
 <h3>회차별 개별 파기</h3>
 ${list.length?`<select aria-label="파기할 신청자 회차" onchange="privacyRows(+this.value)">${list.map(e=>`<option value="${e.id}" ${e.id===active?.id?'selected':''}>${when(e)}</option>`).join('')}</select><div id="purgeList"></div>`:'등록된 회차가 없습니다.'}
 <h3>만료 예정 순서 · 최대 20명</h3>${upcoming.map(x=>`<div class="spread reportRow"><span>${x.eid}기 · ${x.id}번</span><span>${x.due}</span></div>`).join('')||'예정 내역이 없습니다.'}
 <h3>최근 파기 이력 · 최대 20건</h3>${history.map(h=>`<div class="reportRow">${new Date(h.erased).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})} · ${reasons[h.reason]} · ${h.records}명 / 사진 ${h.files}장</div>`).join('')||'파기 내역이 없습니다.'}</section>`)
 if(active)await privacyRows(active.id)
}
let privacyRequest=0
async function privacyRows(eid){
 const block=$('#purgeList'),request=++privacyRequest
 block.textContent='조회 중…'
 const result=await api('dashboard',{eid})
 if(request!==privacyRequest||result.active?.id!==eid)return
 block.innerHTML=result.people.map(p=>`<div class="spread reportRow"><span>${p.id}번 · ${esc(p.name)} · 연락처 끝 ${esc(p.phone.slice(-4))}<br><small>${states[p.state]} · 사진 ${p.photoCount}장</small></span><button class="danger" onclick="erasePerson(${eid},${p.id})">파기</button></div>`).join('')||'신청자가 없습니다.'
}
async function erasePerson(eid,id){
 if(!confirm(eid+'기 '+id+'번의 신청서, 연락처, 사진, 프로필, 호감 선택과 연결된 매칭이 영구 삭제됩니다. 복구할 수 없으며 현장 진행과 승인 인원에 영향을 줍니다. 진행할까요?'))return
 if(prompt('확인을 위해 참가 번호 '+id+'를 입력하세요.')!==String(id))return
 await api('erase',{eid,id,confirm:true})
 modal.close()
 await dashboard()
 toast('개인정보를 파기했습니다.')
}
// Uncompressed ZIP for XLSX and user-initiated archive downloads.
function zipFiles(files){
 const encoder=new TextEncoder(),entries=[],central=[]
 let offset=0,dirSize=0
 const table=Array.from({length:256},(_,i)=>{
  let value=i
  for(let j=0;j<8;j++)value=(value>>>1)^((value&1)?0xedb88320:0)
  return value
 })
 const header=(size,signature)=>{
  const v=new DataView(new ArrayBuffer(size))
  v.setUint32(0,signature,true)
  return v
 }
 for(const [path,raw] of files){
  const name=encoder.encode(path),bytes=typeof raw==='string'?encoder.encode(raw):raw
  if(offset+bytes.length>0xf0000000||central.length>=120000)throw Error('회차별로 나눠서 내려받아 주세요.')
  let crc=-1
  for(const byte of bytes)crc=(crc>>>8)^table[(crc^byte)&255]
  const local=header(30,0x04034b50),dir=header(46,0x02014b50)
  local.setUint16(4,20,true);local.setUint16(6,2048,true);local.setUint16(12,33,true)
  local.setUint32(14,~crc,true)
  local.setUint32(18,bytes.length,true);local.setUint32(22,bytes.length,true);local.setUint16(26,name.length,true)
  dir.setUint16(4,20,true)
  new Uint8Array(dir.buffer).set(new Uint8Array(local.buffer,4,26),6)
  dir.setUint32(42,offset,true)
  entries.push(local.buffer,name,bytes);central.push(dir.buffer,name)
  offset+=30+name.length+bytes.length;dirSize+=46+name.length
 }
 const end=header(22,0x06054b50)
 end.setUint16(8,files.length,true);end.setUint16(10,files.length,true)
 end.setUint32(12,dirSize,true);end.setUint32(16,offset,true)
 return new Blob([...entries,...central,end.buffer],{type:'application/zip'})
}
function excelBook(sheets){
 const base='http://schemas.openxmlformats.org/',rel=base+'officeDocument/2006/relationships',ns=base+'spreadsheetml/2006/main'
 const wrap=(name,xml)=>'<'+name+' xmlns="'+base+'package/2006/relationships">'+xml+'</'+name+'>'
 const files=[
 ['[Content_Types].xml','<Types xmlns="'+base+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>'],
 ['_rels/.rels',wrap('Relationships','<Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/>')],
 ['xl/workbook.xml','<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets>'+sheets.map(([title],i)=>'<sheet name="'+esc(title)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>'],
 ['xl/_rels/workbook.xml.rels',wrap('Relationships',sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join(''))]]
 for(const [i,[,rows]] of sheets.entries()){
  const xml=rows.map((row,n)=>'<row r="'+(n+1)+'">'+row.map(value=>{
   if(typeof value==='number')return '<c><v>'+value+'</v></c>'
   return '<c t="inlineStr"><is><t xml:space="preserve">'+esc(String(value??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,''))+'</t></is></c>'
  }).join('')+'</row>').join('')
  files.push(['xl/worksheets/sheet'+(i+1)+'.xml','<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="'+rows[0].length+'" width="21" customWidth="1"/></cols><sheetData>'+xml+'</sheetData></worksheet>'])
 }
 return new Blob([zipFiles(files)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
function toSheets(data){
 const peopleRows=[['회차','일시','지역','번호','이름','닉네임','성별','연락처','승인 상태','신청 금액(원)','입금 확인 시각','접수 시각','참가 구분','출생연도','거주지','음료','회사명','직무','직위','키','몸무게','스타일','수집 동의','제3자 제공 동의','환불 규정 동의','사진 수']]
 const eventRows=[['회차','일시','지역','장소','상태','성별 정원','남성 적용가','여성 적용가','신청 인원','입금 대기','승인 완료','입금 확인 합계(원)']]
 const pairs=[['회차','남성 번호','남성 이름','남성 연락처','여성 번호','여성 이름','여성 연락처']]
 const localTime=value=>value?new Date(value).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}):''
 for(const {event:e,records} of data){
  const paid=records.filter(p=>p.state==='yes'),time=e.day+' '+e.time
  eventRows.push([e.id,time,e.area,e.venue,phases[e.phase],e.cap,total(e,'m'),total(e,'f'),records.length,records.filter(p=>p.state==='pay').length,paid.length,paid.reduce((sum,p)=>sum+p.fee,0)])
  for(const p of records){
   const a=p.answers||{}
   peopleRows.push([e.id,time,e.area,p.id,p.name,p.nick,sex[p.sex],p.phone,states[p.state],p.fee,localTime(p.paid),localTime(a.submitted),a.visit,a.birth,a.residence,a.drink,a.company,p.job,a.position,a.height,a.weight,a.style,...[a.privacy,a.sharing,a.refund].map(v=>v==='yes'?'동의':v||''),p.photoCount])
   if(p.sex==='m'&&p.picks)for(const q of paid)if(q.sex==='f'&&q.picks?.includes(p.id)&&p.picks.includes(q.id))pairs.push([e.id,p.id,p.name,p.phone,q.id,q.name,q.phone])
  }
 }
 return [['회차 및 입금',eventRows],['신청자',peopleRows],['상호 매칭',pairs]]
}
function openExport(){
 show(`<h2>엑셀 · 데이터 백업</h2><form id="exportData">
 <label>내려받을 범위<select name="scope"><option value="all">전체 회차</option>${list.map(e=>`<option value="${e.id}" ${active?.id===e.id?'selected':''}>${when(e)}</option>`).join('')}</select></label>
 <label>파일 형식<select name="format" onchange="$('#archiveOptions').hidden=this.value!=='zip'"><option value="xlsx">엑셀 (.xlsx)</option><option value="zip">데이터 백업 (.zip)</option></select></label>
 <p class="note">엑셀에는 회차 및 입금 합계, 신청자, 상호 매칭 시트가 포함됩니다.</p>
 <div id="archiveOptions" hidden><p class="note">ZIP에는 엑셀, 신청 코드·프로필·선택 내역이 담긴 JSON이 포함됩니다. 전체 회차를 선택하면 게시 중인 포스터와 통계 요약도 포함합니다.</p><label><input type="checkbox" name="photos"> 얼굴·전신·직업 증빙 사진도 포함</label><small>사진이 많으면 회차별로 나누어 PC에서 내려받으세요.</small></div>
 <p class="note">파일은 암호화되지 않습니다. 안전한 기기에 보관하고 개인정보 파기 시 내려받은 사본도 삭제하세요.</p>
 <label><input type="checkbox" required> 개인정보가 포함된 파일임을 확인했습니다.</label>
 <button type="submit" class="primary wide">파일 만들기</button><div id="exportStatus" role="status"></div></form>`)
}
actions.exportData=async ({scope,format,photos},form)=>{
 const status=$('#exportStatus'),data=[],files=[]
 const selection=list.filter(e=>scope==='all'||e.id===Number(scope))
 if(!selection.length&&format!=='zip')return toast('내려받을 회차가 없습니다.')
 const running=()=>form.isConnected&&modal.open
 try{
  for(const e of selection){
   if(!running())return
   status.textContent=e.id+'기 신청 내역 준비 중…'
   data.push(await api('archive',{eid:e.id}))
  }
  const book=excelBook(toSheets(data))
  let result=book
  if(format==='zip'){
   const backup={version:1,createdAt:new Date().toISOString(),data,photos:!!photos}
   files.push(['CITA.xlsx',new Uint8Array(await book.arrayBuffer())])
   if(scope==='all'){
    backup.posters=await api('posters')
    backup.stats=await api('stats',{days:90})
    delete backup.stats.recent
    backup.count=await api('count')
    for(const item of backup.posters){
     if(!running())return
     const r=await fetch('/posters/'+item.id)
     if(!r.ok)throw Error('포스터를 불러오지 못했습니다.')
     files.push(['posters/'+item.id+'.jpg',new Uint8Array(await r.arrayBuffer())])
    }
   }
   files.push(['cita.json',JSON.stringify(backup,null,2)])
   if(photos)for(const {event,records} of data)for(const p of records)for(let index=0;index<p.photoCount;index++){
    if(!running())return
    status.textContent=event.id+'기 '+p.id+'번 첨부 파일 준비 중…'
    const r=await fetch('/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'photo',id:p.id,index})})
    if(!r.ok)throw Error('사진을 읽지 못해 백업을 중단했습니다. 다시 로그인한 후 확인해 주세요.')
    files.push(['photos/'+event.id+'/'+p.id+'-'+(index+1)+'.jpg',new Uint8Array(await r.arrayBuffer())])
   }
   result=zipFiles(files)
  }
  if(!running())return
  const link=document.createElement('a')
  link.href=URL.createObjectURL(result);link.download='CITA-'+scope+'-'+today+'.'+format
  link.textContent='준비된 파일 다운로드';link.className='soft wide'
  status.replaceChildren(link)
  modal.addEventListener('close',()=>URL.revokeObjectURL(link.href),{once:true})
  link.click()
 }catch(err){status.textContent=err.message}
}
