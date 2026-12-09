// 【暫時】放大檢視：兩指捏合放大、拖曳平移、點兩下放大／還原、電腦用滾輪
import { useEffect, useRef, useState } from 'react'

const MIN = 1
const MAX = 5

export default function Zoom({ src, onClose }) {
  const [t, setT] = useState({ s: 1, x: 0, y: 0 })
  const pts = useRef(new Map())
  const pinch = useRef(null)
  const lastTap = useRef(0)
  const moved = useRef(false)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const clampT = (n) => {
    const s = Math.min(MAX, Math.max(MIN, n.s))
    if (s === 1) return { s, x: 0, y: 0 }
    const lim = (s - 1) * 0.5
    const w = window.innerWidth * lim
    const h = window.innerHeight * lim
    return { s, x: Math.min(w, Math.max(-w, n.x)), y: Math.min(h, Math.max(-h, n.y)) }
  }

  function down(e) {
    e.currentTarget.setPointerCapture(e.pointerId)
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    moved.current = false
    if (pts.current.size === 2) {
      const [a, b] = [...pts.current.values()]
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), s: t.s }
    }
  }
  function move(e) {
    const p = pts.current.get(e.pointerId)
    if (!p) return
    const dx = e.clientX - p.x
    const dy = e.clientY - p.y
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (Math.abs(dx) + Math.abs(dy) > 2) moved.current = true
    if (pts.current.size === 2 && pinch.current) {
      const [a, b] = [...pts.current.values()]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      setT((o) => clampT({ ...o, s: (pinch.current.s * d) / pinch.current.d }))
    } else if (pts.current.size === 1) {
      setT((o) => (o.s > 1 ? clampT({ ...o, x: o.x + dx, y: o.y + dy }) : o))
    }
  }
  function up(e) {
    pts.current.delete(e.pointerId)
    if (pts.current.size < 2) pinch.current = null
    if (!moved.current && pts.current.size === 0) {
      const now = Date.now()
      if (now - lastTap.current < 320) setT((o) => (o.s > 1 ? { s: 1, x: 0, y: 0 } : clampT({ s: 2.6, x: 0, y: 0 })))
      lastTap.current = now
    }
  }
  function wheel(e) {
    setT((o) => clampT({ ...o, s: o.s * (e.deltaY < 0 ? 1.15 : 0.87) }))
  }

  return (
    <div className="zm" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={wheel}>
      <img src={src} alt="" draggable="false" style={{ transform: `translate(${t.x}px, ${t.y}px) scale(${t.s})` }} />
      <button type="button" className="zm-close" onPointerDown={(e) => e.stopPropagation()} onClick={onClose}>關閉 ✕</button>
      <p className="zm-hint">兩指捏合放大・點兩下放大／還原</p>
    </div>
  )
}
