import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {env} from './local.mjs'
import worker from './lib/service.js'
const url='https://example.com'
const html='<script>'+(await import('node:fs')).readFileSync('public/forms.js','utf8').split('window.citaForms=')[0]+'if(admin)dashboard();else home()</script>'
const post=(data,cookie='')=>worker.fetch(new Request(url+'/api',{method:'POST',headers:{'content-type':'application/json',cookie},body:JSON.stringify(data)}),env)
const cookie=(await post({action:'login',password:env.ADMIN_SECRET})).headers.get('set-cookie').split(';')[0]
let submit
const modal={showModal(){this.open=true},close(){this.open=false}},main={}
const context={
 document:{querySelector:s=>s==='dialog'?modal:s==='main'?main:{},addEventListener:(k,fn)=>{if(k==='submit')submit=fn}},
 location:{pathname:'/'},window:{},FormData:class{constructor(form){return Object.entries(form.values)}},
 fetch:(_,options)=>post(JSON.parse(options.body),cookie)
}
runInNewContext(html.split('<script>')[1].split('</script>')[0].replace('if(admin)dashboard();else home()',''),context)
runInNewContext('toast=()=>{};editor()',context)
async function save(values){
 const key=modal.innerHTML.match(/<form id="([^"]+)"/)[1]
 const button={}
 // Browser form named properties take precedence over the element ID.
 const target={values,id:'id' in values?{value:values.id}:key,getAttribute:k=>k==='id'?key:null,querySelector:()=>button}
 await submit({target,preventDefault(){}})
 assert.equal(button.disabled,false)
 assert.equal(modal.open,false)
}
const values={day:'2099-12-15',time:'19:00',area:'강서',venue:'test',cap:'6',m:'40000',f:'25000'}
const field=modal.innerHTML.match(/type="hidden" name="(\w+)"/)[1]
await save({...values,[field]:''})
assert.match(main.innerHTML,/모집 중/)
const list=async()=> (await post({action:'list'})).json()
const [event]=await list()
assert.equal(event.day,values.day)
runInNewContext('editor(active)',context)
await save({...values,[field]:String(event.id),m:'35000'})
const updated=await list()
assert.equal(updated.length,1)
assert.equal(updated[0].m,35000)
console.log('Form submit, calendar and edit passed')
runInNewContext('previewForm()',context)
assert.equal(modal.innerHTML.match(/<legend>/g).length,13)
assert.equal(modal.innerHTML.match(/type="file" required/g).length,3)
assert.equal(modal.innerHTML.match(/name="drink"/g).length,5)
assert.equal(modal.innerHTML.match(/name="privacy"/g).length,2)
assert.equal(modal.innerHTML.match(/name="sharing"/g).length,2)
assert.match(modal.innerHTML,/미리보기 · 제출 불가/)
const {readFileSync}=await import('node:fs')
const photo=Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAAEAAQDAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACP/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAVAQEBAAAAAAAAAAAAAAAAAAAEB//EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AHAEqb//2Q==','base64').toString('base64')
context.form={querySelector:()=>({}),querySelectorAll:()=>[{photo},{photo},{photo}]}
context.values={session:event.id,sex:'f',name:'example',job:'test',phone:'010-1234-1234',visit:'신규',drink:'녹차(ice)',residence:'강서',birth:'1990',company:'test',position:'test',height:'160',weight:'',style:'test',privacy:'yes',sharing:'yes',refund:'yes'}
await runInNewContext('events=[active];chosen=active;applyForm();actions.apply(values,form)',context)
assert.match(modal.innerHTML,/접수됐어요/)
await runInNewContext('dashboard()',context)
assert.match(main.innerHTML,/녹차\(ice\)/)
assert.match(main.innerHTML,/사진 보기 \(3장\)/)
console.log('13 fields, preview, submission and dashboard passed')
const ctx={...context,location:{pathname:'/admin/test'},confirm:()=>true}
const run=code=>runInNewContext(code,ctx)
run(html.split('<script>')[1].split('</script>')[0].replace('if(admin)dashboard();else home()',''))
await run('sample()')
assert.match(main.innerHTML,/가상 남1/)
await run("review(1,'pay')")
assert.match(main.innerHTML,/입금 확인 · 승인 완료/)
await run("review(1,'yes')")
await run('actions.lookup(people[0])')
assert.match(modal.innerHTML,/영철/)
run('profileForm()')
assert.match(modal.innerHTML,/영철/)
assert.equal(modal.innerHTML.match(/class="group"/g).length,9)
assert.equal((await list()).length,1)
console.log('Admin test screen and participant card form passed')
const banner={}
const counterContext={...context,document:{...context.document,querySelector:()=>banner}}
await runInNewContext(html.split('<script>')[1].split('</script>')[0].replace('if(admin)dashboard();else home()','refreshCount()'),counterContext)
assert.equal(banner.hidden,false)
assert.match(banner.innerHTML,/누적 신청 <strong>18명<\/strong>$/)
assert(!html.includes('시작값'))
console.log('Public banner shows only the total')
const emptyBanner={hidden:true}
const emptyContext={...context,document:{...context.document,querySelector:()=>emptyBanner},fetch:async()=>Response.json({total:0})}
const renderCount=html.split('<script>')[1].split('</script>')[0].replace('if(admin)dashboard();else home()','refreshCount()')
await runInNewContext(renderCount,emptyContext)
assert.equal(emptyBanner.hidden,false)
assert.match(emptyBanner.innerHTML,/누적 신청 <strong>0명/)
const offlineBanner={hidden:true}
await runInNewContext(renderCount,{...context,document:{...context.document,querySelector:()=>offlineBanner},fetch:async()=>{throw Error('offline')}})
assert.equal(offlineBanner.hidden,false)
assert.match(offlineBanner.innerHTML,/일정 확인하기/)
console.log('Zero count and offline banner passed')
const galleryCtx={...context,matchMedia:()=>({matches:true}),document:{...context.document,createElement:()=>({setAttribute(){}}),querySelector:s=>s==='#slides'?slides:s==='#posterNav'?nav:modal},fetch:async()=>Response.json([{id:'x',title:'마곡'},{id:'y',title:'발산'}])}
const nav={children:[{},{},{}]}
const slides={pages:[],clientWidth:360,scrollLeft:0,append(p){this.pages.push(p)},addEventListener(k,f){this.update=f},scrollTo({left}){this.scrollLeft=left;this.update()}}
await runInNewContext(renderCount.replace(/refreshCount\(\)\s*$/,'mountPosters()'),galleryCtx)
assert.equal(slides.pages.length,2)
assert.match(nav.children[1].textContent,/1 \/ 3/)
nav.children[2].onclick()
assert.match(nav.children[1].textContent,/2 \/ 3/)
slides.pages[0].onclick()
assert.match(modal.innerHTML,/largePoster/)
nav.children[0].onclick()
nav.children[0].onclick()
assert.match(nav.children[1].textContent,/3 \/ 3/)
console.log('Poster navigation and enlargement passed')
runInNewContext("editor({...active,um:'won',dm:5000})",context)
assert.match(modal.innerHTML,/value="won" selected/)
assert.match(modal.innerHTML,/남성 30,000원/)
assert.match(runInNewContext("price({m:40000,um:'won',dm:5000},'m',true)",context),/5,000원 할인 · 35,000원/)
assert.match(runInNewContext("price({f:25000,df:20},'f',true)",context),/20% 할인 · 20,000원/)
console.log('Discount labels and edit preview passed')
context.TextEncoder=TextEncoder
context.Blob=Blob
context.entries=[await (await post({action:'archive',eid:event.id},cookie)).json()]
context.entries[0].records[0].name='=2+2'
const xlsx=runInNewContext('excelBook(toSheets(entries))',context)
const {writeFileSync}=await import('node:fs')
writeFileSync('/tmp/cita-test.xlsx',Buffer.from(await xlsx.arrayBuffer()))
assert.match(runInNewContext('adminTools()',context),/개인정보 파기/)
context.analytics=await (await post({action:'stats'},cookie)).json()
assert.match(runInNewContext('statsHTML(analytics)',context),/인스타그램/)
console.log('Business tools and workbook generation passed')
let download
const statusNode={replaceChildren(link){this.link=link}}
context.document.createElement=()=>({click(){}})
context.document.querySelector=()=>statusNode
context.URL={createObjectURL(blob){download=blob;return 'blob:test'}}
context.modal=modal
modal.open=true
modal.addEventListener=()=>{}
await runInNewContext("actions.exportData({scope:'all',format:'zip',photos:true},{isConnected:true})",context)
assert(download,statusNode.textContent)
writeFileSync('/tmp/cita-test.zip',Buffer.from(await download.arrayBuffer()))
console.log('Full ZIP backup including sample images passed')
const storage=()=>{const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}}
const transmissions=[]
const publicPage={...context,URL,URLSearchParams,localStorage:storage(),sessionStorage:storage(),crypto,navigator:{userAgent:'Mobile Safari'},location:{pathname:'/',search:'?utm_source=instagram'},document:{...context.document,querySelector:()=>({}),referrer:''},fetch:async(_,init)=>{transmissions.push(JSON.parse(init.body));return Response.json({})}}
runInNewContext(html.split('<script>')[1].split('</script>')[0].replace('if(admin)dashboard();else home()',""),publicPage)
runInNewContext("recordVisit('start');recordVisit('open');localStorage.setItem('cita:off','1');recordVisit('pulse')",publicPage)
assert.equal(transmissions.length,2)
assert.equal(transmissions[0].source,'instagram')
assert.equal(transmissions[0].device,'mobile')
assert.equal(transmissions[0].sid,transmissions[1].sid)
console.log('Instagram attribution and local opt-out passed')
