// 【暫時】小驚喜：禮物盒掉下來。第 1 下：盒子閃開（抓不到）；第 2 下：拆緞帶時打結；第 3 下：解開、打開，彈出那個人專屬的小物件
import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import confetti from 'canvas-confetti'
import { C } from './paint.jsx'
import { roughen } from './roughen.js'

const LINES = ['還有一個小驚喜', '嘿！抓不到我～', '欸？緞帶打結了…', '好啦好啦，不賣關子了']

export default function Gift({ gift, onReplay, onNext, onOpened }) {
  const [taps, setTaps] = useState(0)
  const [opened, setOpened] = useState(false)
  const svg = useRef()
  const box = useRef()
  const lid = useRef()
  const item = useRef()
  const bow = useRef()
  const knot = useRef()
  const strips = useRef()
  const bandA = useRef()
  const bandB = useRef()
  const busy = useRef(false)

  useLayoutEffect(() => {
    roughen(svg.current, { amp: 0.9 })
    gsap.set(lid.current, { transformOrigin: '50% 100%' })
    gsap.set([bow.current, knot.current], { svgOrigin: '100 68' })
    gsap.set(knot.current, { opacity: 0, scale: 0.3 })
    gsap.set(strips.current.querySelectorAll('path'), { strokeDashoffset: 1 })
    gsap.set(item.current, { opacity: 0 })
    gsap.from(box.current, { y: -420, rotation: -12, duration: 0.9, ease: 'bounce.out' })
  }, [])

  function tap() {
    if (busy.current || opened) return
    busy.current = true
    const n = taps + 1
    setTaps(n)
    const done = () => (busy.current = false)
    if (n === 1) {
      // 第 1 下：盒子一個大跳，閃到螢幕邊邊（一半跳出畫面），等一下再跳回來
      const far = Math.min(window.innerWidth * 0.46, 200)
      gsap.timeline({ onComplete: done })
        .to(box.current, { x: far, duration: 0.45, ease: 'power2.out' })
        .to(box.current, { y: -150, rotation: 24, duration: 0.22, ease: 'power2.out' }, 0)
        .to(box.current, { y: 0, rotation: 0, duration: 0.3, ease: 'bounce.out' }, 0.22)
        .to({}, { duration: 0.6 })
        .to(box.current, { x: 0, duration: 0.5, ease: 'power1.inOut' })
        .to(box.current, { y: -110, rotation: -14, duration: 0.25, ease: 'power2.out' }, '<')
        .to(box.current, { y: 0, rotation: 0, duration: 0.3, ease: 'bounce.out' }, '<0.25')
    } else if (n === 2) {
      // 第 2 下：用力拉緞帶，越拉越緊，最後縮成一團死結
      gsap.timeline({ onComplete: done })
        .to(bow.current, { rotation: -16, duration: 0.12, yoyo: true, repeat: 5, ease: 'sine.inOut' })
        .to(box.current, { rotation: 3, duration: 0.07, yoyo: true, repeat: 5 }, 0)
        .to(bow.current, { scaleX: 0.55, scaleY: 1.2, duration: 0.2, ease: 'power2.in' })
        .set(bow.current, { opacity: 0 })
        .to(knot.current, { opacity: 1, scale: 1, duration: 0.5, ease: 'elastic.out(1.2, 0.4)' })
        .to(knot.current, { rotation: 6, duration: 0.08, yoyo: true, repeat: 3 })
    } else {
      // 第 3 下：結鬆開、緞帶兩端攤開滑下去、緞帶從盒子上脫落，蓋子才彈開，小物件跳出來
      setOpened(true)
      onOpened?.()
      gsap.timeline({ onComplete: done })
        .to(knot.current, { scale: 1.25, rotation: -14, duration: 0.18, ease: 'power1.out' })
        .to(knot.current, { scale: 0.2, opacity: 0, duration: 0.25, ease: 'power2.in' })
        .set(strips.current, { opacity: 1 })
        .to(strips.current.querySelectorAll('path'), { strokeDashoffset: 0, duration: 0.5, ease: 'power1.out', stagger: 0.06 }, '-=0.1')
        .to([bandA.current, bandB.current], { opacity: 0, duration: 0.3 }, '-=0.25')
        .to(strips.current, { y: 100, rotation: 6, opacity: 0, duration: 0.8, ease: 'power2.in', svgOrigin: '100 70' }, '+=0.1')
        .to(lid.current, { y: -150, x: 50, rotation: 38, opacity: 0, duration: 0.5, ease: 'power2.out' }, '-=0.35')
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
            <rect ref={bandA} x="91" y="94" width="18" height="84" fill={C.mustard} />
            <g ref={lid}>
              <rect x="22" y="70" width="156" height="30" rx="3" fill={C.red} stroke={C.redDark} strokeWidth="2" />
              <rect ref={bandB} x="91" y="70" width="18" height="30" fill={C.mustard} />
              <g ref={bow}>
                <path d="M100 70 Q70 36 56 52 Q50 66 100 70Z" fill={C.mustard} stroke="#b07f22" strokeWidth="1.6" />
                <path d="M100 70 Q130 36 144 52 Q150 66 100 70Z" fill={C.mustard} stroke="#b07f22" strokeWidth="1.6" />
                <path d="M96 72 L84 96 L96 92Z M104 72 L116 96 L104 92Z" fill="#d79a2c" stroke="#b07f22" strokeWidth="1.2" />
                <circle cx="100" cy="68" r="7" fill="#d79a2c" />
              </g>
              <g ref={knot} data-smooth>
                {/* 打死結的緞帶：幾個亂翹的小圈、交叉的兩條尾巴、中間一顆勒緊的結 */}
                <path d="M100 66 Q80 38 68 52 Q64 66 92 68Z" fill={C.mustard} stroke="#b07f22" strokeWidth="1.8" />
                <path d="M100 66 Q124 34 136 50 Q140 64 110 68Z" fill={C.mustard} stroke="#b07f22" strokeWidth="1.8" transform="rotate(-18 100 66)" />
                <path d="M96 72 Q70 86 82 104 Q92 108 96 94" fill="none" stroke={C.mustard} strokeWidth="7" strokeLinecap="round" />
                <path d="M104 72 Q132 84 122 104 Q112 108 106 92" fill="none" stroke={C.mustard} strokeWidth="7" strokeLinecap="round" />
                <path d="M92 76 Q104 90 114 100" fill="none" stroke="#b07f22" strokeWidth="2" />
                <ellipse cx="100" cy="69" rx="14" ry="10" fill="#d79a2c" stroke="#b07f22" strokeWidth="2" />
                <path d="M90 63 L110 75 M91 74 L109 63 M100 59 L100 79" stroke="#b07f22" strokeWidth="2" strokeLinecap="round" />
              </g>
            </g>
            <g ref={strips} opacity="0" fill="none" stroke={C.mustard} strokeWidth="9" strokeLinecap="round" data-smooth>
              <path pathLength="1" strokeDasharray="1" d="M100 74 C60 70 28 96 30 134 S40 176 22 184" />
              <path pathLength="1" strokeDasharray="1" d="M100 74 C140 70 172 96 170 134 S160 176 178 184" />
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
