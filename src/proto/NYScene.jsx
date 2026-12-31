// 跨年版的開場：城市天台看煙火。
// 刻意把「門」和「信箱」放在跟聖誕版一模一樣的座標，所以鏡頭和動畫完全沿用，不用改。
//   門：translate(200 620) 裡的 x -15..15, y -52..0
//   信箱：translate(318 735)
import { C } from './paint.jsx'

const NIGHT0 = '#070b1f'
const NIGHT1 = '#141c3f'
const NIGHT2 = '#27305c'
const WINDOW = '#f6cf73'
const GOLD = '#e3aa3e'
const DECK = '#4a4f66'
const DECK_DARK = '#383c50'
const RAIL = '#8d93ad'

// 煙火：一圈往外散的亮點，用 CSS 讓它重複綻放
function Burst({ x, y, color, delay, scale = 1 }) {
  const rays = Array.from({ length: 12 }, (_, i) => (i * Math.PI * 2) / 12)
  return (
    <g className="fw" style={{ animationDelay: `${delay}s` }} transform={`translate(${x} ${y}) scale(${scale})`}>
      {rays.map((a, i) => (
        <circle key={i} cx={Math.cos(a) * 46} cy={Math.sin(a) * 46} r="3.4" fill={color} />
      ))}
      {rays.map((a, i) => (
        <circle key={'b' + i} cx={Math.cos(a + 0.26) * 28} cy={Math.sin(a + 0.26) * 28} r="2.4" fill={color} opacity="0.85" />
      ))}
      <circle r="5" fill="#fff8e6" />
    </g>
  )
}

export function NYSky() {
  const stars = Array.from({ length: 70 }, (_, i) => {
    const r = (n) => ((Math.sin(i * 12.9898 + n) * 43758.5453) % 1 + 1) % 1
    return { x: r(1) * 1800 - 700, y: r(2) * 430, s: 0.7 + r(3) * 1.3, d: r(4) * 3 }
  })
  return (
    <>
      <defs>
        <linearGradient id="ny-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={NIGHT0} />
          <stop offset="0.55" stopColor={NIGHT1} />
          <stop offset="1" stopColor={NIGHT2} />
        </linearGradient>
      </defs>
      <rect data-smooth x="-3000" y="-3000" width="6400" height="7000" fill="url(#ny-sky)" />
      {stars.map((st, i) => (
        <circle key={i} className="pb-twinkle" style={{ animationDelay: `${st.d}s` }} cx={st.x} cy={st.y} r={st.s} fill={C.cream} />
      ))}
      {/* 遠方那座塔：放在天空層，不會跟著左右重複，也幾乎不隨鏡頭放大，看起來就很遠 */}
      <g transform="translate(286 0)">
        <path d="M-9 640 L-5 452 H5 L9 640Z" fill="#242f5c" />
        <path d="M-5.6 468 H5.6 M-6.2 492 H6.2 M-6.8 518 H6.8 M-7.4 548 H7.4 M-8 582 H8" stroke={GOLD} strokeWidth="1.4" opacity="0.75" />
        <rect x="-8" y="434" width="16" height="18" rx="2.5" fill="#2e3a6b" />
        <rect x="-6" y="438" width="12" height="4" fill={WINDOW} opacity="0.85" />
        <path d="M0 434 V410" stroke="#48578f" strokeWidth="2.4" />
        <circle cx="0" cy="407" r="2.8" fill="#e8786a" className="pb-bulb" />
      </g>
      {/* 煙火 */}
      <g data-smooth>
        <Burst x={96} y={150} color="#f6cf73" delay={0} scale={1.1} />
        <Burst x={300} y={96} color="#e8786a" delay={1.1} scale={0.85} />
        <Burst x={212} y={228} color="#9fd0e8" delay={2.2} scale={0.7} />
        <Burst x={-80} y={200} color="#f2a0b0" delay={1.7} scale={0.9} />
        <Burst x={470} y={170} color="#cfe0a0" delay={0.6} scale={0.95} />
      </g>
    </>
  )
}

// 遠處的城市剪影（會左右重複鋪開）
export function NYFar() {
  const bars = [
    [-190, 470, 54, 170], [-130, 430, 40, 210], [-84, 496, 60, 144], [-18, 452, 46, 188],
    [34, 500, 52, 140], [90, 464, 38, 176], [134, 508, 64, 132], [204, 440, 44, 200],
    [254, 494, 56, 146], [316, 460, 40, 180], [362, 502, 58, 138], [426, 472, 48, 168],
  ]
  return (
    <>
      {bars.map(([x, y, w, h], i) => (
        <g key={i}>
          <rect x={x} y={y} width={w} height={h} fill="#1b2449" />
          {Array.from({ length: Math.floor(h / 26) }, (_, r) =>
            Array.from({ length: Math.max(1, Math.floor(w / 18)) }, (_, c) => {
              const on = (i * 7 + r * 3 + c * 5) % 4 !== 0
              return on ? <rect key={`${r}-${c}`} x={x + 6 + c * 18} y={y + 10 + r * 26} width="7" height="10" fill={WINDOW} opacity="0.5" /> : null
            }),
          )}
        </g>
      ))}
    </>
  )
}

