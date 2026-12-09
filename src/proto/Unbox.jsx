// 【暫時】互動拆信（試做）：點封蠟 → 信封蓋打開 → 用手指把信往上拉出來 → 信攤開
// 畫風和開場一樣（共用 paint.jsx 的配色、手繪濾鏡、格紋、紙紋）。
// 之後正式版：最後攤開的「信」換成朋友那封的內容（Canva 卡片圖）。
import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { C, SnowLayer } from './paint.jsx'

// 信封座標（viewBox 0 0 300 420）
const ENV = { x: 20, y: 230, w: 260, h: 170 }
const FLAP_TIP = 335 // 封口三角形的尖端
const PULL_DONE = 110 // 往上拉超過這麼多就算拿出來
const PULL_MAX = 250

export default function Unbox({ onReplay }) {
  const [step, setStep] = useState('seal') // seal → pull → card
  const svgRef = useRef()
  const flapFront = useRef()
  const flapBack = useRef()
  const sealL = useRef()
  const sealR = useRef()
  const letter = useRef()
  const envelope = useRef()
  const cardRef = useRef()
  const drag = useRef(null)
  const pulled = useRef(0)

  useEffect(() => {
    gsap.set(flapFront.current, { transformOrigin: '50% 0%' })
    gsap.set(flapBack.current, { transformOrigin: '50% 100%', scaleY: 0 })
    gsap.from(envelope.current, { y: 40, opacity: 0, duration: 0.9, ease: 'power2.out' })
  }, [])

  function openSeal() {
    if (step !== 'seal') return
    setStep('opening')
    gsap.timeline({ onComplete: () => setStep('pull') })
      .to(sealL.current, { x: -14, y: 30, rotation: -40, opacity: 0, duration: 0.6, ease: 'power2.in', transformOrigin: '50% 50%' })
      .to(sealR.current, { x: 14, y: 30, rotation: 40, opacity: 0, duration: 0.6, ease: 'power2.in', transformOrigin: '50% 50%' }, '<')
      .to('.ub-seal-mark', { opacity: 0, duration: 0.2 }, '<')
      // 封口往上翻：前面那片縮到 0，換後面那片（朝上的）長出來
      .to(flapFront.current, { scaleY: 0, duration: 0.35, ease: 'power1.in' }, '-=0.35')
      .to(flapBack.current, { scaleY: 1, duration: 0.45, ease: 'back.out(1.6)' })
      // 信先自己探出頭一點，提示可以拉
      .to(letter.current, { y: -24, duration: 0.5, ease: 'power2.out' })
    pulled.current = 24
  }

  // 把螢幕上的位移換成 svg 座標
  const toUnits = (px) => (px * 300) / svgRef.current.getBoundingClientRect().width

  function onDown(e) {
    if (step !== 'pull') return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { y0: e.clientY, start: pulled.current, moved: false }
  }
  function onMove(e) {
    const d = drag.current
    if (!d) return
    const dy = toUnits(d.y0 - e.clientY)
    if (Math.abs(dy) > 4) d.moved = true
    pulled.current = Math.max(0, Math.min(PULL_MAX, d.start + dy))
    gsap.set(letter.current, { y: -pulled.current })
  }
  function onUp() {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (pulled.current > PULL_DONE || !d.moved) takeOut()
    else gsap.to(letter.current, { y: -24, duration: 0.5, ease: 'elastic.out(1, 0.5)', onComplete: () => (pulled.current = 24) })
  }

  function takeOut() {
    setStep('out')
    gsap.timeline({ onComplete: () => setStep('card') })
      .to(letter.current, { y: -PULL_MAX - 30, duration: 0.5, ease: 'power2.out' })
      .to(envelope.current, { y: 160, opacity: 0, duration: 0.6, ease: 'power2.in' })
  }

  useEffect(() => {
    if (step === 'card') gsap.from(cardRef.current, { y: -120, scale: 0.55, opacity: 0, duration: 0.8, ease: 'power3.out' })
  }, [step])

  const hint = { seal: '點一下封蠟', pull: '把信往上拉出來' }[step]

  return (
    <div className="ub-root">
      <SnowLayer n={36} size={4} speed={10} seed={5} />
      {step !== 'card' && (
        <svg
          ref={svgRef}
          className={'ub-svg' + (step === 'pull' ? ' ub-grab' : '')}
          viewBox="0 0 300 420"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <defs>
            <clipPath id="ub-in-envelope">
              <rect x="-50" y="-600" width="400" height={600 + ENV.y + ENV.h - 4} />
            </clipPath>
          </defs>
          <g ref={envelope} filter="url(#gouache)">
            {/* 信封背面＋打開後朝上的封口 */}
            <rect x={ENV.x} y={ENV.y} width={ENV.w} height={ENV.h} rx="6" fill="#e3d3b4" />
            <g ref={flapBack}>
              <path d={`M${ENV.x} ${ENV.y} L150 ${ENV.y - (FLAP_TIP - ENV.y)} L${ENV.x + ENV.w} ${ENV.y}Z`} fill="url(#plaid-green)" />
              <path d={`M${ENV.x + 12} ${ENV.y} L150 ${ENV.y - (FLAP_TIP - ENV.y) + 14} L${ENV.x + ENV.w - 12} ${ENV.y}Z`} fill="#eadcbf" />
            </g>
            {/* 信（整個信封範圍都可以按住往上拉，手機上比較好拉） */}
            <g clipPath="url(#ub-in-envelope)">
              <g ref={letter}>
                <rect x="40" y={ENV.y + 14} width="220" height="230" rx="3" fill={C.cream} stroke={C.creamShade} />
                <rect x="40" y={ENV.y + 14} width="220" height="10" fill="url(#plaid-red)" />
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <path key={i} d={`M62 ${ENV.y + 62 + i * 24} H238`} stroke={C.snowShade} strokeWidth="1.2" opacity="0.7" />
                ))}
                <text x="62" y={ENV.y + 52} fill={C.ink} fontSize="17" fontFamily="'LXGW WenKai TC', serif">給你的信</text>
                {/* 冬青 */}
                <g transform={`translate(228 ${ENV.y + 46})`}>
                  <path d="M0 0 Q-10 -6 -14 2 Q-6 2 0 0Z M0 0 Q10 -6 14 2 Q6 2 0 0Z" fill={C.olive} />
                  <circle cx="-2" cy="2" r="2.6" fill={C.red} />
                  <circle cx="2.5" cy="3" r="2.6" fill={C.red} />
                </g>
              </g>
            </g>
            {/* 信封正面口袋 */}
            <path d={`M${ENV.x} ${ENV.y + 4} L150 ${ENV.y + 98} L${ENV.x + ENV.w} ${ENV.y + 4} L${ENV.x + ENV.w} ${ENV.y + ENV.h - 6} Q${ENV.x + ENV.w} ${ENV.y + ENV.h} ${ENV.x + ENV.w - 6} ${ENV.y + ENV.h} L${ENV.x + 6} ${ENV.y + ENV.h} Q${ENV.x} ${ENV.y + ENV.h} ${ENV.x} ${ENV.y + ENV.h - 6}Z`} fill={C.cream} />
            <path d={`M${ENV.x + 4} ${ENV.y + ENV.h - 4} L150 ${ENV.y + 92} L${ENV.x + ENV.w - 4} ${ENV.y + ENV.h - 4}`} fill="none" stroke={C.creamShade} strokeWidth="1.6" />
            <rect x={ENV.x + 3} y={ENV.y + 3} width={ENV.w - 6} height={ENV.h - 6} rx="5" fill="none" stroke="url(#plaid-green)" strokeWidth="6" />
            {/* 郵票 */}
            <g transform={`translate(${ENV.x + ENV.w - 52} ${ENV.y + ENV.h - 58})`}>
              <rect width="36" height="44" fill={C.cream} stroke={C.red} strokeWidth="1.4" strokeDasharray="2 2" />
              <rect x="4" y="4" width="28" height="36" fill={C.night1} />
              <path d="M18 12 L9 30 H27Z" fill={C.olive} />
              <path d="M18 10 l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.2-2.4 1.2.5-2.6-1.9-1.8 2.6-.4z" fill={C.mustard} />
            </g>
            {/* 封口（蓋著的時候） */}
            <path ref={flapFront} d={`M${ENV.x} ${ENV.y} L150 ${FLAP_TIP} L${ENV.x + ENV.w} ${ENV.y} Q${ENV.x + ENV.w} ${ENV.y - 2} ${ENV.x + ENV.w - 6} ${ENV.y - 2} L${ENV.x + 6} ${ENV.y - 2} Q${ENV.x} ${ENV.y - 2} ${ENV.x} ${ENV.y}Z`} fill="#efe3cb" stroke={C.creamShade} strokeWidth="1.4" />
            {/* 封蠟（點它）：分左右兩半，打開時裂開掉下去 */}
            <g className={step === 'seal' ? 'ub-seal' : ''} onClick={openSeal} style={{ cursor: step === 'seal' ? 'pointer' : 'default' }}>
              <circle cx="150" cy={FLAP_TIP - 4} r="34" fill="transparent" />
              <g ref={sealL}>
                <path d={`M150 ${FLAP_TIP - 24} A20 20 0 0 0 150 ${FLAP_TIP + 16} L146 ${FLAP_TIP + 4} L152 ${FLAP_TIP - 4} L147 ${FLAP_TIP - 14}Z`} fill={C.red} />
              </g>
              <g ref={sealR}>
                <path d={`M150 ${FLAP_TIP - 24} A20 20 0 0 1 150 ${FLAP_TIP + 16} L146 ${FLAP_TIP + 4} L152 ${FLAP_TIP - 4} L147 ${FLAP_TIP - 14}Z`} fill={C.red} />
              </g>
              <circle cx="150" cy={FLAP_TIP - 4} r="12" fill="none" stroke={C.redDark} strokeWidth="1.6" className="ub-seal-mark" />
              <path d={`M150 ${FLAP_TIP - 12} l2.4 4.8 5.3.8-3.8 3.7.9 5.3-4.8-2.5-4.8 2.5.9-5.3-3.8-3.7 5.3-.8z`} fill={C.redDark} className="ub-seal-mark" />
            </g>
          </g>
        </svg>
      )}
      {hint && <p className="ub-hint">{hint}</p>}
      {step === 'card' && (
        <div className="ub-card-wrap">
          <article ref={cardRef} className="ub-card">
            <div className="ub-card-top" />
            <h2>親愛的 小安：</h2>
            <p>這裡之後會放你在 Canva 做好的卡片。</p>
            <p>現在先用這張示意：信紙的顏色、格紋和顆粒，跟前面的雪夜是同一套畫風。</p>
            <p className="ub-sign">— 2026 年末</p>
          </article>
          <button type="button" className="ub-replay" onClick={onReplay}>↻ 再看一次開場</button>
        </div>
      )}
      <div className="pb-paper" />
    </div>
  )
}
