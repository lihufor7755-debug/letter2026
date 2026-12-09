import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin'

gsap.registerPlugin(DrawSVGPlugin, MorphSVGPlugin)

// 開場動畫：絲帶解開 → 封蓋翻開 → 卡片抽出 → 攤開
// 信封畫在 300×200 的座標裡；絲帶從中心往外畫，解開時往外抽走。
const LOOP_L = 'M150,100 C122,66 92,74 96,100 C92,126 122,134 150,100 Z'
const LOOP_R = 'M150,100 C178,66 208,74 204,100 C208,126 178,134 150,100 Z'
const FLAT_L = 'M150,100 C146,99 142,99 140,100 C142,101 146,101 150,100 Z'
const FLAT_R = 'M150,100 C154,99 158,99 160,100 C158,101 154,101 150,100 Z'

export default function Opening({ name, onDone }) {
  const root = useRef(null)
  const tl = useRef(null)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(root)
      const t = gsap.timeline({ onComplete: onDone })
      tl.current = t

      t.from(q('.env'), { y: 30, scale: 0.92, opacity: 0, duration: 0.7, ease: 'power2.out' })
        .to({}, { duration: 0.4 })
        // 1. 蝴蝶結鬆開
        .to(q('.tail'), { rotation: (i) => (i ? 18 : -18), svgOrigin: '150 100', duration: 0.25, yoyo: true, repeat: 1, ease: 'sine.inOut' })
        .to(q('.loop-l'), { morphSVG: FLAT_L, duration: 0.55, ease: 'power2.in' }, '<0.3')
        .to(q('.loop-r'), { morphSVG: FLAT_R, duration: 0.55, ease: 'power2.in' }, '<')
        .to(q('.tail'), { y: 50, opacity: 0, rotation: (i) => (i ? 40 : -40), svgOrigin: '150 100', duration: 0.5, ease: 'power1.in' }, '<0.25')
        .to(q('.knot, .loop'), { scale: 0, opacity: 0, svgOrigin: '150 100', duration: 0.25 }, '>-0.15')
        // 2. 絲帶往外抽走
        .to(q('.strap'), { drawSVG: '100% 100%', duration: 0.6, ease: 'power2.in', stagger: 0.05 }, '>-0.05')
        // 3. 封蓋翻開（翻過一半後退到卡片後面）
        .to(q('.flap'), { rotationX: 180, duration: 0.8, ease: 'power2.inOut' }, '>0.1')
        .set(q('.flap'), { zIndex: 1 }, '<0.4')
        // 4. 卡片抽出
        .to(q('.card'), { yPercent: -70, duration: 0.9, ease: 'power2.out' }, '>-0.1')
        // 5. 攤開：信封退下、卡片放大淡出，露出底下的信
        .to(q('.env-body'), { y: 60, opacity: 0, duration: 0.6, ease: 'power1.in' }, '>0.25')
        .to(q('.card'), { scale: 1.9, opacity: 0, duration: 0.8, ease: 'power2.in' }, '<0.1')
        .to(root.current, { opacity: 0, duration: 0.45 }, '>-0.35')
    }, root)
    return () => ctx.revert()
  }, [onDone])

  function skip() {
    tl.current?.kill()
    onDone()
  }

  return (
    <div className="opening" ref={root}>
      <div className="snow" aria-hidden="true">
        {Array.from({ length: 24 }, (_, i) => (
          <i key={i} style={{ '--x': `${(i * 37) % 100}%`, '--d': `${6 + (i % 5)}s`, '--delay': `${-(i * 0.7) % 8}s`, '--s': `${4 + (i % 4) * 2}px` }} />
        ))}
      </div>

      <div className="env" role="img" aria-label="信封正在打開">
        <div className="env-body env-back" />
        <div className="env-body flap">
          <svg viewBox="0 0 300 110" preserveAspectRatio="none">
            <polygon points="0,0 300,0 150,110" fill="var(--flap)" />
            <polyline points="0,0 150,110 300,0" fill="none" stroke="var(--env-3)" strokeWidth="1.5" />
          </svg>
        </div>
        <div className="card">
          <span>給 {name}</span>
        </div>
        <svg className="env-body pocket" viewBox="0 0 300 200" preserveAspectRatio="none">
          <polygon points="0,0 150,108 0,200" fill="var(--env-2)" />
          <polygon points="300,0 150,108 300,200" fill="var(--env-2)" />
          <polygon points="0,200 150,96 300,200" fill="var(--env)" />
        </svg>
        <svg className="ribbon" viewBox="0 0 300 200" overflow="visible">
          <g stroke="var(--ribbon)" strokeWidth="16" fill="none">
            <path className="strap" d="M150,100 L150,-6" />
            <path className="strap" d="M150,100 L150,206" />
            <path className="strap" d="M150,100 L-6,100" />
            <path className="strap" d="M150,100 L306,100" />
          </g>
          <g fill="var(--ribbon)">
            <polygon className="tail" points="147,103 102,150 115,149 117,163 155,110" />
            <polygon className="tail" points="153,103 198,150 185,149 183,163 145,110" />
          </g>
          <path className="loop loop-l" d={LOOP_L} fill="var(--ribbon)" stroke="var(--ribbon-dark)" strokeWidth="2" />
          <path className="loop loop-r" d={LOOP_R} fill="var(--ribbon)" stroke="var(--ribbon-dark)" strokeWidth="2" />
          <rect className="knot" x="141" y="91" width="18" height="18" rx="5" fill="var(--ribbon-dark)" />
        </svg>
      </div>

      <button type="button" className="skip" onClick={skip}>跳過動畫 ›</button>
    </div>
  )
}
