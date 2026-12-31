// 跨年房間：天台上的小聚會。寬 1000 × 高 800，手機可以左右滑。
// 四個區：左邊牆掛相框、中間燈串掛願望籤、右邊門邊貼鞭炮、上方飄氣球。
import { useLayoutEffect, useRef } from 'react'
import { C } from './paint.jsx'
import { roughen } from './roughen.js'

export const ROOM_W = 1000
export const ROOM_H = 800

const WALL = '#2d3557'
const WALL_DARK = '#242b47'
const DECK = '#4a4f66'
const DECK_DARK = '#383c50'
const RAIL = '#8d93ad'
const GOLD = '#e3aa3e'
const WINDOW = '#f6cf73'
const BULB = [GOLD, '#e8786a', C.cream, '#9fd0e8']

export default function NYRoomArt() {
  const ref = useRef()
  useLayoutEffect(() => roughen(ref.current, { amp: 1.3 }), [])
  return (
    <svg ref={ref} className="rm-art" viewBox={`0 0 ${ROOM_W} ${ROOM_H}`} preserveAspectRatio="xMidYMid meet">
      {/* 夜空 */}
      <defs>
        <linearGradient id="nyr-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#070b1f" />
          <stop offset="1" stopColor="#1d2547" />
        </linearGradient>
      </defs>
      <rect data-smooth x="-600" y="-600" width="2200" height="1240" fill="url(#nyr-sky)" />
      {Array.from({ length: 50 }, (_, i) => {
        const r = (n) => ((Math.sin(i * 7.17 + n) * 43758.5453) % 1 + 1) % 1
        return <circle key={i} className="pb-twinkle" style={{ animationDelay: `${r(3) * 3}s` }} cx={r(1) * 1000} cy={r(2) * 330} r={0.8 + r(4) * 1.3} fill={C.cream} />
      })}

      {/* 遠處城市 */}
      {[[20, 300, 54, 120], [96, 256, 44, 164], [156, 310, 62, 110], [232, 272, 46, 148],
        [296, 318, 58, 102], [368, 286, 42, 134], [424, 322, 60, 98], [498, 268, 48, 152],
        [562, 312, 56, 108], [632, 284, 44, 136], [690, 320, 62, 100], [766, 276, 46, 144],
        [826, 314, 58, 106], [898, 290, 50, 130]].map(([x, y, w, h], i) => (
        <g key={i}>
          <rect x={x} y={y} width={w} height={h} fill="#1b2449" />
          {Array.from({ length: Math.floor(h / 28) }, (_, r) =>
            Array.from({ length: Math.max(1, Math.floor(w / 20)) }, (_, c) =>
              (i * 7 + r * 3 + c * 5) % 4 !== 0 ? (
                <rect key={`${r}-${c}`} x={x + 7 + c * 20} y={y + 10 + r * 28} width="8" height="11" fill={WINDOW} opacity="0.55" />
              ) : null,
            ),
          )}
        </g>
      ))}
      {/* 高塔 */}
      <g transform="translate(560 0)">
        <path d="M-22 420 L-12 196 H12 L22 420Z" fill="#2a3566" />
        <path d="M-13 212 H13 M-15 244 H15 M-17 278 H17 M-19 314 H19 M-21 352 H21" stroke={GOLD} strokeWidth="2.4" opacity="0.8" />
        <rect x="-17" y="168" width="34" height="30" rx="4" fill="#32407a" />
        <rect x="-13" y="176" width="26" height="7" fill={WINDOW} opacity="0.85" />
        <circle cx="0" cy="150" r="4.6" fill="#e8786a" className="pb-bulb" />
      </g>

      {/* 女兒牆欄杆 */}
      <path d="M-600 420 H1600" stroke={RAIL} strokeWidth="6" />
      <path d="M-600 392 H1600" stroke={RAIL} strokeWidth="4" />
      {Array.from({ length: 36 }, (_, i) => <path key={i} d={`M${-40 + i * 32} 392 V422`} stroke={RAIL} strokeWidth="3" />)}

      {/* 地板 */}
      <rect data-smooth x="-600" y="422" width="2200" height="420" fill={DECK} />
      {[470, 522, 582, 650, 728].map((y, i) => <path key={i} d={`M-600 ${y} H1600`} stroke={DECK_DARK} strokeWidth="2.4" />)}
      {Array.from({ length: 16 }, (_, i) => <path key={i} d={`M${-100 + i * 80} 422 L${-200 + i * 100} 842`} stroke={DECK_DARK} strokeWidth="2" />)}

      {/* 左邊：一面牆（掛相框用） */}
      <g transform="translate(60 150)">
        <rect width="250" height="300" fill={WALL} />
        <rect width="250" height="12" fill="#3a4368" />
        {[70, 150, 230].map((y, i) => <path key={i} d={`M0 ${y} H250`} stroke={WALL_DARK} strokeWidth="2.2" />)}
      </g>

      {/* 右邊：樓梯間的門＋鞭炮 */}
      <g transform="translate(700 180)">
        <rect width="210" height="270" fill="#3c4160" />
        <rect x="-8" y="-12" width="226" height="14" rx="3" fill="#4e5472" />
        <path d="M0 60 H210 M0 130 H210 M0 200 H210" stroke="#333751" strokeWidth="2" />
        {/* 2027 布條 */}
        <g transform="translate(105 42)">
          <path d="M-70 -10 Q0 2 70 -10 L70 18 Q0 30 -70 18Z" fill={C.red} stroke={C.redDark} strokeWidth="1.6" />
          <text x="0" y="14" textAnchor="middle" fontSize="22" fontFamily="'LXGW WenKai TC', serif" fill={C.cream} data-smooth>2027</text>
        </g>
        {/* 門 */}
        <rect x="68" y="120" width="74" height="150" rx="2" fill="#5b4a66" />
        <path d="M68 170 H142 M68 220 H142" stroke="#463a52" strokeWidth="2" />
        <circle cx="132" cy="196" r="4.6" fill={GOLD} />
      </g>

      {/* 燈串（願望籤掛在這一條上） */}
      <path d="M-20 330 Q250 392 520 336 Q780 284 1020 342" stroke="#1d2433" strokeWidth="2" fill="none" />
      {Array.from({ length: 18 }, (_, i) => {
        const t = i / 17
        const x = -20 + t * 1040
        const y = 330 + Math.sin(t * Math.PI) * 56 - Math.sin(t * 3.1) * 14
        return <circle key={i} cx={x} cy={y} r="5.4" fill={BULB[i % 4]} className="pb-bulb" style={{ animationDelay: `${(i % 4) * 0.3}s` }} />
      })}

      {/* 小桌子 */}
      <g transform="translate(430 560)">
        <ellipse cx="0" cy="0" rx="86" ry="22" fill="#6b5a4a" />
        <ellipse cx="0" cy="-6" rx="86" ry="22" fill="#8a7460" />
        <path d="M-60 6 L-50 90 M60 6 L50 90 M0 14 V96" stroke="#5a4a3c" strokeWidth="7" />
        {[[-40, -14], [-12, -18], [18, -14], [46, -16]].map(([x, y], i) => (
          <g key={i}>
            <path d={`M${x - 7} ${y} L${x - 4} ${y - 20} H${x + 4} L${x + 7} ${y}Z`} fill="#cfe0ea" opacity="0.85" />
            <path d={`M${x - 5} ${y - 6} H${x + 5}`} stroke="#e8a3b0" strokeWidth="4" />
          </g>
        ))}
      </g>
    </svg>
  )
}
