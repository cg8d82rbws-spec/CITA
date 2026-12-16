import './globals.css'
import Script from 'next/script'
export const metadata={title:'CITA 씨타 | 사람이, 다시 이어지는 곳',description:'강서·발산·마곡에서 만나는 로테이션 소개팅.'}
export default function Layout({children}:{children:React.ReactNode}){
 return <html lang="ko"><body>
 <div className="tally" id="tally" hidden/>
 {children}
 <footer>CITA　·　강서 · 발산 · 마곡 로테이션 소개팅</footer>
 <dialog/>
 <Script src="/forms.js" strategy="afterInteractive"/>
 </body></html>
}
