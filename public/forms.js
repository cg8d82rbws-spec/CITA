
const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog'),admin=location.pathname.replace(/\/$/,'')==='/admin'||location.pathname==='/admin/test',demo=location.pathname==='/admin/test'
const icons={heart:'M12 21S1.8 14 2 7.7C2.2 2 9 2 12 7c3-5 10-5 10 1 0 5-7 10-10 13Z',user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0',pin:'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',cal:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M8 15h2m4 0h2',mail:'M2 5h20v14H2zM2 5l10 8 10-8'}
const icon=(k,n=20)=>'<svg width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
const logo=`<a class="brand" href="/" aria-label="씨타 홈"><svg xmlns="http://www.w3.org/2000/svg" viewBox="172 132 926 406" role="img" aria-label="CITA 씨타">
 <defs>
  <linearGradient id="rose" x1="0" y1="0" x2=".28" y2="1">
   <stop stop-color="#812c40"/><stop offset=".5" stop-color="#b36069"/><stop offset="1" stop-color="#8a3145"/>
  </linearGradient>
 </defs>
 <g fill="url(#rose)">
  <path d="M498 326 495 277 C419 217 255 251 251 370 C248 494 461 540 508 416 C476 469 432 491 374 475 C277 449 267 263 399 255 Q469 251 498 326Z"/>
  <path d="M523 277H585 Q570 278 570 299V456 Q570 476 585 477H523 Q538 476 538 456V299 Q538 278 523 277Z"/>
  <path d="M595 312 603 277H791L799 312 Q787 282 751 282H721 Q713 282 713 291V451L681 460V291 Q681 282 673 282H642 Q607 282 595 312 M681 470 713 461 Q714 492 736 495H657Q680 492 681 470"/>
  <path d="M806 421 881 274 935 377 904 388 866 315 816 418Z M801 433 810 430 794 466 Q784 494 812 495H748 Q775 491 788 459Z M910 399 941 389 980 463 Q996 492 1025 495H923 Q953 493 940 465Z"/>
  <path d="M245 348 C141 430 197 531 396 515 C540 505 704 460 927 382 C1074 328 1123 234 991 211 C1128 225 1128 315 949 383 C756 455 548 519 376 526 C166 534 134 422 245 348Z"/>
  <path d="M623 266 Q829 145 932 224 Q837 158 623 266Z"/>
  <path d="M942 222 C866 165 914 117 953 168 C987 101 1090 174 909 253 C1058 171 979 122 953 174 C933 136 887 163 942 222Z"/>
 </g>
</svg></a>`
const money=n=>n.toLocaleString('ko-KR')+'원',sex={m:'남성',f:'여성'},states={wait:'신청 검토 대기',pay:'1차 승인 대기 · 입금 대기',yes:'승인 완료',no:'미승인'},phases={open:'모집 중',closed:'모집 마감',vote:'호감 선택 중',done:'선택 마감'}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const when=e=>e.day+' · '+e.time+' · '+e.area
function toast(t){document.querySelectorAll('.notice').forEach(x=>x.remove());const n=document.createElement('div');n.className='notice';n.role='alert';n.textContent=t;(modal.open?modal:document.body).append(n);setTimeout(()=>n.remove(),4000)}
function show(html){modal.innerHTML='<button class="close" aria-label="닫기" onclick="modal.close()">×</button>'+html;modal.showModal();modal.scrollTop=0}
async function api(action,data={}){
 const r=await fetch('/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,...data,demo})})
 const v=await r.json();if(!r.ok){if(r.status===401&&admin)login();throw Error(v.error)}return v
}
window.onunhandledrejection=e=>toast(e.reason.message||'연결을 확인해 주세요.')
document.addEventListener('submit',async ev=>{ev.preventDefault();const form=ev.target,button=form.querySelector('button[type=submit]');if(button)button.disabled=true;try{await actions[form.getAttribute("id")](Object.fromEntries(new FormData(form)),form)}finally{if(button)button.disabled=form.getAttribute("id")==="posterUpload"&&!form.dataURL}})
const actions={}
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
     const r=await fetch('/api/posters/'+item.id)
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

const today=new Date(Date.now()+32400000).toISOString().slice(0,10)
let events=[],month=today.slice(0,7),day='',chosen
async function refreshCount(){
 const banner=$('#tally')
 if(!banner||admin)return
 banner.hidden=false
 if(!banner.innerHTML)banner.innerHTML=icon("heart",18)+' <a href="#schedule" style="color:inherit">CITA · 만남 일정 확인하기</a>'
 try{
  const {total}=await api('count')
  if(!Number.isSafeInteger(total))return
  banner.innerHTML=icon('heart',18)+' 누적 신청 <strong>'+total.toLocaleString('ko-KR')+'명</strong>'
 }catch{}
}
function enlargePoster(id,title){
 show(`<img class="largePoster" alt="${esc(title)}" src="/api/posters/${id}">`)
}
async function mountPosters(){
 const slides=$('#slides'),nav=$('#posterNav')
 const items=await api('posters')
 if(!items.length)return
 for(const item of items){
  const page=document.createElement('button')
  page.className='posterPage'
  page.setAttribute('aria-label',item.title+' 크게 보기')
  page.innerHTML=`<img alt="" loading="lazy" src="/api/posters/${item.id}"><img loading="lazy" alt="${esc(item.title)}" src="/api/posters/${item.id}">`
  page.onclick=()=>enlargePoster(item.id,item.title)
  slides.append(page)
 }
 nav.innerHTML='<button aria-label="이전 장">‹</button><span aria-live="polite"></span><button aria-label="다음 장">›</button>'
 const n=items.length+1
 const currentSlide=()=>Math.round(slides.scrollLeft/slides.clientWidth)
 function update(){
  const i=currentSlide()
  nav.children[1].textContent=(i===0?'포스터 보기':'눌러서 크게 보기')+' · '+(i+1)+' / '+n
 }
 function step(delta){
  slides.scrollTo({left:((currentSlide()+delta+n)%n)*slides.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 }
 nav.children[0].onclick=()=>step(-1)
 nav.children[2].onclick=()=>step(1)
 slides.addEventListener('scroll',update,{passive:true})
 slides.onkeydown=ev=>{
  if(['ArrowRight','ArrowLeft'].includes(ev.key)){ev.preventDefault();step(ev.key==='ArrowRight'?1:-1)}
 }
 update()
}
async function posterManager(){
 show(`<h2>메인 포스터 관리</h2><p class="muted">첫 장은 씨타 소개로 고정됩니다. 게시하면 다음 장부터 참가자에게 공개됩니다.</p>
 <form id="posterUpload">
 <label>포스터 선택 · JPG, PNG, WebP (최대 15MB)<input type="file" required accept="image/jpeg,image/png,image/webp" onchange="preparePoster(this)"></label>
 <div id="posterPreview"></div>
 <label>포스터 설명<input name="title" required maxlength="80" placeholder="예시 · 1월 마곡 소개팅 안내"></label>
 <button type="submit" disabled class="primary wide">포스터 게시</button></form>
 <h3 style="margin-top:24px">게시 중인 포스터</h3><div id="posterRows">불러오는 중…</div>`)
 await updatePosterRows()
}
async function updatePosterRows(){
 const rows=$('#posterRows')
 const items=await api('posters')
 if(!rows?.isConnected)return
 rows.innerHTML=items.length?'':'<p class="muted">등록된 포스터가 없습니다.</p>'
 items.forEach(({id,title},i)=>{
  const row=document.createElement('div')
  row.className='posterRow'
  row.innerHTML=`<button aria-label="포스터 확대"><img alt="${esc(title)}" src="/api/posters/${id}"></button><div><b>${i+2}번째 장 · ${esc(title)}</b><div class="row wrap"><button class="soft" ${i===0?'disabled':''}>앞으로</button><button class="soft" ${i===items.length-1?'disabled':''}>뒤로</button><button class="danger">삭제</button></div></div>`
  const [preview,prev,next,remove]=row.querySelectorAll('button')
  preview.onclick=()=>window.open('/api/posters/'+id,'_blank','noopener')
  async function change(step){
   if(!step&&!confirm('이 포스터를 메인 화면과 저장소에서 삭제할까요?'))return
   rows.querySelectorAll('button').forEach(x=>x.disabled=true)
   try{await api(step?'movePoster':'deletePoster',{id,step})}
   finally{if(rows.isConnected)await updatePosterRows()}
  }
  prev.onclick=()=>change(-1);next.onclick=()=>change(1);remove.onclick=()=>change(0)
  rows.append(row)
 })
}
async function preparePoster(input){
 const file=input.files[0],form=input.form,btn=form.querySelector('button'),preview=$('#posterPreview')
 form.dataURL=null;btn.disabled=true;preview.replaceChildren()
 if(!file)return
 input.disabled=true
 const url=URL.createObjectURL(file)
 try{
  if(file.size>15*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('15MB 이하의 JPG, PNG, WebP 파일을 선택해 주세요.')
  const img=new Image()
  img.src=url;await img.decode()
  const c=document.createElement('canvas')
  const ratio=Math.min(1,2400/Math.max(img.naturalWidth,img.naturalHeight))
  c.width=Math.max(1,Math.round(img.naturalWidth*ratio));c.height=Math.max(1,Math.round(img.naturalHeight*ratio))
  const ctx=c.getContext('2d')
  ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height)
  let data
  for(const q of [.94,.85,.72,.55]){
   data=c.toDataURL('image/jpeg',q)
   if(data.length<3200000)break
  }
  if(!data.startsWith('data:image/jpeg;base64,')||data.length>=3200000)throw Error('이미지 크기를 줄여서 다시 선택해 주세요.')
  const pic=new Image();pic.src=data;pic.alt='게시 전 미리보기'
  preview.replaceChildren(pic)
  form.dataURL=data.split(',')[1]
  btn.disabled=false
 }catch(err){input.value='';preview.textContent=err.name==='EncodingError'?'이미지를 읽지 못했습니다. 다른 파일을 선택해 주세요.':err.message}
 finally{URL.revokeObjectURL(url);input.disabled=false}
}
actions.posterUpload=async ({title},form)=>{
 if(!form.dataURL)return
 const file=form.querySelector('input[type=file]'),btn=form.querySelector('button')
 file.disabled=true;btn.textContent='게시 중…'
 try{
  await api('publishPoster',{title,image:form.dataURL})
  if(!form.isConnected)return
  form.reset();form.dataURL=null;$('#posterPreview').replaceChildren()
  toast('포스터를 게시했습니다.')
  await updatePosterRows()
 }finally{file.disabled=false;btn.textContent='포스터 게시'}
}

async function addPhoto(input,i){
 const file=input.files[0],area=$('#preview'+i),form=input.form
 input.photo=null;area.replaceChildren()
 if(!file)return
 const btn=form.querySelector('[type=submit]')
 const preview=admin
 input.busy=true;btn.disabled=true;input.disabled=true
 area.textContent='사진 준비 중…'
 const url=URL.createObjectURL(file)
 try{
  if(file.size>10*1024*1024||!['image/jpeg','image/png'].includes(file.type))throw Error('10MB 이하의 JPG, JPEG, PNG 사진을 선택해 주세요.')
  const img=new Image()
  img.src=url
  await img.decode()
  const canvas=document.createElement('canvas')
  const ratio=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight))
  canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio))
  canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio))
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(img,0,0,canvas.width,canvas.height)
  let data
  for(const quality of [.87,.72,.55,.35]){
   data=canvas.toDataURL('image/jpeg',quality)
   if(data.length<=1100000)break
  }
  if(!data.startsWith('data:image/jpeg;base64,')||data.length>1100000)throw Error('더 작은 사진을 선택해 주세요.')
  input.photo=data.split(',')[1]
  const thumb=new Image();thumb.src=data;thumb.alt=photoNames[i];thumb.style='width:110px;vertical-align:middle;margin-right:15px;border-radius:10px'
  const remove=document.createElement('button');remove.type='button';remove.className='soft';remove.textContent='삭제'
  remove.onclick=()=>{input.value='';input.photo=null;area.replaceChildren()}
  area.replaceChildren(thumb,remove)
 }catch(err){area.textContent=err.name==='EncodingError'?'사진을 열 수 없어요. 다시 선택해 주세요.':err.message;input.value=''}
 finally{
  URL.revokeObjectURL(url);input.busy=input.disabled=false
  btn.disabled=preview||Array.from(form.querySelectorAll('input[type=file]')).some(el=>el.busy)
 }
}
async function viewPhotos(id,count){
 show('<h2>참가자 '+id+'번 사진</h2><div id="gallery">불러오는 중…</div>')
 const gallery=$('#gallery'),urls=[]
 modal.addEventListener('close',()=>urls.forEach(url=>URL.revokeObjectURL(url)),{once:true})
 try{
  for(let index=0;index<count;index++){
   const res=await fetch('/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'photo',id,index})})
   if(!res.ok)throw Error((await res.json()).error)
   const blob=await res.blob()
   if(!modal.open||!gallery.isConnected)return
   if(!index)gallery.textContent=''
   const img=new Image()
   img.src=URL.createObjectURL(blob);urls.push(img.src)
   img.alt='신청 사진 '+(index+1);img.style='width:100%;border-radius:12px'
   gallery.append(photoNames[index],img)
  }
 }catch(err){gallery.textContent=err.message}
}

const photoNames=['얼굴 사진','전신 사진','직업 확인 증빙']
const drinks=['아메리카노(hot)','아메리카노(ice)','녹차(hot)','녹차(ice)','생수']
function radio(key,options){
 return options.map(item=>{
 const [v,label,disabled]=Array.isArray(item)?item:[item,item,false]
 return `<label class="choice"><input type="radio" required name="${key}" value="${esc(v)}" ${disabled?'disabled':''}> ${esc(label)}</label>`
 }).join('')
}
function attachment(i){
 return `<label>${photoNames[i]} 1장<input type="file" required accept=".jpg,.jpeg,.png,image/jpeg,image/png" onchange="addPhoto(this,${i})"></label><div id="preview${i}"></div>`
}
const agreeOptions=[['yes','동의합니다'],['no','동의하지 않습니다']]
function applyForm(preview=false){
 if(!preview)recordVisit('open')
 const e=chosen,options=preview?[e]:events
 show(`<h2>${preview?'신청서 미리보기':'참가 신청서'}</h2>
 <p class="muted">${preview?'예시 일정입니다. 제출되지 않습니다.':'만 19세 이상만 신청할 수 있습니다.'} 몸무게 외 모든 항목은 필수입니다.</p>
 <form id="apply" oninput="this.querySelector('.formError').textContent=''">
 <fieldset><legend>1. 참가일 선택</legend>
 ${options.map(x=>`<label class="choice"><input type="radio" required name="session" value="${x.id}" ${e.id===x.id?'checked':''} ${x.nm+(x.pm||0)>=x.cap&&x.nf+(x.pf||0)>=x.cap?'disabled':''} onchange="changeSession(+this.value)">${when(x)} (${x.id}기)</label>`).join('')}</fieldset>
 <fieldset><legend>2. 씨타 신규/재참가</legend>${radio('visit',['신규','재참가'])}</fieldset>
 <fieldset><legend>3. 성별</legend><div id="sexChoices">${sexOptions(e)}</div></fieldset>
 <fieldset><legend>4. 이름 / 거주지 / 출생연도</legend>
 <label>이름<input name="name" required maxlength="30" autocomplete="name"></label>
 <div class="pair"><label>거주지<input name="residence" placeholder="서울 강서구" required maxlength="100"></label><label>출생연도<input type="number" inputmode="numeric" name="birth" required min="1900" max="${Number(today.slice(0,4))-19}" placeholder="1990"></label></div></fieldset>
 <fieldset><legend>5. 음료 선택</legend><small>선택해 주시면 당일 미리 준비해 놓습니다.</small>${radio('drink',drinks)}</fieldset>
 <fieldset><legend>6. 회사명 또는 사업자명 / 직무 / 직위</legend>
 <label>회사명 또는 사업자명<input name="company" required maxlength="100"></label>
 <div class="pair"><label>직무<input name="job" required maxlength="40"></label><label>직위<input name="position" required maxlength="100"></label></div></fieldset>
 <fieldset><legend>7. 키 / 몸무게(선택) / 스타일</legend><div class="pair"><label>키 (cm)<input name="height" required type="number" min="1" max="299" step="0.1" placeholder="180"></label><label>몸무게 (kg, 선택)<input name="weight" type="number" min="1" max="650" step="0.1" placeholder="75"></label></div>
 <label>스타일<input name="style" required maxlength="100" placeholder="예시 · 듬직한, 청순한"></label></fieldset>
 <fieldset><legend>8. 본인 확인을 위한 사진 2장</legend><small>얼굴·전신 각 1장 · JPG, JPEG, PNG · 장당 10MB 이하</small>${attachment(0)}${attachment(1)}</fieldset>
 <fieldset><legend>9. 직업 확인 첨부</legend><small>사원증, 명함, 사업자등록증, 재직증명서 중 1장 · JPG, JPEG, PNG · 10MB 이하<br>주민등록번호 등 직업 확인에 불필요한 정보는 가려 주세요.</small>${attachment(2)}</fieldset>
 <fieldset><legend>10. 연락처</legend><small>정확히 기재해 주세요. 연락처 공유 뒤에 카카오톡 초대 예정입니다. 카카오톡 친구 추가 허용 설정을 꼭 확인해 주세요!</small><label>휴대폰 번호<input name="phone" type="tel" required pattern="010-?[0-9]{4}-?[0-9]{4}" placeholder="010-0000-0000"></label></fieldset>
 <fieldset><legend>11. 개인정보 수집 및 이용 동의</legend>
 <p>동의를 거부하실 수 있으나 소개팅 이용이 불가한 점 양해 부탁드립니다. 홍보용 사진 및 영상은 홍보 목적 외 사용하지 않습니다.</p>
 <div class="terms"><b>수집 및 이용하는 개인정보 항목</b>이름, 연락처, 사진(얼굴, 전신), 증명서(명함, 사원증, 사업자등록증, 재직증명서 등 직업 확인 목적), 홍보용 사진 및 영상 촬영, 위 신청서 응답 및 호감 선택 내역
 <b>수집 및 이용 목적</b>이벤트 진행 및 신분 확인, 운영 관리 및 홍보 관련
 <b>보유 및 이용 기간</b>2년</div>${radio('privacy',agreeOptions)}</fieldset>
 <fieldset><legend>12. 개인정보 제3자 제공 동의</legend><p>동의하지 않을 경우, 설문 참여가 제한될 수 있습니다.</p>
 <div class="terms"><b>제공받는 자</b>이벤트 신청자<b>제공받는 자의 이용 목적</b>매칭 상대방 간 연락 및 상호 확인<b>제공하는 항목</b>이름(닉네임), 연락처<b>제공받는 자의 보유 및 이용 기간</b>매칭 안내 후 2년</div>${radio('sharing',agreeOptions)}</fieldset>
 <fieldset><legend>13. 씨타(CITA) 환불 및 일정 변경 안내</legend>
 <p>씨타는 참가 신청서를 검토한 후 회차별 남녀 참가 인원과 진행 일정을 확정합니다. 로테이션 소개팅은 확정된 인원을 기준으로 대화 순서와 좌석을 편성하므로, 참가 확정 이후의 취소나 불참은 해당 회차의 진행과 다른 참가자의 만남 기회에 영향을 줄 수 있습니다.</p>
 <div class="terms"><b>1. 참가 취소 및 환불</b>참가 확정 안내 이후에는 개인 사정, 단순 변심 또는 개인 일정 변경에 따른 취소와 참가비 환불이 불가합니다.
 <b>2. 참가 일정 변경</b>참가 확정 이후에는 개인 사유로 다른 회차로 변경할 수 없습니다.
 <b>3. 당일 취소 및 무단 불참</b>행사 당일 취소하거나 사전 연락 없이 불참한 경우, 향후 씨타 프로그램 참여가 영구적으로 제한됩니다. 신청 전 행사 일시를 확인하시고, 참석 가능한 회차에 한해 신청해 주시기 바랍니다.
 <b>4. 최소 진행 인원 미충족에 따른 취소 및 환불</b>신청하신 회차의 모집 인원이 최소 진행 기준에 미달하여 행사가 취소되는 경우, 씨타는 해당 회차의 참가자에게 취소 사실을 개별 안내하고 실제 결제하신 참가비 전액을 환불해 드립니다.</div>
 ${radio('refund',[['yes','동의']])}</fieldset>
 <p class="formError accent" role="alert"></p><button type="submit" class="primary wide" ${preview?'disabled':''}>${preview?'미리보기 · 제출 불가':'참가 신청하기'}</button></form>`)
}
function sexOptions(e){return radio('sex',['m','f'].map(k=>[k,(k==='m'?'남자':'여자')+' · '+price(e,k,true)+(e['n'+k]+(e['p'+k]||0)>=e.cap?' · 마감':''),e['n'+k]+(e['p'+k]||0)>=e.cap]))}
function changeSession(id){
 const e=events.find(x=>x.id===id)
 if(e)$('#sexChoices').innerHTML=sexOptions(e)
}
function previewForm(){
 chosen={id:1,day:'예시 일정',time:'19:00',area:'마곡',m:40000,f:25000,cap:6,nm:0,nf:0}
 applyForm(true)
}
actions.apply=async (d,form)=>{
 if(admin)return
 const e=events.find(x=>x.id===+d.session)
 const btn=form.querySelector('[type=submit]')
 if(d.privacy!=='yes'||d.sharing!=='yes'||d.refund!=='yes'){
  form.querySelector('.formError').textContent='신청하려면 개인정보 수집·이용, 제3자 제공 및 환불 규정에 동의해 주세요.'
  return
 }
 let code
 try{
  btn.textContent='접수 중…'
  const images=Array.from(form.querySelectorAll('input[type=file]'),el=>el.photo)
  if(!images.every(Boolean))throw Error('사진 3장이 준비되었는지 확인해 주세요.')
  const result=await api('apply',{...d,traffic:visit&&!trackingOff()?{sid:visit.sid,visitor:visit.visitor}:null,images,eid:e.id,birth:+d.birth,age:Number(today.slice(0,4))-Number(d.birth),height:+d.height,weight:d.weight?+d.weight:null,phone:d.phone.replaceAll('-',''),fee:total(e,d.sex),agree:true})
  code=result.code;refreshCount()
 }catch(err){form.querySelector('.formError').textContent=err.message;return}
 finally{btn.textContent='참가 신청하기'}
 try{localStorage.cita=code}catch{}
 show(`<h2>신청이 접수됐어요</h2><p>현재 신청 검토 대기 중입니다. 1차 승인 후 운영자가 별도로 입금 안내를 드립니다. 아래 개인 코드를 꼭 보관해 주세요. 승인 조회와 호감 선택에 필요해요.</p><div class="details code">${code}</div><button class="soft wide" onclick="copyCode('${code}')">코드 복사</button><button class="primary wide" onclick="modal.close()">확인</button>`)
}
async function copyCode(c){await navigator.clipboard.writeText(c);toast('복사했습니다.')}
function lookup(){
 show('<h2>내 신청 확인</h2><form id="lookup"><label>개인 신청 코드<input name="code" required maxlength="20" placeholder="신청 후 받은 코드 16자리"></label><small>코드를 다른 사람과 공유하지 마세요.</small><button type="submit" class="primary wide">신청 내역 보기</button></form>')
 try{$('#lookup input').value=localStorage.cita||''}catch{}
}
const groups=[
 ['기본 정보',[['stature','키 (cm)'],['jobTitle','직업'],['year','출생연도'],['region','거주 지역']]],
 ['나의 기본 성향',[['mbti','MBTI'],['nature','성격'],['hobby','취미']]],
 ['음주 · 흡연',[['amount','주량'],['frequency','음주 빈도'],['smoke','흡연 여부']]],
 ['요즘 나의 관심사',[['interest','넷플릭스, 러닝, 요리 등']]],
 ['나만의 행복 버튼',[['happy','산책, 여행, 맛집 탐방 등']]],
 ['연애에서 중요하게 생각하는 것',[['important','연락, 만남의 빈도 등']]],
 ['나의 입맛 취향',[['food','좋아하는 음식, 매운맛 등']]],
 ['내가 상대방에게 반하는 순간',[['attraction','다정하게 챙겨 줄 때 등']]],
 ['연인에게 나는 이런 모습이에요',[['partner','애정 표현이 많은 편, 든든한 편 등']]]
]
let current
const goBack='<button type="button" class="soft wide" onclick="actions.lookup({code:myCode})">내 신청으로 돌아가기</button>'
function profileForm(){
 const me=current.cards.find(x=>x.id===current.id)?.card||{}
 show(`<h2>나의 프로필 카드</h2><div class="details"><div class="eyebrow">CITA · ${current.eid}기</div><h2>${current.nick} · ${current.id}번</h2><small>자동으로 배정된 닉네임입니다.</small></div>
 <form id="profile"><p class="note">같은 회차에서 입금 확인이 끝난 참가자에게 아래 내용이 공개됩니다. 실명, 연락처, 회사명, 상세 주소는 적지 마세요. 공개하고 싶지 않은 항목은 ‘비공개’로 적어 주세요.</p>
 ${groups.map(([title,fields],i)=>`<section class="group"><b>${i?String(i).padStart(2,'0')+' · ':''}${title}</b>${fields.map(([k,l])=>`<label>${l}${k==='smoke'?`<select name="smoke" required><option value="">선택해 주세요</option>${['흡연','비흡연','비공개'].map(v=>'<option '+(me[k]===v?'selected':'')+'>'+v+'</option>').join('')}</select>`:`<input required name="${k}" maxlength="120" value="${esc(me[k]||'')}" placeholder="${k==='year'?'예시 · 1995':l}">`}</label>`).join('')}</section>`).join('')}
 <label><input name="consent" type="checkbox" required> 같은 회차 승인 참가자에게 닉네임과 카드 내용을 공유하는 데 동의합니다.</label>
 <button type="submit" class="primary wide">저장하고 공유하기</button>${me.year?'<button type="button" class="danger wide" onclick="clearCard()">카드 삭제 및 공유 중지</button>':''}${goBack}</form>`)
}
actions.profile=async ({consent,...card})=>{
 await api('profile',{code:myCode,consent:!!consent,card})
 await actions.lookup({code:myCode});toast('프로필을 공유했습니다.')
}
async function clearCard(){
 if(!confirm('작성한 카드를 삭제하고 공유를 중지할까요?'))return
 await api('profile',{code:myCode,card:null});await actions.lookup({code:myCode})
}
function browseCards(){
 show(`<h2>우리 회차 프로필</h2><p class="muted">공유한 카드만 볼 수 있어요. 다른 곳에 공유하거나 캡처하지 마세요.</p>`+(current.cards.map((x,i)=>`<button class="slot" onclick="openCard(${i})"><b class="accent">${x.nick} · ${x.id}번</b> ${x.id===current.id?'(나)':''}<br>${esc(x.card.jobTitle)} · ${esc(x.card.year)} · ${esc(x.card.region)}</button>`).join('')||'아직 공유한 카드가 없습니다.')+goBack)
}
function openCard(i){
 const x=current.cards[i]
 show(`<article class="profileCard"><div class="eyebrow center">CITA &nbsp; / &nbsp; ${current.eid}기 · ${x.id}번</div><h2 class="center">${x.nick}</h2>
 ${groups.map(([title,fields],j)=>`<section class="group"><b>${j?String(j).padStart(2,'0')+' · ':''}${title}</b><div>${fields.map(([k,l])=>(fields.length>1?'<small>'+l+' </small>':'')+esc(x.card[k])).join(' &nbsp; ')}</div></section>`).join('')}</article><button class="soft wide" onclick="browseCards()">카드 목록</button>${goBack}`)
}
function reviewButtons(p){
 const labels={pay:p.state==='yes'?'입금 확인 취소':'1차 승인',yes:'입금 확인 · 승인 완료',wait:'검토 대기로',no:'거절'}
 return ({wait:['pay','no'],pay:['yes','wait','no'],yes:['pay'],no:['wait']})[p.state].map(k=>`<button class="${k==='yes'||p.state==='wait'&&k==='pay'?'primary':'soft'}" onclick="review(${p.id},'${k}')">${labels[k]}</button>`).join('')
}
const total=(e,k)=>e['u'+k]==='won'?e[k]-(e['d'+k]||0):Math.round(e[k]*(100-(e['d'+k]||0))/100)
function price(e,k,plain=false){
 e=e||{m:40000,f:25000}
 const d=e['d'+k]
 if(!d)return money(e[k])
 const amount=e['u'+k]==='won'?money(d):d+'%'
 return plain?money(e[k])+' · '+amount+' 할인 · '+money(total(e,k)):`<del class="muted">${money(e[k])}</del> <span class="accent">${amount} 할인</span> ${money(total(e,k))}`
}
function discountInput(e,k){
 const won=e['u'+k]==='won'
 return `<div><label>${sex[k]} 할인 방식<select name="u${k}" onchange="switchDiscount(this,'${k}')"><option value="percent" ${won?'':'selected'}>할인율 (%)</option><option value="won" ${won?'selected':''}>금액 (원)</option></select></label>
 <label><span id="discountLabel${k}">${won?'할인 금액 (원)':'할인율 (%)'}</span><input type="number" inputmode="numeric" name="d${k}" required min="0" max="${won?e[k]:100}" value="${e['d'+k]||0}"></label></div>`
}
function switchDiscount(select,k){
 const form=select.form,field=form.elements.namedItem('d'+k)
 $('#discountLabel'+k).textContent=select.value==='won'?'할인 금액 (원)':'할인율 (%)'
 field.value=0
 pricePreview(form)
 field.focus();field.select()
}
function pricePreview(form){
 const e=Object.fromEntries(new FormData(form))
 for(const k of ['m','f']){
  const field=form.elements.namedItem('d'+k)
  const won=e['u'+k]==='won'
  field.max=won?e[k]:100
  if(!field.validity.valid){
   $('#totals').textContent=won?'할인 금액은 0원부터 정가까지 입력하세요.':'할인율은 0~100%로 입력하세요.'
   return
  }
 }
 $('#totals').textContent='적용가 · 남성 '+money(total(e,'m'))+' / 여성 '+money(total(e,'f'))
}
async function sample(){
 let eid=active?.id
 if(!eid){
  const day=new Date(Date.now()+8*86400000).toISOString().slice(0,10)
  eid=(await api('save',{day,time:'19:00',area:'마곡',venue:'테스트',cap:6,m:40000,f:25000,dm:10,df:20})).id
 }
 await api('sample',{eid});await dashboard(eid)
}

let myCode
actions.lookup=async d=>{
 myCode=d.code.trim().toUpperCase()
 const p=current=await api('status',{code:myCode})
 show(`<h2>${states[p.state]}</h2><p>${when(p)}<br>신청 금액 · ${money(p.fee)}</p>`+(p.state==='yes'?`<h3 class="accent">${p.nick} · ${sex[p.sex]} ${p.id}번</h3><p>${esc(p.venue||'상세 장소는 별도 안내 예정')}</p><div class="pair"><button class="primary" onclick="profileForm()">프로필 ${p.cards.some(x=>x.id===p.id)?'수정':'작성'}</button><button class="soft" onclick="browseCards()">프로필 보기 (${p.cards.length})</button></div><hr>`+(p.options?`<form id="vote"><b>다시 만나고 싶은 이성 3명을 선택하세요.</b><div class="pair">${p.options.map(i=>'<label class="vote"><input type="checkbox" name="pick" value="'+i+'"> '+i+'번 '+p.names[i]+'</label>').join('')}</div><small>제출 후 수정할 수 없습니다. 결과는 운영자만 확인합니다.</small><button type="submit" class="primary wide">선택 제출</button></form>`:`<p>${p.voted?'호감 선택을 제출했어요.':p.phase==='done'?'선택이 마감됐어요.':'현장에서 호감 선택이 시작되면 다시 조회해 주세요.'}</p>`):p.state==='pay'?'<p>1차 검토를 통과했어요. 운영자의 별도 입금 안내를 기다려 주세요. 입금 확인 후 닉네임과 프로필 카드가 열립니다.</p>':'')+(demo?'<button class="soft wide" onclick="modal.close();dashboard()">테스트 관리로 돌아가기</button>':'<button class="soft wide" onclick="lookup()">다른 신청 조회</button>'))
}
actions.vote=async(d,form)=>{
 const picks=new FormData(form).getAll('pick').map(Number)
 if(picks.length!==3)return toast('정확히 3명을 선택해 주세요.')
 if(confirm(picks.join('번, ')+'번을 선택하시겠어요? 제출 후 변경할 수 없습니다.')){await api('vote',{code:myCode,picks});await actions.lookup({code:myCode})}
}
let active,people=[],list=[]
function login(){
 modal.close();$('header').innerHTML=logo+'운영자 전용'
 main.innerHTML='<form class="card login" id="login"><h2>관리자 로그인</h2><label>관리자 비밀번호<input name="password" type="password" autocomplete="current-password" required></label><button class="primary wide" type="submit">로그인</button></form>'
}
actions.login=async d=>{await api('login',d);await dashboard()}
function answerDetails(p){
 const a=p.answers
 if(!a)return ''
 return `<details style="margin-bottom:14px"><summary>신청서 상세 · ${esc(a.visit)} · ${esc(a.drink)}</summary>
 <div class="terms"><b>참가 회차</b>${when(active)} (${active.id}기)
 <b>이름 / 거주지 / 출생연도</b>${esc(p.name)} / ${esc(a.residence)} / ${a.birth}년
 <b>회사명 또는 사업자명 / 직무 / 직위</b>${esc(a.company)} / ${esc(p.job)} / ${esc(a.position)}
 <b>키 / 몸무게 / 스타일</b>${a.height}cm / ${a.weight?a.weight+'kg':'미기재'} / ${esc(a.style)}
 <b>개인정보 수집·이용 / 제3자 제공 / 환불 및 일정 변경</b>${[a.privacy,a.sharing,a.refund].map(x=>x==='yes'?'동의':'미동의').join(' / ')}
 <b>접수 시각</b>${new Date(a.submitted).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})}</div></details>`
}
async function dashboard(eid=active?.id){
 let data
 try{data=await api('dashboard',{eid})}catch(err){if($('#login'))return;throw err}
 ;({active,people,list}=data)
 $('header').innerHTML=logo+'<div class="row"><a class="soft" href="/">신청 페이지</a><button onclick="api(\'logout\').then(login)">로그아웃</button></div>'
 const e=active
 const person=i=>{const p=people.find(x=>x.id===i);return i+'번 '+p.nick+' '+esc(p.name)+' · '+p.phone}
 const voting=e&&['vote','done'].includes(e.phase)
 main.className='admin'
 main.innerHTML=`${demo?'':adminTools()}${demo?`<div class="sandbox"><b>모의 테스트 · 실제 모집과 분리됨</b><p>가상 신청자를 추가하고 1차 승인과 입금 확인을 진행하세요. ‘참가자 체험’에서 카드 작성과 투표를 해볼 수 있어요.</p><div class="row wrap"><button class="primary" onclick="sample()">${e?'가상 신청자 채우기':'테스트 회차와 신청자 만들기'}</button><a href="/admin" class="soft">실제 관리로 복귀</a></div></div>`:'<div class="row wrap" style="margin-bottom:16px"><button class="primary" onclick="posterManager()">메인 포스터 관리</button><a class="pill" href="/admin/test">모의 테스트 열기</a></div>'}<div class="spread wrap" style="margin-bottom:20px"><h2 style="margin:0">회차 관리</h2><button class="soft" onclick="previewForm()">신청서 미리보기</button><button class="primary" onclick="editor()">+ 일정 등록</button></div>`+(!e?'<div class="card center">첫 일정을 등록하면 참가자 캘린더에 표시됩니다.</div>':`
 <section class="card"><div class="spread wrap"><select aria-label="회차 선택" onchange="dashboard(+this.value)">${list.map(x=>'<option value="'+x.id+'" '+(e.id===x.id?'selected':'')+'>'+when(x)+' · '+phases[x.phase]+'</option>').join('')}</select><button class="soft" onclick="editor(active)">일정 · 참가비 수정</button></div>
 <p class="note">${esc(e.venue||'상세 장소 미정')} · 남성 ${price(e,'m')} / 여성 ${price(e,'f')}</p>
 <h3 style="margin-top:18px">승인 완료 · 남성 ${e.nm}/${e.cap}명 &nbsp; 여성 ${e.nf}/${e.cap}명 &nbsp; 입금 대기 ${e.pm+e.pf}명 &nbsp; 검토 대기 ${people.filter(p=>p.state==='wait').length}명</h3>
 <div class="row wrap">${!voting?`<button class="soft" onclick="phaseTo('${e.phase==='open'?'closed':'open'}')">${e.phase==='open'?'모집 마감':'모집 재개'}</button>`:''}<button class="primary" onclick="phaseTo('${e.phase==='vote'?'done':'vote'}')">${e.phase==='vote'?'호감 선택 마감':e.phase==='done'?'호감 선택 재개':'호감 선택 시작'}</button><button class="soft" onclick="dashboard()">새로고침</button></div><p class="note">${voting?'선택 제출 '+people.filter(p=>p.voted).length+' / '+(e.nm+e.nf)+'명 · 승인 명단이 잠겼습니다.':'입금 대기자 처리를 마치고 남녀 동수로 최소 6:6에서 최대 10:10까지 승인하면 호감 선택을 시작할 수 있습니다.'}</p></section>
 ${voting?`<section class="card"><h2>상호 매칭 · ${data.matches.length}쌍</h2>${data.matches.map(([x,y])=>'<p>'+person(x)+' <span class="accent">♥</span> '+person(y)+'</p>').join('')||'아직 상호 선택한 참가자가 없습니다.'}</section>`:''}
 <section class="card"><h2>신청자 ${people.length}명</h2>${people.map(p=>`<div class="person"><div class="spread"><b>${p.id}번 · ${p.nick||''} ${esc(p.name)} · ${sex[p.sex]} · ${p.answers?p.answers.birth+'년생':'만 '+p.age+'세'}</b><b class="accent">${states[p.state]}</b></div><p>${esc(p.job)} · ${p.phone} · ${money(p.fee)} ${p.voted?'· 선택 완료':''}</p>${p.paid?'<p class="note">입금 확인 · '+new Date(p.paid).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+'</p>':''}${answerDetails(p)}<div class="row wrap">${voting?'':reviewButtons(p)}${demo?`<button class="soft" onclick="actions.lookup({code:'${p.code}'})">참가자 체험</button>`:''}${p.photoCount?`<button class="soft" onclick="viewPhotos(${p.id},${p.photoCount})">사진 보기 (${p.photoCount}장)</button>`:''}<button class="pill" onclick="copyCode('${p.code}')">신청 코드 복사</button></div></div>`).join('')||'아직 신청자가 없습니다.'}</section><button class="danger" onclick="removeEvent()">회차 및 개인정보 삭제</button>`)
}
async function review(id,state){
 const p=people.find(x=>x.id===id)
 if(state==='yes'&&!confirm(p.name+'님의 '+money(p.fee)+' 입금을 확인하셨나요? 승인 완료와 함께 닉네임을 배정합니다.'))return
 if(p.state==='yes'&&!confirm('입금 확인을 취소하면 닉네임과 작성한 프로필이 삭제됩니다. 계속할까요?'))return
 await api('review',{eid:active.id,id,state});await dashboard()}
async function phaseTo(phase){
 if(phase==='vote'&&active.pm+active.pf)return toast('입금 대기자를 먼저 처리해 주세요.')
 if(phase==='vote'&&(active.nm!==active.nf||active.nm<6))return toast('남녀 각 6명 이상, 같은 인원으로 승인해 주세요.')
 if(phase==='vote'&&!confirm('호감 선택을 열면 승인 명단이 잠깁니다. 진행할까요?'))return
 if(phase==='done'&&!confirm('호감 선택을 마감할까요?'))return
 await api('phase',{id:active.id,phase});await dashboard()
}
async function removeEvent(){if(confirm(when(active)+' 회차와 신청자, 첨부 사진, 매칭 정보를 모두 영구 삭제할까요?')){await api('delete',{id:active.id});await dashboard()}}
function editor(e={day:today,time:'19:00',area:'마곡',venue:'',cap:6,m:40000,f:25000}){
 show(`<h2>${e.id?'일정 · 참가비 수정':'새 일정 등록'}</h2><form id="save" oninput="pricePreview(this)"><input type="hidden" name="eventId" value="${e.id||''}"><div class="pair"><label>날짜<input name="day" type="date" required value="${e.day}"></label><label>시작 시간<input name="time" type="time" required value="${e.time}"></label></div><div class="pair"><label>지역<select name="area">${['강서','발산','마곡'].map(x=>'<option '+(e.area===x?'selected':'')+'>'+x+'</option>').join('')}</select></label><label>정원<select name="cap">${[6,7,8,9,10].map(i=>'<option value="'+i+'" '+(e.cap===i?'selected':'')+'>'+i+' : '+i+'</option>').join('')}</select></label></div><label>상세 장소<input name="venue" maxlength="100" value="${esc(e.venue)}"></label><div class="pair">${['m','f'].map(k=>`<label>${sex[k]} 정가 (원)<input type="number" name="${k}" required min="0" max="10000000" value="${e[k]}"></label>`).join('')}</div><div class="pair">${['m','f'].map(k=>discountInput(e,k)).join('')}</div><p class="accent" id="totals">적용가 · 남성 ${money(total(e,'m'))} / 여성 ${money(total(e,'f'))}</p><small>금액 할인은 정가에서 뺄 금액을 입력하세요. 할인 방식 변경 시 입력값이 0으로 초기화됩니다. 기존 신청 금액은 유지됩니다.</small><button type="submit" class="wide primary">${e.id?'수정 저장':'등록하고 모집 시작'}</button></form>`)
}
actions.save=async ({eventId,...d})=>{d.id=eventId;for(const k of ['id','cap','m','f','dm','df'])d[k]=+(d[k]||0);const r=await api('save',d);modal.close();await dashboard(r.id||d.id);toast(d.id?'일정을 수정했습니다.':'일정을 등록하고 모집을 시작했습니다.')}
window.citaForms={
 lookup,
 apply(list,id){events=list;chosen=list.find(e=>e.id===id);if(chosen)applyForm()},
}
if(admin)dashboard()
else{
 beginTracking()
 refreshCount()
 window.addEventListener('focus',refreshCount)
 mountPosters().catch(()=>{})
}