// 近一點的大樓＋一座高塔
export function NYNear() {
  const bars = [[-170, 548, 66, 100], [-60, 524, 58, 124], [96, 556, 62, 92], [248, 532, 62, 116], [372, 552, 70, 96]]
  return (
    <>
      {bars.map(([x, y, w, h], i) => (
        <g key={i}>
          <rect x={x} y={y} width={w} height={h} fill="#232d57" />
          <rect x={x} y={y} width={w} height="5" fill="#2e3a6b" />
          {Array.from({ length: Math.floor(h / 30) }, (_, r) =>
            Array.from({ length: Math.max(1, Math.floor(w / 22)) }, (_, c) => {
              const on = (i * 5 + r * 7 + c * 3) % 3 !== 0
              return on ? <rect key={`${r}-${c}`} x={x + 8 + c * 22} y={y + 12 + r * 30} width="9" height="12" fill={WINDOW} opacity="0.75" /> : null
            }),
          )}
        </g>
      ))}
    </>
  )
}

/** 天台：樓梯間的門（和聖誕版同座標）、欄杆、燈串、氣球 */
export function Rooftop({ personRef }) {
  return (
    <>
      {/* 天台地面 */}
      <path d="M-3000 640 H3400 V1000 H-3000Z" fill={DECK} />
      <path d="M-3000 640 H3400" stroke={RAIL} strokeWidth="3" />
      {[672, 706, 742, 782].map((y, i) => <path key={i} d={`M-3000 ${y} H3400`} stroke={DECK_DARK} strokeWidth="2.4" />)}
      {Array.from({ length: 26 }, (_, i) => (
        <path key={i} d={`M${-520 + i * 76} 640 L${-620 + i * 92} 1000`} stroke={DECK_DARK} strokeWidth="2" />
      ))}
      {/* 女兒牆欄杆：城市在它後面 */}
      <path d="M-3000 636 H3400" stroke={RAIL} strokeWidth="6" />
      <path d="M-3000 612 H3400" stroke={RAIL} strokeWidth="4" />
      {Array.from({ length: 40 }, (_, i) => (
        <path key={i} d={`M${-560 + i * 48} 612 V638`} stroke={RAIL} strokeWidth="3" />
      ))}

      {/* 沒有小屋：2027 布條和氣球直接掛在燈串上 */}
      <g transform="translate(200 620)">
        {/* 小人：和聖誕版同一張圖、同一個位置 */}
        <g ref={personRef} opacity="0">
          <ellipse cx="0" cy="1.5" rx="14" ry="2.8" fill="#2b2f44" opacity="0.6" />
          <image href="art/girl.webp" x="-21" y="-42" width="42" height="42" preserveAspectRatio="xMidYMax meet" />
        </g>
        {/* 布條 */}
        <g transform="translate(0 -96)">
          <path d="M-62 -8 Q0 2 62 -8 L62 14 Q0 24 -62 14Z" fill={C.red} stroke={C.redDark} strokeWidth="1.6" />
          <text x="0" y="12" textAnchor="middle" fontSize="19" fontFamily="'LXGW WenKai TC', serif" fill={C.cream} data-smooth>2027</text>
        </g>
        {/* 欄杆上的氣球 */}
        {[[-96, -34, C.red], [-84, -52, GOLD], [92, -38, '#9fd0e8'], [104, -56, '#f2a0b0']].map(([x, y, col], i) => (
          <g key={i} className="ny-float" style={{ animationDelay: `${i * 0.7}s` }}>
            <path d={`M${x} ${y + 10} Q${x + 4} ${y + 24} ${x - 2} ${y + 38}`} stroke={C.cream} strokeWidth="0.9" fill="none" />
            <ellipse cx={x} cy={y} rx="8.5" ry="10.5" fill={col} />
            <ellipse cx={x - 2.8} cy={y - 3.5} rx="2.4" ry="3.2" fill="#ffffff" opacity="0.45" />
          </g>
        ))}
        {/* 掛在燈串上的鞭炮 */}
        {[-40, 44].map((x, k) => (
          <g key={k} transform={`translate(${x} -104)`}>
            <path d="M0 0 V30" stroke={C.redDark} strokeWidth="1.6" />
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={i % 2 ? 1 : -7} y={2 + i * 7} width="6" height="9" rx="1.5" fill={C.red} stroke={C.redDark} strokeWidth="0.8" />
            ))}
          </g>
        ))}
      </g>

      {/* 天台的燈串 */}
      <path d="M-200 568 Q60 604 272 560 Q440 524 640 566" stroke="#1d2433" strokeWidth="1.4" fill="none" />
      {Array.from({ length: 14 }, (_, i) => {
        const t = i / 13
        const x = -200 + t * 840
        const y = 568 + Math.sin(t * Math.PI) * 36 - Math.sin(t * 3) * 6
        return (
          <circle key={i} cx={x} cy={y} r="4.6" fill={[GOLD, '#e8786a', C.cream, '#9fd0e8'][i % 4]} className="pb-bulb" style={{ animationDelay: `${(i % 4) * 0.3}s` }} />
        )
      })}
    </>
  )
}
