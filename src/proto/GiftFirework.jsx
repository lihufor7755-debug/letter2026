// 跨年版的開場主角：一朵煙火炸開，火花往外散，然後慢慢聚成一個禮物盒的形狀。
// 做法：先在一條「禮物盒輪廓」的路徑上取一堆點，火花最後各自飛到自己的那個點上。
import { useImperativeHandle, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'

const COLORS = ['#f6cf73', '#e8786a', '#f4ecdc', '#9fd0e8', '#f2a0b0', '#cfe0a0']
const N = 96 // 火花數量

// 禮物盒的輪廓（分成幾段：盒身、蓋子、緞帶、蝴蝶結）
const GIFT_PATH = [
  ['M-27 0 H27 V30 H-27 Z', 30], // 盒身
  ['M-31 -9 H31 V0 H-31 Z', 18], // 蓋子
  ['M-5 -9 V30 M5 -9 V30', 7], // 直的緞帶（兩條，各 7 點）
  ['M-1 -9 Q-20 -30 -29 -18 Q-31 -9 -1 -9Z', 11], // 左邊的結
  ['M1 -9 Q20 -30 29 -18 Q31 -9 1 -9Z', 11], // 右邊的結
]

// 沿著一條路徑平均取點
function samplePath(d, count, out) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  svg.appendChild(p)
  svg.style.position = 'absolute'
  svg.style.width = svg.style.height = '0'
  document.body.appendChild(svg)
  for (const sub of d.split(/(?=M)/).filter((x) => x.trim())) {
    p.setAttribute('d', sub)
    const len = p.getTotalLength()
    if (!len) continue
    for (let i = 0; i < count; i++) {
      const q = p.getPointAtLength((len * i) / count)
      out.push({ x: q.x, y: q.y })
    }
  }
  svg.remove()
}

export default function GiftFirework({ apiRef, cx = 200, cy = 430 }) {
  const dots = useRef([])
  const groupRef = useRef()
  const targets = useRef([])

  useLayoutEffect(() => {
    const pts = []
    for (const [d, n] of GIFT_PATH) samplePath(d, n, pts)
    // 取樣點可能比火花多或少，平均分配
    targets.current = Array.from({ length: N }, (_, i) => pts[Math.floor((i * pts.length) / N)] || { x: 0, y: 0 })
  }, [])

  useImperativeHandle(
    apiRef,
    () => ({
      /** 炸開 → 聚成禮物盒的形狀 → 停一下 → 淡出 */
      play() {
        const tl = gsap.timeline()
        const els = dots.current.filter(Boolean)
        tl.set(groupRef.current, { opacity: 1 })
        els.forEach((el, i) => {
          const a = (i / els.length) * Math.PI * 2 + (i % 3)
          const r = 54 + ((i * 37) % 40)
          const t = targets.current[i] || { x: 0, y: 0 }
          // 先往外炸
          tl.fromTo(
            el,
            { attr: { cx: 0, cy: 0, r: 0 }, opacity: 1 },
            { attr: { cx: Math.cos(a) * r, cy: Math.sin(a) * r * 0.82, r: 2.6 }, duration: 0.55, ease: 'power3.out' },
            i * 0.004,
          )
            // 稍微往下掉一點，像真的煙火
            .to(el, { attr: { cy: Math.sin(a) * r * 0.82 + 16 }, duration: 0.5, ease: 'sine.in' }, 0.55 + i * 0.004)
            // 再聚成禮物盒
            .to(el, { attr: { cx: t.x, cy: t.y, r: 3.4 }, duration: 1.1, ease: 'power2.inOut' }, 1.05 + i * 0.003)
        })
        return tl
      },
      /** 火花散掉（真正的盒子會在這時候出現） */
      fade() {
        return gsap.to(groupRef.current, { opacity: 0, duration: 0.6, ease: 'power1.in' })
      },
    }),
    [],
  )

  return (
    <g ref={groupRef} transform={`translate(${cx} ${cy})`} opacity="0" data-smooth>
      {Array.from({ length: N }, (_, i) => (
        <circle
          key={i}
          ref={(el) => (dots.current[i] = el)}
          cx="0"
          cy="0"
          r="0"
          fill={COLORS[i % COLORS.length]}
          className="gf-spark"
        />
      ))}
    </g>
  )
}
