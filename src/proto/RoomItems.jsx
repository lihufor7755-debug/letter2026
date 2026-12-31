// 房間裡可以拿起來拖的東西（每一樣都是一份回禮）。
// 朋友只能拖自己放的那一份；在「我的房間」你可以拖全部。
import { useRef, useState } from 'react'
import GiftLook, { SIZES, typeNamesFor, zonesFor } from './giftLooks.jsx'

// 樹上的位置：照著樹的形狀一層一層排，不然吊飾會飄在樹外面
const TREE_SLOTS = [
  [0.540, 0.548],
  [0.506, 0.600], [0.574, 0.598],
  [0.488, 0.652], [0.540, 0.645], [0.592, 0.654],
  [0.474, 0.704], [0.518, 0.697], [0.562, 0.700], [0.606, 0.706],
  [0.464, 0.752], [0.504, 0.745], [0.546, 0.748], [0.588, 0.744], [0.620, 0.752],
]

// 沒有存過位置的回禮，依照種類和順序排進它該在的區域（同一份每次都排同一個位置）
export function defaultPos(type, i, season = 'xmas') {
  if (type === 'ornament') {
    const [x, y] = TREE_SLOTS[i % TREE_SLOTS.length]
    const round = Math.floor(i / TREE_SLOTS.length)
    return { x: x + round * 0.012, y: y + round * 0.01 }
  }
  const Z = zonesFor(season)
  const z = Z[type] || Z[Object.keys(Z)[0]]
  const cols = { box: 5, ornament: 3, sock: 4, frame: 2, wish: 6, balloon: 5, cracker: 3 }[type] || 3
  const col = i % cols
  const row = Math.floor(i / cols)
  const t = cols === 1 ? 0.5 : col / (cols - 1)
  const jitter = ((i * 37) % 11) / 11 - 0.5
  return {
    x: z.x[0] + (z.x[1] - z.x[0]) * t + jitter * 0.012,
    y: z.y[0] + (z.y[1] - z.y[0]) * Math.min(1, row / 2) + (type === 'box' ? -row * 0.052 : row * 0.055),
  }
}

export function withPos(list, season = 'xmas') {
  const seen = {}
  return (list || []).map((g) => {
    const type = g.type || (season === 'ny' ? 'wish' : 'box')
    const i = (seen[type] = (seen[type] ?? -1) + 1)
    const has = Number(g.x) > 0 || Number(g.y) > 0
    return { ...g, type, ...(has ? { x: Number(g.x), y: Number(g.y) } : defaultPos(type, i, season)) }
  })
}

function Item({ g, canMove, onOpen, onMove, stageRef, season }) {
  const drag = useRef(null)
  const [pos, setPos] = useState(null) // 拖曳中的暫時位置
  const [held, setHeld] = useState(false)
  const x = pos ? pos.x : g.x
  const y = pos ? pos.y : g.y
  const w = SIZES[g.type] || 0.085
  const src = g.items?.[0]?.url

  function down(e) {
    if (!canMove) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const r = stageRef.current.getBoundingClientRect()
    drag.current = { x0: e.clientX, y0: e.clientY, bx: g.x, by: g.y, w: r.width, h: r.height, moved: false }
    setHeld(true)
  }
  function move(e) {
    const d = drag.current
    if (!d) return
    const dx = (e.clientX - d.x0) / d.w
    const dy = (e.clientY - d.y0) / d.h
    if (Math.abs(e.clientX - d.x0) + Math.abs(e.clientY - d.y0) > 6) d.moved = true
    // 下面那條線以下是操作按鈕區，不讓東西掉進去
    setPos({ x: Math.max(0.03, Math.min(0.97, d.bx + dx)), y: Math.max(0.06, Math.min(0.82, d.by + dy)) })
  }
  function up() {
    const d = drag.current
    drag.current = null
    setHeld(false)
    if (!d) return
    if (!d.moved) {
      setPos(null)
      return onOpen(g)
    }
    if (pos) onMove(g.uid, pos.x, pos.y)
  }

  return (
    <button
      type="button"
      className={'ri' + (held ? ' ri-held' : '') + (canMove ? ' ri-can' : '') + (g.hidden ? ' ri-off' : '')}
      style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, zIndex: Math.round(y * 100) + (held ? 500 : 0) }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onClick={(e) => { if (!canMove) { e.preventDefault(); onOpen(g) } }}
      aria-label={`${g.nick || '匿名'} 的${typeNamesFor(season)[g.type] || '回禮'}`}
    >
      <GiftLook type={g.type} style={g.style} src={src} locked={g.locked} mosaic={g.mo} />
      <span className="ri-name">{g.nick || '匿名'}</span>
      {g.items?.length > 1 && <em className="ri-n">{g.items.length}</em>}
      {g.locked && g.type !== 'frame' && <i className="ri-lock">🔒</i>}
      {g.hidden && <i className="ri-hidden">已隱藏</i>}
    </button>
  )
}

export default function RoomItems({ list, myId, owner, onOpen, onMove, stageRef, season = 'xmas' }) {
  return (
    <>
      {list.map((g) => (
        <Item
          key={g.uid}
          g={g}
          canMove={owner || (!!myId && g.mine)}
          onOpen={onOpen}
          onMove={onMove}
          stageRef={stageRef}
          season={season}
        />
      ))}
    </>
  )
}
