// 【暫時】小驚喜：禮物盒掉下來，前兩次點都調皮地不讓你開，第三次才打開，彈出那個人專屬的小物件
import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import confetti from 'canvas-confetti'
import { C } from './paint.jsx'
import { roughen } from './roughen.js'

const LINES = ['還有一個小驚喜', '嘿嘿，還沒好啦～', '再按一次也不給開！', '好啦好啦，不賣關子了']

export default function Gift({ gift, onReplay, onNext }) {
  const [taps, setTaps] = useState(0)
  const [opened, setOpened] = useState(false)
  const svg = useRef()
  const box = useRef()
  const lid = useRef()
  const item = useRef()
  const busy = useRef(false)

  useLayoutEffect(() => {
    roughen(svg.current, { amp: 0.9 })
    gsap.set(lid.current, { transformOrigin: '50% 100%' })
    gsap.set(item.current, { opacity: 0 })
    gsap.from(box.current, { y: -420, rotation: -12, duration: 0.9, ease: 'bounce.out' })
  }, [])

  function tap() {
    if (busy.current || opened) return
    busy.current = true
    const n = taps + 1
    setTaps(n)
    if (n < 3) {
      // 調皮：盒子左右搖，蓋子想掀開又壓回去
      gsap.timeline({ onComplete: () => (busy.current = false) })
        .to(box.current, { rotation: n === 1 ? -9 : 9, duration: 0.09, yoyo: true, repeat: 5, ease: 'sine.inOut' })
        .to(box.current, { rotation: 0, duration: 0.15 }, '>')
        .to(lid.current, { y: -14, rotation: n === 1 ? -8 : 8, duration: 0.18, ease: 'power2.out' }, 0.1)
        .to(lid.current, { y: 0, rotation: 0, duration: 0.14, ease: 'power2.in' }, 0.5)
    } else {
      setOpened(true)
      gsap.timeline({ onComplete: () => (busy.current = false) })
        .to(lid.current, { y: -150, x: 50, rotation: 38, opacity: 0, duration: 0.5, ease: 'power2.out' })
        .set(item.current, { opacity: 1, scale: 0.2, y: 40 })
        .to(item.current, { scale: 1, y: -110, duration: 0.8, ease: 'back.out(1.8)' }, '-=0.25')
        .call(() => confetti({ particleCount: 90, spread: 80, origin: { y: 0.55 }, colors: [C.red, C.mustard, C.olive, C.cream, '#3f8a86'] }), null, '-=0.5')
    }
  }

  return (
    <div className="gf-wrap">
      <p className="gf-say" key={taps}>{LINES[taps]}</p>
      <div className="gf-stage">
        <div ref={item} className="gf-item">
          {gift?.dataUrl ? (
            <img src={gift.dataUrl} alt="" draggable="false" />
          ) : (
            <svg viewBox="-30 -30 60 60"><path d="M0 -26 L7 -8 L26 -7 L11 5 L16 24 L0 13 L-16 24 L-11 5 L-26 -7 L-7 -8Z" fill={C.mustard} stroke="#b07f22" strokeWidth="2" strokeLinejoin="round" /></svg>
          )}
        </div>
        <div ref={box} className={'gf-box' + (opened ? '' : ' gf-box-live')} onClick={tap}>
          <svg ref={svg} viewBox="0 0 200 190">
            <ellipse cx="100" cy="182" rx="74" ry="7" fill="#0b1430" opacity="0.35" data-smooth />
            <rect x="30" y="94" width="140" height="84" rx="3" fill="url(#plaid-red)" stroke={C.redDark} strokeWidth="2" />
            <rect x="91" y="94" width="18" height="84" fill={C.mustard} />
            <g ref={lid}>
              <rect x="22" y="70" width="156" height="30" rx="3" fill={C.red} stroke={C.redDark} strokeWidth="2" />
              <rect x="91" y="70" width="18" height="30" fill={C.mustard} />
              <path d="M100 70 Q70 36 56 52 Q50 66 100 70Z" fill={C.mustard} stroke="#b07f22" strokeWidth="1.6" />
              <path d="M100 70 Q130 36 144 52 Q150 66 100 70Z" fill={C.mustard} stroke="#b07f22" strokeWidth="1.6" />
              <circle cx="100" cy="68" r="7" fill="#d79a2c" />
            </g>
          </svg>
        </div>
      </div>
      {!opened && <p className="ub-hint">點一下盒子</p>}
      {opened && (
        <div className="gf-after">
          <p className="gf-got">給你的小禮物</p>
          <button type="button" className="gf-btn" onClick={onNext}>收下</button>
          <button type="button" className="ub-replay" onClick={onReplay}>↻ 再看一次開場</button>
        </div>
      )}
    </div>
  )
}
