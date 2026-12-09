// 【暫時】手指塗鴉板：幾種顏色、三種粗細、橡皮擦、清除。回傳 WebP 圖片（data URL）。
import { useEffect, useRef, useState } from 'react'
import { C } from './paint.jsx'

const SIZE = 600 // 畫布內部解析度（顯示大小由 CSS 決定）
const COLORS = [C.ink, C.red, C.mustard, C.olive, '#3f8a86', '#e8786a', C.night1]
const WIDTHS = [6, 14, 28]

export default function Doodle({ onSave }) {
  const cv = useRef()
  const last = useRef(null)
  const [color, setColor] = useState(C.ink)
  const [w, setW] = useState(1)
  const [erase, setErase] = useState(false)
  const [dirty, setDirty] = useState(false)

  const clear = () => {
    const g = cv.current.getContext('2d')
    g.fillStyle = C.cream
    g.fillRect(0, 0, SIZE, SIZE)
    setDirty(false)
  }
  useEffect(clear, [])

  const pos = (e) => {
    const r = cv.current.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * SIZE, y: ((e.clientY - r.top) / r.height) * SIZE }
  }
  function down(e) {
    e.currentTarget.setPointerCapture(e.pointerId)
    last.current = pos(e)
    draw(last.current, last.current)
  }
  function move(e) {
    if (!last.current) return
    const p = pos(e)
    draw(last.current, p)
    last.current = p
  }
  function draw(a, b) {
    const g = cv.current.getContext('2d')
    g.lineCap = g.lineJoin = 'round'
    g.strokeStyle = erase ? C.cream : color
    g.lineWidth = WIDTHS[w] * (erase ? 1.6 : 1)
    g.beginPath()
    g.moveTo(a.x, a.y)
    g.lineTo(b.x + 0.01, b.y + 0.01)
    g.stroke()
    setDirty(true)
  }
  const up = () => (last.current = null)

  return (
    <div className="dd">
      <canvas ref={cv} width={SIZE} height={SIZE} className="dd-cv" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      <div className="dd-tools">
        {COLORS.map((c) => (
          <button key={c} type="button" className={'dd-color' + (!erase && color === c ? ' on' : '')} style={{ background: c }} onClick={() => { setColor(c); setErase(false) }} aria-label="顏色" />
        ))}
      </div>
      <div className="dd-tools">
        {WIDTHS.map((x, i) => (
          <button key={x} type="button" className={'dd-w' + (w === i ? ' on' : '')} onClick={() => setW(i)}><i style={{ width: x * 0.7 + 4, height: x * 0.7 + 4 }} /></button>
        ))}
        <button type="button" className={'dd-btn' + (erase ? ' on' : '')} onClick={() => setErase((v) => !v)}>橡皮擦</button>
        <button type="button" className="dd-btn" onClick={clear}>清除</button>
        <button type="button" className="dd-btn dd-ok" disabled={!dirty} onClick={() => onSave(cv.current.toDataURL('image/webp', 0.85))}>加入這張</button>
      </div>
    </div>
  )
}
