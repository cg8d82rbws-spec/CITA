'use client'
import {useState,useEffect} from 'react'
import Guide from './Guide'

type EventRow={
 id:number;day:string;time:string;area:string;cap:number
 m:number;f:number;dm:number;df:number;um:string;uf:string
 nm:number;pm:number;nf:number;pf:number
}
declare global{
 interface Window{citaForms?:{lookup:()=>void;apply:(events:EventRow[],id:number)=>void}}
}
const money=(n:number)=>n.toLocaleString('ko-KR')+'원'
const full=(e:EventRow,k:'m'|'f')=>e[`n${k}`]+e[`p${k}`]>=e.cap
function Price({event:e,k}:{event?:EventRow;k:'m'|'f'}){
 const fee=e?.[k]??(k==='m'?40000:25000)
 const discount=e?.[`d${k}`]??0,won=e?.[`u${k}`]==='won'
 return <div className="spread fee"><span>{k==='m'?'남성':'여성'} 참가비</span><b>
 {discount>0?<><del className="muted">{money(fee)}</del> <span className="accent">{won?money(discount):discount+'%'} 할인</span> {money(won?fee-discount:Math.round(fee*(100-discount)/100))}</>:money(fee)}
 </b></div>
}
function Calendar(){
 const [list,setList]=useState<EventRow[]>([])
 const [date,setDate]=useState(''),[id,setId]=useState(0)
 const [month,setMonth]=useState(''),[error,setError]=useState('')
 const today=new Date(Date.now()+32400000).toISOString().slice(0,10)
 useEffect(()=>{
  const controller=new AbortController()
  let first=true,busy=false
  async function reload(){
   if(busy||document.hidden)return
   busy=true
   try{
    const r=await fetch('/api',{method:'POST',body:JSON.stringify({action:'list'}),headers:{'Content-Type':'application/json'},signal:controller.signal})
    const rows:EventRow[]=await r.json()
    if(!r.ok||!Array.isArray(rows))throw Error()
    setError('');setList(rows)
    if(first){
     const day=rows[0]?.day||''
     setMonth((day||today).slice(0,7));setDate(day);setId(rows[0]?.id||0);first=false
    }
   }catch{if(!controller.signal.aborted)setError('일정을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.')}
   finally{busy=false}
  }
  reload()
  const timer=setInterval(reload,60000)
  document.addEventListener('visibilitychange',reload)
  return ()=>{clearInterval(timer);controller.abort();document.removeEventListener('visibilitychange',reload)}
 },[today])
 const [y,m]=(month||today.slice(0,7)).split('-').map(Number)
 function move(step:number){
  setMonth(new Date(Date.UTC(y,m-1+step,1)).toISOString().slice(0,7));setDate('');setId(0)
 }
 const slots=list.filter(e=>e.day===date)
 const selected=slots.find(e=>e.id===id)||slots[0]
 const sold=selected&&full(selected,'m')&&full(selected,'f')
 return <div className="layout" id="schedule">
 <section className="card"><div className="spread"><h2 className="label m-0">일정 선택</h2><span className="muted"><i className="dot"/> 신청 가능</span></div>
 <div id="calendar"><div className="calhead"><button aria-label="이전 달" onClick={()=>move(-1)}>‹</button>{y}년 {m}월<button aria-label="다음 달" onClick={()=>move(1)}>›</button></div>
 <div className="calendar">
 {[...'일월화수목금토'].map(d=><small key={d}>{d}</small>)}
 {Array.from({length:new Date(y,m-1,1).getDay()},(_,i)=><span key={i}/>)}
 {Array.from({length:new Date(y,m,0).getDate()},(_,i)=>{
  const day=(month||today.slice(0,7))+'-'+String(i+1).padStart(2,'0')
  const available=list.some(e=>e.day===day&&(!full(e,'m')||!full(e,'f')))
  return <button key={day} aria-label={day+(available?' 신청 가능':'')} aria-pressed={day===date}
   className={[day===date?'selected':'',day===today?'today':'',available?'available':''].join(' ')}
   onClick={()=>{setDate(day);setId(0);if(innerWidth<=880)document.getElementById('info')?.scrollIntoView({block:'nearest'})}}>{i+1}</button>
 })}
 </div></div></section>
 <section className="card" id="info">
 <h2 className="label">♡ 소개팅 신청</h2>
 {error&&<p role="alert" className="accent">{error}</p>}
 {slots.length?slots.map(e=><button key={e.id} className={'slot '+(selected.id===e.id?'active':'')} onClick={()=>setId(e.id)}>
 <b>{e.day} · {e.time} · {e.area}</b><br/><small>{e.cap} : {e.cap}　·　남성 {full(e,'m')?'마감':'모집 중'}　여성 {full(e,'f')?'마감':'모집 중'}</small>
 </button>):<div className="details"><h3>{date||'원하는 날짜를 선택해 주세요'}</h3><p className="muted">{!month?'일정을 불러오고 있어요.':date?'이날은 모집 중인 일정이 없어요.':list.length?'달력에 표시된 날짜를 눌러 주세요.':'새로운 일정을 준비 중이에요.'}</p></div>}
 <div className="spread fee"><span>모집 인원</span><b>최소 6:6 ~ 최대 10:10</b></div><hr/>
 <Price event={selected} k="m"/><Price event={selected} k="f"/>
 <button disabled={!selected||sold||!!error} className="primary wide" onClick={()=>window.citaForms?.apply(list,selected.id)}>{sold?'모집 마감':'신청서 작성하기'}</button>
 <p className="note center">1차 승인 후 입금이 확인되면 참가가 확정돼요.</p>
 </section></div>
}
export default function Home(){
 return <><header><a className="brand" href="/"><img className="w-24 sm:w-32" src="/logo.svg" alt="CITA"/></a>
 <nav><a href="#schedule">일정 및 신청</a><a href="#guide">진행 안내</a><a href="#faq">자주 묻는 질문</a></nav>
 <button className="pill" onClick={()=>window.citaForms?.lookup()}>내 신청 확인</button></header>
 <main><div id="slides" role="region" aria-label="씨타 소개와 포스터"><section className="hero"><div>
 <div className="eyebrow">ROTATION DATING</div><h1>사람이, 다시 이어지는 곳</h1>
 <p>스페인어로 <em lang="es">cita</em>는 ‘만남의 약속’, ‘데이트’를 뜻해요. <br/>오늘의 첫인사가 “우리 또 만나요”라는 약속이 되길.</p>
 <div className="location flex items-center gap-2">강서　·　발산　·　마곡</div></div></section></div>
 <div id="posterNav"/><Calendar/><Guide/></main></>
}
